"""健康报告、周报趋势与当日时序曲线 REST 路由。"""

from collections.abc import Callable
from datetime import date, timedelta
from typing import Annotated, Any
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import Field

from app.schemas.contracts import StrictModel
from app.wellbeing.report import (
    build_timeline,
    build_weekly_report,
    get_or_generate_daily_report,
)


class GenerateReportIn(StrictModel):
    date: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")


def _parse_day(raw: str | None, tz_name: str, clock: Any) -> str:
    if raw is None:
        return clock.now().astimezone(ZoneInfo(tz_name)).date().isoformat()
    try:
        return date.fromisoformat(raw).isoformat()
    except ValueError as exc:
        raise HTTPException(422, "日期格式需为 YYYY-MM-DD") from exc


def create_wellbeing_router(current_user: Callable[..., Any]) -> APIRouter:
    """构造挂载于 /api/reports/* 与 /api/timeline 的健康报告路由。"""
    router = APIRouter()
    UserDep = Annotated[Any, Depends(current_user)]

    @router.get("/api/reports/daily")
    async def get_daily_report(
        request: Request,
        user: UserDep,
        date_str: str | None = Query(default=None, alias="date"),
    ) -> dict[str, Any]:
        state = request.app.state
        day_str = _parse_day(date_str, state.config.tz, state.clock)
        rt = state.runtime_for(user)
        return await get_or_generate_daily_report(
            state.db,
            user.id,
            day_str,
            state.config.tz,
            force=False,
            llm_client=rt.llm,
            config=state.config,
        )

    @router.post("/api/reports/daily/generate")
    async def generate_daily_report(
        body: GenerateReportIn,
        request: Request,
        user: UserDep,
    ) -> dict[str, Any]:
        state = request.app.state
        day_str = _parse_day(body.date, state.config.tz, state.clock)
        rt = state.runtime_for(user)
        return await get_or_generate_daily_report(
            state.db,
            user.id,
            day_str,
            state.config.tz,
            force=True,
            llm_client=rt.llm,
            config=state.config,
        )

    @router.get("/api/reports/weekly")
    async def get_weekly_report(
        request: Request,
        user: UserDep,
        week_start: str | None = Query(default=None),
    ) -> dict[str, Any]:
        state = request.app.state
        if week_start is None:
            today = state.clock.now().astimezone(ZoneInfo(state.config.tz)).date()
            start_day = today - timedelta(days=today.weekday())
            week_start_str = start_day.isoformat()
        else:
            week_start_str = _parse_day(week_start, state.config.tz, state.clock)
        return build_weekly_report(state.db, user.id, week_start_str, state.config.tz)

    @router.get("/api/timeline")
    async def get_timeline(
        request: Request,
        user: UserDep,
        date_str: str | None = Query(default=None, alias="date"),
    ) -> dict[str, Any]:
        state = request.app.state
        day_str = _parse_day(date_str, state.config.tz, state.clock)
        return build_timeline(state.db, user.id, day_str, state.config.tz, state.clock)

    return router
