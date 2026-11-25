"""5 维疲劳评分模型与滞回防抖分级介入状态机。"""

from datetime import datetime
from typing import Any

READING_PROCESSES = {"acrobat.exe", "acrord32.exe", "foxitpdfreader.exe", "sumatrapdf.exe"}


def is_reading_context(stat: dict[str, Any]) -> bool:
    """判断当前分钟是否属于高阅读低敲击场景（阅读类应用或高滚动低按键）。"""
    category = str(stat.get("front_title_category", "")).lower()
    proc = str(stat.get("front_process", "")).lower()
    keys = int(stat.get("keys", 0))
    scrolls = int(stat.get("scrolls", 0))
    if category == "reading" or proc in READING_PROCESSES:
        return True
    return scrolls >= 5 and keys <= 5


def evaluate_fatigue_score(
    continuous_presence_min: float,
    recent_rates: list[float],
    baseline: float,
    consecutive_idle_min: float,
    env_temp: float,
    humidity: float,
    local_dt: datetime,
    settings: dict[str, Any],
    is_reading: bool = False,
) -> tuple[float, list[str]]:
    """计算 0~100 多维疲劳分并返回命中的原因枚举。"""
    wb = settings["wellbeing"]
    ac = settings["ac"]
    reasons: list[str] = []

    max_cont = max(1.0, float(wb["max_continuous_focus_min"]))
    presence_score = min(30.0, max(0.0, continuous_presence_min / max_cont) * 30.0)
    if continuous_presence_min >= max_cont * 0.75:
        reasons.append("long_presence")

    rate_score = 0.0
    if recent_rates and baseline > 0:
        avg_recent = sum(recent_rates) / len(recent_rates)
        drop_ratio = max(0.0, min(1.0, (baseline - avg_recent) / baseline))
        weight = 15.0 if is_reading else 30.0
        rate_score = drop_ratio * weight
        if not is_reading and drop_ratio >= 0.5:
            reasons.append("typing_rate_drop")

    idle_score = 0.0
    if not is_reading and consecutive_idle_min >= 1.0:
        idle_score = min(15.0, (consecutive_idle_min / 5.0) * 15.0)
        if consecutive_idle_min >= 3.0:
            reasons.append("idle_presence")

    trigger_temp = float(ac["trigger_on_temp"])
    high_humidity = float(ac["high_humidity_trigger"])
    hot_score = 0.0
    if env_temp >= trigger_temp:
        hot_score += 10.0 + min(5.0, (env_temp - trigger_temp) * 2.5)
    if humidity >= high_humidity:
        hot_score += 5.0
    hot_score = min(15.0, hot_score)
    if hot_score > 0:
        reasons.append("hot_room")

    late_score = 0.0
    if (local_dt.hour == 23 and local_dt.minute >= 30) or local_dt.hour < 5:
        late_score = 10.0
        reasons.append("late_night")

    total = round(min(100.0, presence_score + rate_score + idle_score + hot_score + late_score), 1)
    return total, reasons


class FatigueStateMachine:
    """带滞回防抖、连续 L1 升级与同级冷却的疲劳等级状态机。"""

    def __init__(self) -> None:
        self.level = 0
        self.l1_since: datetime | None = None
        self.recovery_streak = 0
        self.last_triggered: dict[int, datetime] = {}

    def reset(self) -> None:
        self.level = 0
        self.l1_since = None
        self.recovery_streak = 0

    def step(
        self,
        now: datetime,
        score: float,
        in_flow: bool,
        settings: dict[str, Any],
    ) -> tuple[int, bool]:
        """推进一分钟状态，返回 (当前等级, 本轮是否应触发动作)。"""
        wb = settings["wellbeing"]
        l1 = float(wb["l1_score"])
        l2 = float(wb["l2_score"])
        l3 = float(wb["l3_score"])
        cooldown_s = float(wb["cooldown_min"]) * 60.0

        target = self.level
        if score >= l3:
            target = 3
        elif score >= l2 or (
            self.level == 1
            and self.l1_since is not None
            and (now - self.l1_since).total_seconds() >= 600
        ):
            target = 2
        elif score >= l1 and not in_flow and self.level < 1:
            target = 1

        if target > self.level:
            self.level = target
            self.recovery_streak = 0
            if self.level == 1 and self.l1_since is None:
                self.l1_since = now
            elif self.level != 1:
                self.l1_since = None
            return self.level, self._allow_action(self.level, now, cooldown_s)

        # 滞回降级防抖：低于回退阈值连续 3 分钟才降一级。
        if self.level == 2 and score < max(0.0, l2 - 10.0):
            self.recovery_streak += 1
            if self.recovery_streak >= 3:
                self.level = 1
                self.l1_since = now
                self.recovery_streak = 0
        elif self.level == 1 and score < max(0.0, l1 - 10.0):
            self.recovery_streak += 1
            if self.recovery_streak >= 3:
                self.level = 0
                self.l1_since = None
                self.recovery_streak = 0
        else:
            self.recovery_streak = 0

        return self.level, False

    def _allow_action(self, level: int, now: datetime, cooldown_s: float) -> bool:
        if level <= 0:
            return False
        prev = self.last_triggered.get(level)
        if prev is not None and (now - prev).total_seconds() < cooldown_s:
            return False
        self.last_triggered[level] = now
        return True
