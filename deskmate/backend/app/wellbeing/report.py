"""每日/周专注与健康统计聚合、时序数据查询及 AI 日报缓存。"""

from datetime import date, datetime, time, timedelta
from typing import Any
from zoneinfo import ZoneInfo

from sqlmodel import Session, select

from app.clock import Clock, parse_time
from app.config import Config
from app.db import Database, FocusSession
from app.wellbeing.copywriter import build_daily_comment, generate_daily_comment_async
from app.wellbeing.models import (
    DailyReport,
    EnvReading,
    FatigueEvent,
    InputMinuteRecord,
    PresenceEvent,
)


def _day_bounds(day_obj: date, tz_name: str) -> tuple[datetime, datetime, str, str]:
    zone = ZoneInfo(tz_name)
    start_local = datetime.combine(day_obj, time.min, zone)
    end_local = start_local + timedelta(days=1)
    # 放宽 1 天 ISO 字符串窗口，避免 +00:00 与 +08:00 字典序差异漏掉边界数据。
    pad_low = (start_local - timedelta(days=1)).isoformat()
    pad_high = (end_local + timedelta(days=1)).isoformat()
    return start_local, end_local, pad_low, pad_high


def _in_local_day(ts_str: str, target_day: date, zone: ZoneInfo) -> bool:
    return parse_time(ts_str).astimezone(zone).date() == target_day


def build_daily_stats(db: Database, user_id: int, date_str: str, tz_name: str) -> dict[str, Any]:
    """聚合指定本地日期的专注、活动率、疲劳、离座及环境统计。"""
    target_day = date.fromisoformat(date_str)
    zone = ZoneInfo(tz_name)
    _, _, pad_low, pad_high = _day_bounds(target_day, tz_name)

    with Session(db.engine) as session:
        sessions = [
            row
            for row in session.exec(
                select(FocusSession)
                .where(FocusSession.user_id == user_id, FocusSession.started_at >= pad_low)
                .order_by(FocusSession.started_at)
            )
            if _in_local_day(row.started_at, target_day, zone)
        ]
        inputs = [
            row
            for row in session.exec(
                select(InputMinuteRecord)
                .where(
                    InputMinuteRecord.user_id == user_id,
                    InputMinuteRecord.minute >= pad_low,
                    InputMinuteRecord.minute <= pad_high,
                )
                .order_by(InputMinuteRecord.minute)
            )
            if _in_local_day(row.minute, target_day, zone)
        ]
        fatigue_events = [
            row
            for row in session.exec(
                select(FatigueEvent)
                .where(FatigueEvent.user_id == user_id, FatigueEvent.at >= pad_low)
                .order_by(FatigueEvent.at)
            )
            if _in_local_day(row.at, target_day, zone)
        ]
        presence_events = [
            row
            for row in session.exec(
                select(PresenceEvent)
                .where(PresenceEvent.user_id == user_id, PresenceEvent.at >= pad_low)
                .order_by(PresenceEvent.at)
            )
            if _in_local_day(row.at, target_day, zone)
        ]
        env_readings = [
            row
            for row in session.exec(
                select(EnvReading)
                .where(EnvReading.user_id == user_id, EnvReading.at >= pad_low)
                .order_by(EnvReading.at)
            )
            if _in_local_day(row.at, target_day, zone)
        ]

    focus_seconds = sum(s.focus_seconds for s in sessions)
    longest_focus_seconds = max((s.focus_seconds for s in sessions), default=0)
    pomodoros_done = sum(s.pomodoros_done for s in sessions)
    flow_extensions = sum(s.flow_extensions for s in sessions)
    pause_count = sum(s.pause_count for s in sessions)

    fatigue_by_level = {"1": 0, "2": 0, "3": 0}
    fatigue_hours: dict[int, int] = {}
    for event in fatigue_events:
        key = str(event.level)
        if key in fatigue_by_level:
            fatigue_by_level[key] += 1
        hour = parse_time(event.at).astimezone(zone).hour
        fatigue_hours[hour] = fatigue_hours.get(hour, 0) + 1
    peak_fatigue_hour = max(fatigue_hours, key=fatigue_hours.get) if fatigue_hours else None

    hourly_buckets: dict[int, list[float]] = {}
    for row in inputs:
        hour = parse_time(row.minute).astimezone(zone).hour
        hourly_buckets.setdefault(hour, []).append(row.activity_rate)
    hourly_activity = [
        {"hour": h, "avg_activity_rate": round(sum(vals) / len(vals), 1)}
        for h, vals in sorted(hourly_buckets.items())
    ]

    leave_count = sum(1 for row in presence_events if not row.present)
    avg_temp = (
        round(sum(r.temperature for r in env_readings) / len(env_readings), 1)
        if env_readings
        else None
    )
    avg_humidity = (
        round(sum(r.humidity for r in env_readings) / len(env_readings), 1)
        if env_readings
        else None
    )

    return {
        "focus_seconds": focus_seconds,
        "longest_focus_seconds": longest_focus_seconds,
        "session_count": len(sessions),
        "pomodoros_done": pomodoros_done,
        "flow_extensions": flow_extensions,
        "pause_count": pause_count,
        "fatigue_total": len(fatigue_events),
        "fatigue_by_level": fatigue_by_level,
        "peak_fatigue_hour": peak_fatigue_hour,
        "leave_count": leave_count,
        "avg_temperature": avg_temp,
        "avg_humidity": avg_humidity,
        "hourly_activity": hourly_activity,
    }


def get_or_generate_daily_report_sync(
    db: Database, user_id: int, date_str: str, tz_name: str, force: bool = False
) -> dict[str, Any]:
    """同步生成或读取日报（用于内部调用及无外网点评生成）。"""
    stats = build_daily_stats(db, user_id, date_str, tz_name)
    with Session(db.engine) as session:
        existing = session.exec(
            select(DailyReport).where(DailyReport.user_id == user_id, DailyReport.day == date_str)
        ).first()
        if existing and not force:
            comment = existing.ai_comment
            existing.stats = stats
            session.add(existing)
            session.commit()
        else:
            comment = build_daily_comment(date_str, stats)
            if existing is None:
                existing = DailyReport(
                    user_id=user_id, day=date_str, stats=stats, ai_comment=comment
                )
            else:
                existing.stats = stats
                existing.ai_comment = comment
            session.add(existing)
            session.commit()
    return {"day": date_str, "date": date_str, "stats": stats, "ai_comment": comment}


async def get_or_generate_daily_report(
    db: Database,
    user_id: int,
    date_str: str,
    tz_name: str,
    force: bool = False,
    llm_client: Any = None,
    config: Config | None = None,
) -> dict[str, Any]:
    """异步生成或读取每日复盘报告并落库缓存。"""
    stats = build_daily_stats(db, user_id, date_str, tz_name)
    with Session(db.engine) as session:
        existing = session.exec(
            select(DailyReport).where(DailyReport.user_id == user_id, DailyReport.day == date_str)
        ).first()
        if existing and not force:
            existing.stats = stats
            session.add(existing)
            session.commit()
            return {
                "day": date_str,
                "date": date_str,
                "stats": stats,
                "ai_comment": existing.ai_comment,
            }

    comment = await generate_daily_comment_async(date_str, stats, llm_client, config)
    with Session(db.engine) as session:
        existing = session.exec(
            select(DailyReport).where(DailyReport.user_id == user_id, DailyReport.day == date_str)
        ).first()
        if existing is None:
            existing = DailyReport(user_id=user_id, day=date_str, stats=stats, ai_comment=comment)
        else:
            existing.stats = stats
            existing.ai_comment = comment
        session.add(existing)
        session.commit()
    return {"day": date_str, "date": date_str, "stats": stats, "ai_comment": comment}


def build_weekly_report(
    db: Database, user_id: int, week_start_str: str, tz_name: str
) -> dict[str, Any]:
    """汇总从 week_start 起连续 7 天的专注与疲劳趋势。"""
    start_day = date.fromisoformat(week_start_str)
    days = []
    total_focus = 0
    total_pomodoros = 0
    total_flows = 0
    total_fatigue = 0
    for offset in range(7):
        day_str = (start_day + timedelta(days=offset)).isoformat()
        stats = build_daily_stats(db, user_id, day_str, tz_name)
        total_focus += stats["focus_seconds"]
        total_pomodoros += stats["pomodoros_done"]
        total_flows += stats["flow_extensions"]
        total_fatigue += stats["fatigue_total"]
        days.append({"date": day_str, **stats})

    end_str = (start_day + timedelta(days=6)).isoformat()
    summary = (
        f"本周累计专注 {round(total_focus / 60)} 分钟，完成 {total_pomodoros} 个番茄钟，"
        f"触发 {total_flows} 次心流顺延与 {total_fatigue} 次疲劳提醒。"
    )
    return {
        "week_start": week_start_str,
        "week_end": end_str,
        "days": days,
        "totals": {
            "focus_seconds": total_focus,
            "pomodoros_done": total_pomodoros,
            "flow_extensions": total_flows,
            "fatigue_total": total_fatigue,
        },
        "summary": summary,
    }


def build_timeline(
    db: Database, user_id: int, date_str: str, tz_name: str, clock: Clock
) -> dict[str, Any]:
    """严格按 CONTRACTS §5.3 返回指定日期的时序曲线数据。"""
    target_day = date.fromisoformat(date_str)
    zone = ZoneInfo(tz_name)
    _, _, pad_low, pad_high = _day_bounds(target_day, tz_name)

    with Session(db.engine) as session:
        inputs = [
            {
                "minute": row.minute,
                "activity_rate": row.activity_rate,
                "top_category": row.top_category,
            }
            for row in session.exec(
                select(InputMinuteRecord)
                .where(
                    InputMinuteRecord.user_id == user_id,
                    InputMinuteRecord.minute >= pad_low,
                    InputMinuteRecord.minute <= pad_high,
                )
                .order_by(InputMinuteRecord.minute)
            )
            if _in_local_day(row.minute, target_day, zone)
        ]
        env = [
            {"at": row.at, "temperature": row.temperature, "humidity": row.humidity}
            for row in session.exec(
                select(EnvReading)
                .where(EnvReading.user_id == user_id, EnvReading.at >= pad_low)
                .order_by(EnvReading.at)
            )
            if _in_local_day(row.at, target_day, zone)
        ]
        fatigue_events = [
            {
                "id": row.id,
                "session_id": row.session_id,
                "at": row.at,
                "level": row.level,
                "score": row.score,
                "reasons": row.reasons,
                "action_taken": row.action_taken,
            }
            for row in session.exec(
                select(FatigueEvent)
                .where(FatigueEvent.user_id == user_id, FatigueEvent.at >= pad_low)
                .order_by(FatigueEvent.at)
            )
            if _in_local_day(row.at, target_day, zone)
        ]
        now_iso = clock.now().isoformat()
        focus_spans = [
            {
                "started_at": row.started_at,
                "ended_at": row.ended_at or now_iso,
                "workspace": row.workspace_name,
            }
            for row in session.exec(
                select(FocusSession)
                .where(FocusSession.user_id == user_id, FocusSession.started_at >= pad_low)
                .order_by(FocusSession.started_at)
            )
            if _in_local_day(row.started_at, target_day, zone)
        ]

    return {
        "date": date_str,
        "inputs": inputs,
        "env": env,
        "fatigue_events": fatigue_events,
        "focus_spans": focus_spans,
    }
