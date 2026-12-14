"""OpenAI 兼容异步流式客户端，支持工具调用及可控超时。"""

import asyncio
import json
from collections.abc import Awaitable, Callable
from typing import Any

import httpx

from app.agent.tools import ToolError
from app.config import Config

_RETRY_DELAYS = (1.5, 3.5)


class LLMClient:
    def __init__(self, config: Config, http: httpx.AsyncClient) -> None:
        self.config, self.http = config, http

    async def complete(
        self,
        messages: list[dict[str, Any]],
        tools: list[dict[str, Any]],
        model: str,
        on_delta: Callable[[str], Awaitable[None]] | None = None,
        extra: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        if not self.config.llm_api_key.get_secret_value():
            raise ToolError("LLM_UNAVAILABLE", "尚未配置 LLM_API_KEY，复杂任务需要模型服务")
        body: dict[str, Any] = {
            "model": model,
            "messages": messages,
            "temperature": self.config.llm_temperature,
            "stream": True,
        }
        if tools:
            body["tools"] = tools
        body.update(extra or {})
        url = self.config.llm_base_url.rstrip("/") + "/chat/completions"
        headers = {"Authorization": "Bearer " + self.config.llm_api_key.get_secret_value()}

        for attempt in range(len(_RETRY_DELAYS) + 1):
            calls: dict[int, dict[str, Any]] = {}
            content = ""
            try:
                async with self.http.stream(
                    "POST", url, headers=headers, json=body, timeout=self.config.llm_timeout_s
                ) as response:
                    response.raise_for_status()
                    async for line in response.aiter_lines():
                        if not line.startswith("data:"):
                            continue
                        raw = line[5:].strip()
                        if raw == "[DONE]":
                            break
                        chunk = json.loads(raw)
                        choices = chunk.get("choices", [])
                        if not choices:
                            continue
                        delta = choices[0].get("delta", {})
                        if delta.get("content"):
                            text = delta["content"]
                            content += text
                            if len(content) > 16000:
                                raise ToolError("BAD_MODEL_RESPONSE")
                            if on_delta:
                                await on_delta(text)
                        for pos, item in enumerate(delta.get("tool_calls") or []):
                            index = item.get("index", pos)
                            if index not in calls:
                                if len(calls) >= 8:
                                    raise ToolError("BAD_MODEL_RESPONSE")
                                calls[index] = {
                                    "id": "",
                                    "type": "function",
                                    "function": {"name": "", "arguments": ""},
                                }
                            call = calls[index]
                            if item.get("id"):
                                call["id"] += item["id"]
                            if item.get("extra_content"):
                                call["extra_content"] = item["extra_content"]
                            function = item.get("function") or {}
                            if function.get("name"):
                                call["function"]["name"] += function["name"]
                            if function.get("arguments"):
                                call["function"]["arguments"] += function["arguments"]
                            if len(call["function"]["arguments"]) > 16000:
                                raise ToolError("BAD_MODEL_RESPONSE")
                for idx, call in calls.items():
                    if not call["id"]:
                        call["id"] = f"call_{idx}"
                return {
                    "role": "assistant",
                    "content": content or None,
                    **({"tool_calls": list(calls.values())} if calls else {}),
                }
            except httpx.HTTPStatusError as exc:
                code = exc.response.status_code
                if (
                    code in {429, 503}
                    and attempt < len(_RETRY_DELAYS)
                    and not content
                    and not calls
                ):
                    await asyncio.sleep(_RETRY_DELAYS[attempt])
                    continue
                if code == 429:
                    raise ToolError(
                        "LLM_RATE_LIMITED", "模型请求过于频繁（429 限流），请等待几秒后重试"
                    ) from exc
                if code == 503:
                    raise ToolError(
                        "LLM_UNAVAILABLE", "模型服务暂时繁忙（503），请稍后重试"
                    ) from exc
                raise ToolError("LLM_ERROR", f"模型接口返回错误（HTTP {code}）") from exc
            except httpx.TimeoutException as exc:
                raise ToolError("LLM_TIMEOUT", "模型响应超时，请稍后重试") from exc
        raise ToolError("LLM_UNAVAILABLE", "模型服务暂时不可用，请稍后重试")
