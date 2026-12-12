"""DeskMate Edge 核心架构、21 项工具、HA 同步与键鼠锁屏监测单元测试。
支持标准库 unittest 与 pytest，保证纯净 Python 3.11+ 环境下均可直接运行。
"""

import asyncio
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from pydantic import BaseModel, Field

edge_root = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(edge_root))

from deskmate_edge.config import settings
from deskmate_edge.ha_sync import HAStatePoller, normalize_ha_devices
from deskmate_edge.platform_mock.platform_impl import MockPlatform
from deskmate_edge.platform_win.app_catalog import WindowsAppCatalog
from deskmate_edge.platform_win.input_monitor import InputActivityMonitor
from deskmate_edge.protocol import WsEnvelope
from deskmate_edge.tool_registry import ToolRegistry, registry
from deskmate_edge.tools import desktop_tools, device_tools  # noqa: F401
from deskmate_edge.voice_bridge import VoiceBridge


class DemoArgs(BaseModel):
    name: str = Field(description="名称")
    count: int = Field(default=1, ge=1, le=10, description="数量")


class TestEdgeCore(unittest.TestCase):
    """Edge 核心规范与 21 项契约工具测试集"""

    def setUp(self):
        self.registry = ToolRegistry()

    def test_tool_registry_spec_generation(self):
        """测试 ToolSpec 是否合规自动生成"""
        @self.registry.register(
            name="test_tool",
            description="测试工具说明",
            args_schema=DemoArgs,
            timeout_s=5,
        )
        async def sample_fn(name: str, count: int = 1):
            return {"greeting": f"Hello {name} * {count}"}

        specs = self.registry.get_all_specs()
        self.assertEqual(len(specs), 1)
        spec = specs[0]
        self.assertEqual(spec["function"]["name"], "test_tool")
        self.assertIn("name", spec["function"]["parameters"]["properties"])
        self.assertIn("count", spec["function"]["parameters"]["properties"])
        self.assertIn("name", spec["function"]["parameters"]["required"])

    def test_tool_registry_execution_and_validation(self):
        """测试工具执行、入参校验与错误捕获"""
        @self.registry.register(
            name="calculate",
            description="计算工具",
            args_schema=DemoArgs,
            timeout_s=2,
        )
        async def calc_fn(name: str, count: int = 1):
            return {"val": f"{name}_{count}"}

        ok, data, err = asyncio.run(self.registry.dispatch("calculate", {"name": "test", "count": 3}))
        self.assertTrue(ok)
        self.assertEqual(data["val"], "test_3")
        self.assertIsNone(err)

        ok_bad, _, err_bad = asyncio.run(self.registry.dispatch("calculate", {"name": "test", "count": 99}))
        self.assertFalse(ok_bad)
        self.assertIn("BAD_ARGS", err_bad)

        ok_missing, _, err_missing = asyncio.run(self.registry.dispatch("calculate", {}))
        self.assertFalse(ok_missing)
        self.assertIn("BAD_ARGS", err_missing)

    def test_tool_registry_timeout_protection(self):
        """测试超时自动熔断保护"""
        @self.registry.register(
            name="slow_tool",
            description="模拟耗时工具",
            timeout_s=1,
        )
        async def slow_fn():
            await asyncio.sleep(2)
            return {"done": True}

        ok, _, err = asyncio.run(self.registry.dispatch("slow_tool", {}))
        self.assertFalse(ok)
        self.assertEqual(err, "TIMEOUT")

    def test_mock_platform_and_new_tools(self):
        """测试 Mock 平台及新增选中文本与笔记工具"""
        mock_p = MockPlatform()
        mock_p.set_dpi_awareness()
        wins = mock_p.get_open_windows()
        self.assertGreaterEqual(len(wins), 2)
        self.assertEqual(mock_p.arrange_windows("code_left_browser_right"), 2)

        mock_p.write_clipboard("def test(): pass")
        self.assertEqual(mock_p.read_clipboard(), "def test(): pass")
        self.assertEqual(mock_p.get_selected_text(), "def test(): pass")

        note_path = mock_p.create_note("软工笔记", "# 标题")
        self.assertTrue(note_path.endswith("软工笔记.md"))
        with self.assertRaises(ValueError):
            mock_p.create_note("../bad", "secret")

        shot = mock_p.take_screenshot("screen")
        self.assertIn("image_b64", shot)
        self.assertEqual(shot["mime"], "image/jpeg")

    def test_all_23_tools_registered_and_compat(self):
        """测试全部 23 项契约工具均已注册且参数兼容"""
        specs = registry.get_all_specs()
        names = {item["function"]["name"] for item in specs}
        self.assertEqual(len(names), 23)
        self.assertTrue(
            {
                "open_app",
                "close_app",
                "list_apps",
                "get_selected_text",
                "create_note",
                "voice_expect_reply",
                "edge_config_update",
            }.issubset(names)
        )

        with (
            patch.object(settings, "MOCK_MODE", True),
            patch.object(desktop_tools, "platform", MockPlatform()),
            patch.object(device_tools, "_voice_bridge", None),
            patch.dict(desktop_tools._config_targets, {}, clear=True),
        ):
            # lamp_set 接受 2500K 契约色温并保护硬件钳位至 >= 2600K
            ok, data, err = asyncio.run(registry.dispatch("lamp_set", {"on": True, "color_temp": 2500}))
            self.assertTrue(ok, err)
            self.assertGreaterEqual(data["color_temp"], 2600)

            # create_note 路径穿越返回 BAD_ARGS
            ok_note, _, err_note = asyncio.run(
                registry.dispatch("create_note", {"title": "../secret", "content": "x"})
            )
            self.assertFalse(ok_note)
            self.assertIn("BAD_ARGS", err_note)

            # voice_expect_reply & edge_config_update
            bridge = VoiceBridge()
            device_tools.bind_voice_bridge(bridge)
            monitor = InputActivityMonitor()
            desktop_tools.bind_config_targets(input_monitor=monitor, voice_bridge=bridge)

            ok_reply, _, _ = asyncio.run(registry.dispatch("voice_expect_reply", {"seconds": 15}))
            self.assertTrue(ok_reply)
            self.assertTrue(bridge.should_takeover("好"))

            ok_cfg, _, _ = asyncio.run(
                registry.dispatch(
                    "edge_config_update",
                    {
                        "app_whitelist": ["Code.exe"],
                        "study_apps": ["Code.exe"],
                        "entertainment_apps": ["Steam.exe"],
                        "voice_takeover_prefixes": ["桌伴"],
                    },
                )
            )
            self.assertTrue(ok_cfg)
            self.assertTrue(bridge.should_takeover("桌伴帮我总结"))

            ok_open, opened_data, err_open = asyncio.run(
                registry.dispatch("open_app", {"name": "网易云音乐"})
            )
            self.assertTrue(ok_open, err_open)
            self.assertEqual(opened_data["opened"], "网易云音乐")

            ok_list, listed_data, err_list = asyncio.run(
                registry.dispatch("list_apps", {"keyword": "音乐"})
            )
            self.assertTrue(ok_list, err_list)
            self.assertEqual(listed_data["apps"][0]["name"], "网易云音乐")

            ok_close, closed_data, err_close = asyncio.run(
                registry.dispatch("close_app", {"name": "网易云音乐"})
            )
            self.assertTrue(ok_close, err_close)
            self.assertTrue(closed_data["closed"])

    def test_windows_app_catalog_discovery_aliases_and_denylist(self):
        """测试 Windows 应用目录扫描、中文别名匹配及高危黑名单拦截"""
        with tempfile.TemporaryDirectory() as tmp:
            tmp_dir = Path(tmp)
            for fname in (
                "网易云音乐.lnk",
                "Visual Studio Code.lnk",
                "卸载网易云音乐.lnk",
                "cmd.lnk",
            ):
                (tmp_dir / fname).write_bytes(b"")

            catalog = WindowsAppCatalog(
                shortcut_dirs=[tmp_dir], enable_registry=False, enable_uwp=False
            )
            self.assertEqual(catalog.resolve("网易云音乐").name, "网易云音乐")
            self.assertEqual(catalog.resolve("cloudmusic").name, "网易云音乐")
            self.assertEqual(catalog.resolve("网易云").name, "网易云音乐")
            self.assertEqual(catalog.resolve("vscode").name, "Visual Studio Code")

            listed = catalog.list_apps(keyword="音乐")
            self.assertEqual([item["name"] for item in listed["apps"]], ["网易云音乐"])
            self.assertEqual(catalog.list_apps(keyword="卸载")["total"], 0)

            for dangerous in ("powershell.exe", "cmd", "regedit"):
                with self.assertRaises(PermissionError):
                    catalog.validate_launch_name(dangerous)
            for critical in ("explorer.exe", "lsass", "svchost.exe"):
                with self.assertRaises(PermissionError):
                    catalog.validate_close_name(critical)

    def test_ha_sync_normalization_and_diff_polling(self):
        """测试 Home Assistant 实体状态归一化与增量推送"""
        sample_conf = {
            "lamp": {"entity_id": "light.lamp"},
            "plug": {"entity_id": "switch.plug", "power_entity_id": "sensor.plug_power"},
            "motion": {"entity_id": "event.motion", "illumination_entity_id": "sensor.lux"},
            "climate": {"temperature_entity_id": "sensor.temp"},
            "speaker": {"entity_id": "media_player.xiaoai"},
        }
        raw_states = {
            "light.lamp": {"state": "on", "attributes": {"brightness": 204, "color_temp_kelvin": 4000}},
            "switch.plug": {"state": "on"},
            "sensor.plug_power": {"state": "18.6"},
            "event.motion": {"state": "2026-11-28T12:00:00+08:00", "last_changed": "2026-11-28T12:00:00+08:00"},
            "sensor.lux": {"state": "45"},
            "sensor.temp": {"state": "26.8", "last_updated": "2026-11-28T12:00:00+08:00"},
            "media_player.xiaoai": {"state": "idle"},
        }
        normalized = normalize_ha_devices(raw_states, conf=sample_conf)
        self.assertTrue(normalized["lamp"]["on"])
        self.assertEqual(normalized["lamp"]["brightness"], 80)
        self.assertEqual(normalized["plug"]["power_w"], 18.6)
        self.assertEqual(normalized["motion"]["illuminance"], "weak")
        self.assertEqual(normalized["climate"]["temperature"], 26.8)

        events = []

        async def send_event(name, payload):
            events.append((name, payload))

        poller = HAStatePoller(send_event=send_event, conf=sample_conf)
        changed1 = asyncio.run(poller.poll_once(raw_states))
        self.assertEqual(len(changed1), 5)
        changed2 = asyncio.run(poller.poll_once(raw_states))
        self.assertEqual(changed2, [])

    def test_input_monitor_harvest(self):
        """测试键鼠统计打包重置且不记录按键字符"""
        monitor = InputActivityMonitor()
        monitor._keys_count = 40
        monitor._clicks_count = 10
        minute = monitor._harvest_minute()
        self.assertEqual(minute.keys, 40)
        self.assertEqual(minute.clicks, 10)
        self.assertEqual(minute.activity_rate, 48.0)
        self.assertEqual(monitor._keys_count, 0)

    def test_ws_envelope(self):
        """测试 CONTRACTS §1 信封协议序列化与反序列化"""
        env = WsEnvelope(type="event", name="pc.session", payload={"locked": True})
        json_str = env.model_dump_json()
        self.assertIn('"v":2', json_str)
        self.assertIn('"type":"event"', json_str)
        self.assertIn('"name":"pc.session"', json_str)

        deserialized = WsEnvelope.model_validate_json(json_str)
        self.assertTrue(deserialized.payload["locked"])


if __name__ == "__main__":
    unittest.main()
