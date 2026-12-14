"""受限联网搜索和内存截图分析，不将图像放入日志或会话历史。"""

import json
import re
from typing import TYPE_CHECKING, Any

from app.agent.tools import ToolError

if TYPE_CHECKING:
    from app.runtime import Runtime

_CODE_KEYWORDS = (
    "代码",
    "程序",
    "函数",
    "算法",
    "脚本",
    "code",
    "报错",
    "异常",
    "bug",
    "error",
    "traceback",
)
_REVIEW_KEYWORDS = (
    "问题",
    "错误",
    "报错",
    "异常",
    "bug",
    "检查",
    "分析",
    "审查",
    "排错",
    "修复",
    "优化",
    "改",
    "review",
    "fix",
)
_CODE_REVIEW_SYSTEM = (
    "你是代码审查助手。请仔细查看截图中的代码并只输出一个合法 JSON 对象，"
    "不要输出任何 Markdown 代码块围栏或额外说明文字。JSON 结构如下：\n"
    "{\n"
    '  "readable": true,\n'
    '  "has_issue": true,\n'
    '  "issues": [\n'
    '    {"location": "行号或函数名", "problem": "具体问题", '
    '"reason": "错误或隐患原因", "fix": "修复说明"}\n'
    "  ],\n"
    '  "summary": "一句话总结",\n'
    '  "fixed_code": "完整可运行的修正代码纯文本（不含```围栏）；若无问题或无法识别则为空字符串"\n'
    "}\n"
    "要求：\n"
    "1. 如果屏幕中存在明确代码但有 bug、语法错误、逻辑隐患或明显可改进缺陷，"
    "has_issue 为 true，并在 fixed_code 中给出完整修正版代码。\n"
    "2. 如果代码本身逻辑正确且无明显错误，has_issue 为 false，issues 为 []，"
    "fixed_code 为空字符串。\n"
    "3. 如果截图中看不到清晰代码，readable 为 false，has_issue 为 false，fixed_code 为空字符串。"
)


def _is_code_review(question: str, mode: str | None) -> bool:
    if mode == "code_review":
        return True
    if mode == "general":
        return False
    lowered = question.casefold()
    return any(word in lowered for word in _CODE_KEYWORDS) and any(
        word in lowered for word in _REVIEW_KEYWORDS
    )


def _strip_code_fence(text: str) -> str:
    stripped = text.strip()
    match = re.match(r"^```[^\n]*\n(.*?)\n?```$", stripped, flags=re.DOTALL)
    return match.group(1).strip() if match else stripped


def _parse_code_review_json(raw: str) -> dict[str, Any] | None:
    cleaned = _strip_code_fence(raw)
    candidates = [cleaned]
    start, end = cleaned.find("{"), cleaned.rfind("}")
    if start != -1 and end > start:
        candidates.append(cleaned[start : end + 1])
    expected = {"readable", "has_issue", "issues", "summary", "fixed_code"}
    for candidate in candidates:
        try:
            data = json.loads(candidate)
        except json.JSONDecodeError:
            continue
        if isinstance(data, dict) and (set(data) & expected):
            return data
    return None


def _format_issue_line(index: int, item: Any) -> str:
    if isinstance(item, dict):
        location = str(item.get("location") or "").strip()
        problem = str(item.get("problem") or "").strip()
        reason = str(item.get("reason") or "").strip()
        fix = str(item.get("fix") or "").strip()
        parts = [part for part in (problem, reason) if part]
        body = "：".join(parts) if len(parts) == 2 else (parts[0] if parts else str(item))
        if fix:
            body = f"{body}；修复：{fix}"
        prefix = f"**[{location}]** " if location else ""
        return f"{index}. {prefix}{body}"
    return f"{index}. {str(item).strip()}"


def _format_code_review(
    readable: bool,
    has_issue: bool,
    issues: list[Any],
    summary: str,
    clipboard_written: bool,
    clipboard_error: str | None,
) -> str:
    if not readable:
        detail = f" {summary}" if summary else ""
        return (
            "### 屏幕代码识别结果\n"
            f"- **结论**：当前屏幕未识别到清晰的代码内容。{detail}\n"
            "- **剪贴板状态**：未修改剪贴板。"
        )
    if not has_issue:
        detail = f" {summary}" if summary else ""
        return (
            "### 代码分析结果\n"
            f"- **结论**：未发现明显错误。{detail}\n"
            "- **剪贴板状态**：代码无误，未修改剪贴板。"
        )
    lines = ["### 代码问题分析"]
    if issues:
        lines.extend(_format_issue_line(idx, item) for idx, item in enumerate(issues, 1))
    else:
        lines.append(f"1. {summary or '检测到代码存在可优化或待修正的问题。'}")
    lines.append("")
    lines.append("### 处理结果")
    if clipboard_written:
        lines.append("- **剪贴板状态**：已将完整修正后的代码写入剪贴板，可直接粘贴使用。")
    elif clipboard_error:
        lines.append(f"- **剪贴板状态**：未写入剪贴板（{clipboard_error}）。")
    else:
        lines.append("- **剪贴板状态**：本次仅输出分析结果，未生成可写入剪贴板的完整修正代码。")
    return "\n".join(lines)


async def web_search(rt: "Runtime", query: str) -> dict[str, Any]:
    if rt.config.search_provider == "bocha":
        key = rt.config.bocha_api_key.get_secret_value()
        if not key:
            raise ToolError("SEARCH_UNAVAILABLE", "未配置 BOCHA_API_KEY")
        response = await rt.http.post(
            "https://api.bochaai.com/v1/web-search",
            headers={"Authorization": "Bearer " + key},
            json={"query": query[:500], "summary": True, "count": 5},
            timeout=rt.config.llm_timeout_s,
        )
        response.raise_for_status()
        return {"search_results": response.json()}
    if rt.config.search_provider != "llm_builtin":
        raise ToolError("SEARCH_UNAVAILABLE")
    extra = {"enable_search": True} if "dashscope" in rt.config.llm_base_url else None
    result = await rt.llm.complete(
        [
            {"role": "system", "content": "使用联网搜索回答，列明来源和链接。无法联网时明确说明。"},
            {"role": "user", "content": query[:500]},
        ],
        [],
        rt.config.llm_model,
        extra=extra,
    )
    return {"summary": result.get("content", "")}


async def analyze_screen(
    rt: "Runtime", target: str, question: str, mode: str | None = None
) -> dict[str, Any]:
    image = await rt.edge.call("take_screenshot", {"target": target, "max_side": 1280})
    if rt.store.data["demo_mode"]:
        return {
            "analysis": (
                "VirtualEdge 仅提供协议占位图，不能据此诊断真实报错；请连接 Windows Edge 后重试。"
            )
        }
    data, mime = image.get("image_b64"), image.get("mime")
    if (
        not isinstance(data, str)
        or len(data) > 8_000_000
        or mime not in {"image/jpeg", "image/png"}
    ):
        raise ToolError("BAD_ARGS", "截图格式或大小无效")
    review_mode = _is_code_review(question, mode)
    messages: list[dict[str, Any]] = []
    if review_mode:
        messages.append({"role": "system", "content": _CODE_REVIEW_SYSTEM})
    messages.append(
        {
            "role": "user",
            "content": [
                {"type": "text", "text": question[:2000]},
                {"type": "image_url", "image_url": {"url": f"data:{mime};base64,{data}"}},
            ],
        }
    )
    try:
        result = await rt.llm.complete(messages, [], rt.config.llm_vl_model)
    finally:
        messages.clear()
        image.clear()

    raw = str(result.get("content") or "")
    if not review_mode:
        return {"analysis": raw}

    parsed = _parse_code_review_json(raw)
    if parsed is None:
        return {
            "analysis": raw,
            "clipboard_written": False,
            "already_handled_clipboard": False,
        }

    readable = bool(parsed.get("readable", True))
    raw_issues = parsed.get("issues")
    issues = raw_issues if isinstance(raw_issues, list) else []
    has_issue = bool(parsed.get("has_issue", bool(issues)))
    summary = str(parsed.get("summary") or "").strip()
    fixed_code = _strip_code_fence(str(parsed.get("fixed_code") or "")).strip()

    clipboard_written = False
    clipboard_error: str | None = None
    if readable and has_issue and fixed_code:
        if len(fixed_code) > 8000:
            clipboard_error = "修正代码超过 8000 字符上限"
        else:
            clip_args = {"text": fixed_code}
            await rt.trace("pc", "write_clipboard", clip_args, "running")
            try:
                await rt.edge.call("write_clipboard", clip_args)
            except ToolError as exc:
                await rt.trace("pc", "write_clipboard", clip_args, "error")
                clipboard_error = exc.message
            else:
                await rt.trace("pc", "write_clipboard", clip_args, "ok")
                clipboard_written = True
                toast_args = {
                    "title": "代码分析完成",
                    "message": f"{(summary or '发现代码问题')[:50]}，修正代码已复制到剪贴板。",
                }
                await rt.trace("pc", "show_win_toast", toast_args, "running")
                try:
                    await rt.edge.call("show_win_toast", toast_args)
                except ToolError:
                    await rt.trace("pc", "show_win_toast", toast_args, "error")
                else:
                    await rt.trace("pc", "show_win_toast", toast_args, "ok")

    return {
        "analysis": _format_code_review(
            readable, has_issue, issues, summary, clipboard_written, clipboard_error
        ),
        "readable": readable,
        "has_issue": has_issue,
        "clipboard_written": clipboard_written,
        "already_handled_clipboard": True,
        "note": (
            "屏幕代码审查与剪贴板处理已按标准流程完成，请直接基于 analysis 完整答复用户，"
            "不要重复调用 write_clipboard 或 show_win_toast。"
        ),
    }
