"""健康分析域 SQLModel 表结构与 CONTRACTS §8 干预动作模型。"""

from typing import Any, Literal

from pydantic import BaseModel, Field
from sqlalchemy import JSON, Column, UniqueConstraint
from sqlmodel import Field as SQLField
from sqlmodel import SQLModel


class WellbeingAction(BaseModel):
    """契约 §8 健康引擎返回给运行时的干预动作。"""

    action_type: Literal["lamp_breathe", "voice_care", "force_break", "flow_extended", "none"]
    level: int = Field(ge=0, le=3)
    speech_text: str | None = None
    reason: list[str] = Field(default_factory=list)


class InputMinuteRecord(SQLModel, table=True):
    """每分钟键鼠与前台应用活动计数（严禁存储按键明文）。"""

    __tablename__ = "inputminute"

    id: int | None = SQLField(default=None, primary_key=True)
    user_id: int = SQLField(foreign_key="user.id", index=True)
    minute: str = SQLField(index=True)
    keys: int = 0
    clicks: int = 0
    scrolls: int = 0
    active_seconds: int = 0
    app_switches: int = 0
    front_process: str = ""
    top_category: str = "study"
    activity_rate: float = 0.0


class FatigueEvent(SQLModel, table=True):
    """疲劳分级提醒与介入事件记录。"""

    __tablename__ = "fatigueevent"

    id: int | None = SQLField(default=None, primary_key=True)
    user_id: int = SQLField(foreign_key="user.id", index=True)
    session_id: int | None = SQLField(default=None, index=True)
    at: str = SQLField(index=True)
    level: int
    score: float
    reasons: list[str] = SQLField(default_factory=list, sa_column=Column(JSON))
    action_taken: str = ""


class PresenceEvent(SQLModel, table=True):
    """在座与离座状态变更事件记录。"""

    __tablename__ = "presenceevent"

    id: int | None = SQLField(default=None, primary_key=True)
    user_id: int = SQLField(foreign_key="user.id", index=True)
    at: str = SQLField(index=True)
    present: bool
    trigger: str = ""


class EnvReading(SQLModel, table=True):
    """工位温湿度采样历史记录。"""

    __tablename__ = "envreading"

    id: int | None = SQLField(default=None, primary_key=True)
    user_id: int = SQLField(foreign_key="user.id", index=True)
    at: str = SQLField(index=True)
    temperature: float
    humidity: float = 50.0


class DailyReport(SQLModel, table=True):
    """每日专注与健康复盘报告缓存表。"""

    __tablename__ = "dailyreport"
    __table_args__ = (UniqueConstraint("user_id", "day", name="uq_dailyreport_user_day"),)

    id: int | None = SQLField(default=None, primary_key=True)
    user_id: int = SQLField(foreign_key="user.id", index=True)
    day: str = SQLField(index=True)
    stats: dict[str, Any] = SQLField(default_factory=dict, sa_column=Column(JSON))
    ai_comment: str = ""
