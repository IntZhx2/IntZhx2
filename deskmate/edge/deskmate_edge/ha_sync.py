"""Home Assistant 设备状态归一化、初始快照拉取与增量同步轮询器。"""

import asyncio
import logging
from typing import Any, Awaitable, Callable

import httpx

from .config import devices_config, settings
from .protocol import get_current_iso_time

logger = logging.getLogger("deskmate_edge.ha_sync")


def default_devices_snapshot() -> dict[str, dict[str, Any]]:
    """无 HA 连接或 Mock 模式下的默认逻辑设备初始快照。"""
    now = get_current_iso_time()
    return {
        "lamp": {"online": True, "on": False, "brightness": 80, "color_temp": 4000},
        "plug": {"online": True, "on": False, "power_w": 0.0},
        "ac": {"online": True, "on": False, "mode": "cool", "temperature": 26, "inferred": True},
        "motion": {"online": True, "last_motion_at": now, "illuminance": "weak"},
        "climate": {"online": True, "temperature": 26.0, "humidity": 50.0, "updated_at": now},
        "speaker": {"online": True, "voice_bridge_ok": True, "ir_supported": True},
    }


def _safe_float(raw: Any, default: float) -> float:
    try:
        return float(raw)
    except (TypeError, ValueError):
        return default


def normalize_ha_devices(
    states_by_entity: dict[str, dict[str, Any]],
    conf: dict[str, Any] | None = None,
) -> dict[str, dict[str, Any]]:
    """将 Home Assistant `/api/states` 返回数据归一化为 CONTRACTS §2.1 六类逻辑设备状态。"""
    cfg = conf if conf is not None else devices_config
    devices = default_devices_snapshot()

    lamp_id = cfg.get("lamp", {}).get("entity_id", "")
    if lamp_id and lamp_id in states_by_entity:
        st = states_by_entity[lamp_id]
        attrs = st.get("attributes", {})
        raw_brightness = attrs.get("brightness")
        brightness = (
            max(1, min(100, int(round(_safe_float(raw_brightness, 204) / 2.55))))
            if raw_brightness is not None
            else 80
        )
        raw_temp = attrs.get("color_temp_kelvin", 4000)
        color_temp = max(2500, min(5000, int(_safe_float(raw_temp, 4000))))
        devices["lamp"] = {
            "online": st.get("state") != "unavailable",
            "on": st.get("state") == "on",
            "brightness": brightness,
            "color_temp": color_temp,
        }

    plug_conf = cfg.get("plug", {})
    plug_id = plug_conf.get("entity_id", "")
    power_id = plug_conf.get("power_entity_id", "")
    if plug_id and plug_id in states_by_entity:
        st = states_by_entity[plug_id]
        power_w: float | None = None
        if power_id and power_id in states_by_entity:
            p_state = states_by_entity[power_id].get("state")
            if p_state not in {None, "unavailable", "unknown"}:
                power_w = round(_safe_float(p_state, 0.0), 1)
        devices["plug"] = {
            "online": st.get("state") != "unavailable",
            "on": st.get("state") == "on",
            "power_w": power_w,
        }

    motion_conf = cfg.get("motion", {})
    motion_id = motion_conf.get("entity_id", "")
    illum_id = motion_conf.get("illumination_entity_id", "")
    if motion_id and motion_id in states_by_entity:
        st = states_by_entity[motion_id]
        illuminance: str | None = "weak"
        if illum_id and illum_id in states_by_entity:
            lux_raw = states_by_entity[illum_id].get("state")
            if lux_raw in {None, "unavailable", "unknown"}:
                illuminance = None
            else:
                illuminance = "weak" if _safe_float(lux_raw, 50.0) < 100.0 else "strong"
        devices["motion"] = {
            "online": st.get("state") != "unavailable",
            "last_motion_at": st.get("last_changed")
            or st.get("last_updated")
            or get_current_iso_time(),
            "illuminance": illuminance,
        }

    climate_conf = cfg.get("climate", {})
    temp_id = climate_conf.get("temperature_entity_id", "")
    hum_id = climate_conf.get("humidity_entity_id", "")
    if temp_id and temp_id in states_by_entity:
        st = states_by_entity[temp_id]
        hum_val = 50.0
        if hum_id and hum_id in states_by_entity:
            hum_val = _safe_float(states_by_entity[hum_id].get("state"), 50.0)
        devices["climate"] = {
            "online": st.get("state") != "unavailable",
            "temperature": round(_safe_float(st.get("state"), 26.0), 1),
            "humidity": round(hum_val, 1),
            "updated_at": st.get("last_updated") or get_current_iso_time(),
        }

    speaker_id = cfg.get("speaker", {}).get("entity_id", "")
    if speaker_id and speaker_id in states_by_entity:
        st = states_by_entity[speaker_id]
        devices["speaker"] = {
            "online": st.get("state") != "unavailable",
            "voice_bridge_ok": True,
            "ir_supported": True,
        }

    return devices


async def fetch_ha_states() -> dict[str, dict[str, Any]]:
    """从 Home Assistant `/api/states` 拉取全量实体状态。"""
    if not settings.HA_TOKEN or settings.MOCK_MODE:
        return {}
    url = f"{settings.HA_URL.rstrip('/')}/api/states"
    headers = {"Authorization": f"Bearer {settings.HA_TOKEN}"}
    async with httpx.AsyncClient(timeout=5.0) as client:
        resp = await client.get(url, headers=headers)
        resp.raise_for_status()
        items = resp.json()
        return {item["entity_id"]: item for item in items if "entity_id" in item}


async def fetch_initial_devices() -> dict[str, dict[str, Any]]:
    """获取用于 edge.hello 握手的真实（或降级默认）设备状态快照。"""
    if not settings.HA_TOKEN or settings.MOCK_MODE:
        return default_devices_snapshot()
    try:
        raw = await fetch_ha_states()
        return normalize_ha_devices(raw)
    except Exception as exc:
        logger.warning(f"拉取 HA 初始设备状态失败，回退默认状态: {exc}")
        return default_devices_snapshot()


class HAStatePoller:
    """定时轮询 Home Assistant 实体变化并增量上报 device.state。"""

    def __init__(
        self,
        send_event: Callable[[str, dict[str, Any]], Awaitable[None]],
        interval_s: float = 5.0,
        conf: dict[str, Any] | None = None,
    ) -> None:
        self.send_event = send_event
        self.interval_s = interval_s
        self.conf = conf
        self._running = False
        self._task: asyncio.Task[None] | None = None
        self._last_devices: dict[str, dict[str, Any]] = {}

    def start(self) -> None:
        if not settings.HA_TOKEN or settings.MOCK_MODE:
            return
        self._running = True
        self._task = asyncio.create_task(self._poll_loop())

    def stop(self) -> None:
        self._running = False
        if self._task:
            self._task.cancel()
            self._task = None

    async def poll_once(self, states_by_entity: dict[str, dict[str, Any]] | None = None) -> list[str]:
        """执行一次状态同步并推送变更设备列表。"""
        raw = states_by_entity if states_by_entity is not None else await fetch_ha_states()
        if not raw:
            return []
        current = normalize_ha_devices(raw, conf=self.conf)
        changed: list[str] = []
        for device_name in ("lamp", "plug", "motion", "climate", "speaker"):
            state = current[device_name]
            if self._last_devices.get(device_name) != state:
                self._last_devices[device_name] = dict(state)
                await self.send_event("device.state", {"device": device_name, "state": state})
                changed.append(device_name)
        return changed

    async def _poll_loop(self) -> None:
        while self._running:
            try:
                await self.poll_once()
            except asyncio.CancelledError:
                break
            except Exception as exc:
                logger.debug(f"轮询 HA 状态失败: {exc}")
            await asyncio.sleep(self.interval_s)
