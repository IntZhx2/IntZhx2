"""温和关心话术与每日复盘点评生成（支持快速模型调用与确定性模板兜底）。"""

import asyncio
import logging
from typing import Any

logger = logging.getLogger(__name__)


def build_care_speech(reasons: list[str], env_temp: float) -> str:
    """根据疲劳原因生成 ≤ 40 字的口语化关心话术。"""
    if "hot_room" in reasons:
        return f"你专注挺久了，房间现在{env_temp:.0f}度有点闷，要我把空调调低一度吗？"[:40]
    if "late_night" in reasons:
        return "夜深了，注意保护眼睛和作息，要不要休息几分钟？"[:40]
    if "idle_presence" in reasons or "typing_rate_drop" in reasons:
        return "敲代码停顿挺久了，要不要起来走走喝口水？"[:40]
    return "连续专注比较久了，起身伸个懒腰休息一下吧。"[:40]


def build_daily_comment(date_str: str, stats: dict[str, Any]) -> str:
    """无模型密钥或超时时生成 ≤ 300 字的结构化鼓励复盘。"""
    focus_min = int(round(stats.get("focus_seconds", 0) / 60))
    pomodoros = int(stats.get("pomodoros_done", 0))
    flows = int(stats.get("flow_extensions", 0))
    fatigue_total = int(stats.get("fatigue_total", 0))
    avg_temp = stats.get("avg_temperature")

    if focus_min == 0:
        summary = f"{date_str} 暂未记录到专注时长，可以先从 25 分钟的小目标开始进入状态。"
    elif flows > 0:
        summary = (
            f"{date_str} 累计专注 {focus_min} 分钟，完成 {pomodoros} 个番茄钟，"
            f"并触发了 {flows} 次心流顺延，状态非常投入。"
        )
    else:
        summary = (
            f"{date_str} 累计专注 {focus_min} 分钟，完成 {pomodoros} 个番茄钟，保持了稳定的节奏。"
        )

    tips = []
    if fatigue_total >= 2:
        tips.append("- 明天每专注 45 分钟主动起身活动 5 分钟，缓解连续久坐疲劳。")
    else:
        tips.append("- 开始学习前先明确一个小目标，更容易快速进入专注状态。")
    if avg_temp is not None and float(avg_temp) >= 27.5:
        tips.append(f"- 今日工位平均室温 {avg_temp}°C 偏热，建议提前开启空调保持清爽。")
    else:
        tips.append("- 保持适量饮水与柔和照明，有助于延长高效思考时间。")

    return f"{summary}\n\n" + "\n".join(tips)[:290]


async def generate_daily_comment_async(
    date_str: str,
    stats: dict[str, Any],
    llm_client: Any = None,
    config: Any = None,
) -> str:
    """配置了模型服务时调用快速模型生成点评，超时或失败自动使用模板兜底。"""
    fallback = build_daily_comment(date_str, stats)
    if not llm_client or not config or not config.llm_api_key.get_secret_value():
        return fallback
    prompt = (
        f"请根据以下 {date_str} 学习统计写一段不超过 220 字的温和鼓励点评，"
        f"并给出 2 条简短建议：\n"
        f"专注分钟：{round(stats.get('focus_seconds', 0) / 60)}，"
        f"番茄数：{stats.get('pomodoros_done', 0)}，"
        f"心流顺延：{stats.get('flow_extensions', 0)}，"
        f"疲劳提醒次数：{stats.get('fatigue_total', 0)}，"
        f"离座次数：{stats.get('leave_count', 0)}，"
        f"平均室温：{stats.get('avg_temperature', '未知')}。"
    )
    try:
        async with asyncio.timeout(5):
            response = await llm_client.complete(
                [
                    {
                        "role": "system",
                        "content": "你是温和务实的 DeskMate 学习助手，回答简洁鼓励。",
                    },
                    {"role": "user", "content": prompt},
                ],
                [],
                config.llm_fast_model,
            )
        text = str(response.get("content") or "").strip()
        return text[:300] if text else fallback
    except Exception:
        logger.warning("生成 AI 日报点评失败，回退至确定性模板")
        return fallback
