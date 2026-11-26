"""验证 Wellbeing 疲劳检测、心流保护、AI 日报/时序及与 Edge 21 项工具的协议兼容。"""

import sys
from pathlib import Path

from fastapi.testclient import TestClient

from app.clock import iso
from app.main import create_app
from app.wellbeing.engine import DeskMateWellbeingEngine

EDGE_ROOT = Path(__file__).resolve().parents[2] / "edge"


async def _push_minute(
    rt,
    *,
    keys=100,
    clicks=10,
    scrolls=0,
    active_seconds=45,
    proc="Code.exe",
    cat="study",
    rate=100.0,
):
    rt.clock.advance(60)
    await rt.event(
        "pc.input_stats",
        {
            "minute": iso(rt.clock),
            "keys": keys,
            "clicks": clicks,
            "scrolls": scrolls,
            "active_seconds": active_seconds,
            "app_switches": 1,
            "front_process": proc,
            "front_title_category": cat,
            "activity_rate": rate,
        },
    )


async def test_fatigue_l1_to_l2_hot_room_and_confirmation(rt):
    wb = DeskMateWellbeingEngine(rt.user.id, rt.db, rt.clock, rt.config)
    wb.bind_runtime(rt)
    rt.wellbeing = wb
    rt.focus.wellbeing = wb
    await rt.workspace.start(rt.workspaces()[0], minutes=90)
    await rt.edge.call("ac_set", {"on": True, "temperature": 26})

    # 前 48 分钟保持 100 次/分钟活跃输入，建立在座累积但未降速，应只到轻度或未介入。
    for _ in range(48):
        await _push_minute(rt, rate=100.0)

    # 室温升至 28℃（闷热）+ 持续在座达 60 分钟 + 活跃率暴跌 70%，触发 L1 -> L2 并触发确认。
    await rt.inject("temperature", 28.0)
    for _ in range(15):
        await _push_minute(rt, keys=25, clicks=5, active_seconds=20, rate=25.0)
        if rt.confirmation is not None:
            break

    assert rt.store.data["fatigue"]["level"] >= 2
    assert "hot_room" in rt.store.data["fatigue"]["reasons"]
    assert rt.confirmation is not None
    assert rt.confirmation["tool"] == "ac_set"
    assert rt.confirmation["args"]["temperature"] == 25

    res = await rt.handle("好")
    assert res["ok"]
    assert rt.store.data["devices"]["ac"]["temperature"] == 25


async def test_high_coding_and_reading_pdf_do_not_trigger_l2(rt):
    wb = DeskMateWellbeingEngine(rt.user.id, rt.db, rt.clock, rt.config)
    wb.bind_runtime(rt)
    rt.wellbeing = wb
    for _ in range(60):
        await _push_minute(rt, keys=120, active_seconds=50, rate=120.0)
    assert rt.store.data["fatigue"]["level"] < 2

    wb.on_user_left(False)
    for _ in range(30):
        await _push_minute(
            rt,
            keys=0,
            clicks=2,
            scrolls=15,
            active_seconds=30,
            proc="Acrobat.exe",
            cat="reading",
            rate=9.0,
        )
    assert rt.store.data["fatigue"]["level"] < 2


async def test_flow_extension_cap_and_leave_reset(rt):
    wb = DeskMateWellbeingEngine(rt.user.id, rt.db, rt.clock, rt.config)
    wb.bind_runtime(rt)
    rt.wellbeing = wb
    rt.focus.wellbeing = wb

    rt.focus.start(rt.workspaces()[0], "冲刺核心代码", 1)
    # 先建立 100 次/分钟的常规历史基线，再以 150 次/分钟进入心流状态。
    for _ in range(10):
        await _push_minute(rt, keys=100, active_seconds=45, rate=100.0)
    for _ in range(10):
        await _push_minute(rt, keys=150, active_seconds=55, rate=150.0)
    assert rt.focus.tick(rt.settings) == "flow_extended"
    assert rt.focus.state["flow_extensions"] == 1

    rt.clock.advance(10 * 60)
    assert rt.focus.tick(rt.settings) == "flow_extended"
    assert rt.focus.state["flow_extensions"] == 2

    rt.clock.advance(10 * 60)
    assert rt.focus.tick(rt.settings) == "break"

    wb.on_user_left(True)
    assert rt.store.data["fatigue"]["level"] == 0
    assert rt.store.data["fatigue"]["score"] == 0.0


def test_reports_timeline_and_orchestrator_summary(config, clock):
    with TestClient(create_app(config, clock, run_scheduler=False)) as client:
        token = client.post(
            "/api/auth/login", json={"username": "demo", "password": "test-demo-password"}
        ).json()["token"]
        headers = {"Authorization": "Bearer " + token}

        start_res = client.post("/api/focus/start", json={"minutes": 1}, headers=headers)
        assert start_res.status_code == 200
        assert (
            client.post(
                "/api/demo/inject", json={"kind": "temperature", "value": 28.5}, headers=headers
            ).status_code
            == 200
        )
        clock.advance(60)
        assert (
            client.post(
                "/api/demo/inject", json={"kind": "typing_rate", "value": 150}, headers=headers
            ).status_code
            == 200
        )
        assert client.post("/api/focus/stop", headers=headers).status_code == 200

        daily = client.get("/api/reports/daily?date=2026-11-02", headers=headers)
        assert daily.status_code == 200
        body = daily.json()
        assert body["stats"]["focus_seconds"] == 60
        assert body["stats"]["pomodoros_done"] == 1
        assert body["ai_comment"]

        timeline = client.get("/api/timeline?date=2026-11-02", headers=headers)
        assert timeline.status_code == 200
        tl = timeline.json()
        assert len(tl["inputs"]) >= 1
        assert len(tl["env"]) >= 1
        assert len(tl["focus_spans"]) == 1

        weekly = client.get("/api/reports/weekly?week_start=2026-11-02", headers=headers)
        assert weekly.status_code == 200
        assert weekly.json()["totals"]["focus_seconds"] == 60

        bad_date = client.get("/api/reports/daily?date=bad-date", headers=headers)
        assert bad_date.status_code == 422


async def test_edge_all_21_tool_specs_register_cleanly_on_backend(rt):
    sys.path.insert(0, str(EDGE_ROOT))
    try:
        from deskmate_edge.tool_registry import registry
        from deskmate_edge.tools import desktop_tools, device_tools  # noqa: F401
    finally:
        if str(EDGE_ROOT) in sys.path:
            sys.path.remove(str(EDGE_ROOT))

    specs = registry.get_all_specs()
    assert len(specs) == 21

    class DummyWs:
        async def send_json(self, _msg):
            pass

    rt.edge.demo_only = False
    await rt.edge.register(
        DummyWs(),
        {
            "devices": {
                "lamp": {"online": True, "on": False, "brightness": 80, "color_temp": 4000}
            },
            "tools": specs,
        },
    )
    assert len(rt.edge.registered) == 21
    assert "$ref" not in str(specs)
