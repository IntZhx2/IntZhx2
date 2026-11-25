"""7 天个人键鼠活动率基线计算与冷启动策略。"""

from datetime import timedelta
from statistics import median

from sqlmodel import Session, select

from app.clock import Clock
from app.db import Database
from app.wellbeing.models import InputMinuteRecord

DEFAULT_COLD_BASELINE = 80.0
MIN_BASELINE = 20.0


def compute_personal_baseline(
    db: Database,
    user_id: int,
    clock: Clock,
    session_rates: list[float] | None = None,
    min_baseline: float = MIN_BASELINE,
) -> float:
    """计算近 7 天活跃分钟中位数作为个人活动基线；冷启动时回退当前会话均值或默认值。"""
    since = (clock.now() - timedelta(days=7)).isoformat()
    with Session(db.engine) as session:
        rows = list(
            session.exec(
                select(InputMinuteRecord.activity_rate)
                .where(
                    InputMinuteRecord.user_id == user_id,
                    InputMinuteRecord.minute >= since,
                    InputMinuteRecord.active_seconds >= 10,
                    InputMinuteRecord.activity_rate > 0,
                )
                .order_by(InputMinuteRecord.minute.desc())
                .limit(2000)
            )
        )
    if len(rows) >= 10:
        return max(min_baseline, round(float(median(rows)), 1))

    active_session = [float(r) for r in (session_rates or [])[:15] if r > 0]
    if len(active_session) >= 3:
        return max(min_baseline, round(float(median(active_session)), 1))

    if rows:
        return max(min_baseline, round(float(median(rows)), 1))
    return max(min_baseline, DEFAULT_COLD_BASELINE)
