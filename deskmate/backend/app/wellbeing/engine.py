"""WellbeingEngine 主引擎：实现 CONTRACTS §8 接口并实时推送疲劳与心流状态。"""

from typing import TYPE_CHECKING, Any
from zoneinfo import ZoneInfo

from sqlmodel import Session

from app.clock import Clock, iso
from app.config import DEFAULT_SETTINGS, Config
from app.db import Database
from app.wellbeing.baseline import compute_personal_baseline
from app.wellbeing.copywriter import build_care_speech
from app.wellbeing.fatigue import FatigueStateMachine, evaluate_fatigue_score, is_reading_context
from app.wellbeing.flow import is_in_flow
from app.wellbeing.models import (
    EnvReading,
    FatigueEvent,
    InputMinuteRecord,
    PresenceEvent,
    WellbeingAction,
)
from app.wellbeing.report import get_or_generate_daily_report_sync

if TYPE_CHECKING:
    from app.runtime import Runtime


class DeskMateWellbeingEngine:
    """无摄像头多维疲劳评估、心流顺延保护与复盘统计引擎。"""

    def __init__(self, user_id: int, db: Database, clock: Clock, config: Config) -> None:
        self.user_id = user_id
        self.db = db
        self.clock = clock
        self.config = config
        self.fsm = FatigueStateMachine()
        self.continuous_presence_min = 0.0
        self.consecutive_idle_min = 0.0
        self.recent_rates: list[float] = []
        self.session_rates: list[float] = []
        self.last_humidity = 50.0
        self.last_env_logged_at = None
        self._runtime: Runtime | None = None

    def bind_runtime(self, runtime: "Runtime") -> None:
        self._runtime = runtime

    def _settings(self) -> dict[str, Any]:
        if self._runtime is not None:
            return self._runtime.settings
        return self.db.settings(self.user_id) or DEFAULT_SETTINGS

    def _publish_fatigue(self, level: int, score: float, in_flow: bool, reasons: list[str]) -> None:
        if self._runtime is not None:
            self._runtime.store.update(
                fatigue={
                    "level": level,
                    "score": score,
                    "in_flow": in_flow,
                    "reasons": reasons,
                    "updated_at": iso(self.clock),
                }
            )

    def record_env(self, temperature: float, humidity: float | None = None) -> None:
        hum = float(humidity if humidity is not None else self.last_humidity)
        self.last_humidity = hum
        now = self.clock.now()
        if (
            self.last_env_logged_at is not None
            and (now - self.last_env_logged_at).total_seconds() < 55
        ):
            return
        self.last_env_logged_at = now
        with Session(self.db.engine) as session:
            session.add(
                EnvReading(
                    user_id=self.user_id,
                    at=iso(self.clock),
                    temperature=float(temperature),
                    humidity=hum,
                )
            )
            session.commit()

    def record_presence(self, present: bool, trigger: str) -> None:
        with Session(self.db.engine) as session:
            session.add(
                PresenceEvent(
                    user_id=self.user_id,
                    at=iso(self.clock),
                    present=present,
                    trigger=trigger,
                )
            )
            session.commit()

    def reset_after_break(self) -> None:
        self.continuous_presence_min = 0.0
        self.consecutive_idle_min = 0.0
        self.fsm.reset()
        self._publish_fatigue(0, 0.0, False, [])

    def on_minute_stats(
        self, stat: dict[str, Any], current_focus: dict[str, Any] | None, env_temp: float
    ) -> WellbeingAction | None:
        """每分钟记录活动计数并执行 5 维疲劳评分与状态机推进。"""
        rate = float(stat.get("activity_rate", 0.0))
        keys = int(stat.get("keys", 0))
        clicks = int(stat.get("clicks", 0))
        scrolls = int(stat.get("scrolls", 0))
        active_seconds = int(stat.get("active_seconds", 0))

        with Session(self.db.engine) as session:
            session.add(
                InputMinuteRecord(
                    user_id=self.user_id,
                    minute=str(stat.get("minute") or iso(self.clock)),
                    keys=keys,
                    clicks=clicks,
                    scrolls=scrolls,
                    active_seconds=active_seconds,
                    app_switches=int(stat.get("app_switches", 0)),
                    front_process=str(stat.get("front_process", "")),
                    top_category=str(stat.get("front_title_category", "study")),
                    activity_rate=rate,
                )
            )
            session.commit()

        present = True
        humidity = self.last_humidity
        if self._runtime is not None:
            present = bool(self._runtime.store.data["presence"]["present"])
            climate = self._runtime.store.data["devices"].get("climate", {})
            humidity = float(climate.get("humidity", humidity))

        if not present:
            return None

        self.continuous_presence_min += 1.0
        if active_seconds == 0 and keys == 0 and clicks == 0 and scrolls == 0:
            self.consecutive_idle_min += 1.0
        else:
            self.consecutive_idle_min = 0.0

        self.recent_rates = [*self.recent_rates[-9:], rate]
        if active_seconds >= 10 and rate > 0:
            self.session_rates.append(rate)

        baseline = compute_personal_baseline(self.db, self.user_id, self.clock, self.session_rates)
        reading = is_reading_context(stat)
        in_flow = is_in_flow(self.recent_rates, baseline, self.fsm.level)
        settings = self._settings()
        local_dt = self.clock.now().astimezone(ZoneInfo(self.config.tz))
        score, reasons = evaluate_fatigue_score(
            continuous_presence_min=self.continuous_presence_min,
            recent_rates=self.recent_rates,
            baseline=baseline,
            consecutive_idle_min=self.consecutive_idle_min,
            env_temp=float(env_temp),
            humidity=humidity,
            local_dt=local_dt,
            settings=settings,
            is_reading=reading,
        )
        level, triggered = self.fsm.step(self.clock.now(), score, in_flow, settings)
        self._publish_fatigue(level, score, in_flow, reasons)

        if not triggered:
            return None

        action_type = {1: "lamp_breathe", 2: "voice_care", 3: "force_break"}.get(level, "none")
        speech_text = None
        if level == 2:
            speech_text = build_care_speech(reasons, float(env_temp))
        elif level == 3:
            speech_text = "已经累计较重疲劳，为你切入短休息，起来活动一下吧。"

        session_id = current_focus.get("session_id") if current_focus else None
        with Session(self.db.engine) as session:
            session.add(
                FatigueEvent(
                    user_id=self.user_id,
                    session_id=session_id,
                    at=iso(self.clock),
                    level=level,
                    score=score,
                    reasons=reasons,
                    action_taken=action_type,
                )
            )
            session.commit()

        return WellbeingAction(
            action_type=action_type,
            level=level,
            speech_text=speech_text,
            reason=reasons,
        )

    def check_flow_extension(self, focus_session_id: int) -> bool:
        """番茄钟到期时判定是否符合心流保护特征。"""
        baseline = compute_personal_baseline(self.db, self.user_id, self.clock, self.session_rates)
        in_flow = is_in_flow(self.recent_rates, baseline, self.fsm.level)
        if in_flow and self._runtime is not None:
            fatigue = dict(self._runtime.store.data["fatigue"])
            fatigue["in_flow"] = True
            fatigue["updated_at"] = iso(self.clock)
            self._runtime.store.update(fatigue=fatigue)
        return in_flow

    def on_user_left(self, is_locked: bool) -> None:
        """离座或锁屏时重置连续在座计时与疲劳等级状态。"""
        self.continuous_presence_min = 0.0
        self.consecutive_idle_min = 0.0
        self.recent_rates.clear()
        self.fsm.reset()
        self._publish_fatigue(0, 0.0, False, [])

    def generate_daily_report(self, date_str: str) -> dict[str, Any]:
        """生成结构化每日复盘报告供智能体与接口使用。"""
        return get_or_generate_daily_report_sync(
            self.db, self.user_id, date_str, self.config.tz, force=False
        )
