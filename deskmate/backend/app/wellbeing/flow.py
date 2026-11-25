"""心流状态判定逻辑（高活跃度且未达中度疲劳时保护专注心流）。"""


def is_in_flow(
    recent_rates: list[float],
    baseline: float,
    current_fatigue_level: int,
    min_samples: int = 3,
) -> bool:
    """最近窗口活跃率 >= 基线 * 1.1 且疲劳等级 <= L1 时判定为处于心流。"""
    if current_fatigue_level > 1 or baseline <= 0:
        return False
    if len(recent_rates) < min_samples:
        return False
    avg_rate = sum(recent_rates[-10:]) / len(recent_rates[-10:])
    return avg_rate >= baseline * 1.1
