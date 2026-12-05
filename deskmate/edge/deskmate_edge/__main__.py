"""DeskMate Edge 启动入口 (__main__.py)
命令行启动：python -m deskmate_edge [--mock]
负责初始化日志、启用 Windows DPI 感知、装载所有工具、启动键鼠监听、语音桥与长连接管道
"""

import argparse
import asyncio
from datetime import datetime, timezone
import logging
import sys
from .config import settings
from .ha_sync import HAStatePoller
from .platform_factory import get_platform
from .voice_bridge import VoiceBridge
from .ws_client import EdgeWsClient

# 配置根日志格式
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S"
)
logger = logging.getLogger("deskmate_edge")


def parse_args():
    parser = argparse.ArgumentParser(description="DeskMate Windows Edge Service")
    parser.add_argument("--mock", action="store_true", help="以虚拟 Mock 模式运行（脱离真机环境）")
    return parser.parse_args()


async def main():
    args = parse_args()
    if args.mock:
        settings.MOCK_MODE = True
        logger.info("已显式开启 --mock 虚拟降级模式")

    logger.info("==================================================")
    logger.info("  DeskMate Edge 边缘端守护进程启动中...")
    logger.info("==================================================")

    # 1. 启动时设置 DPI 感知，消除高分屏坐标缩放偏移
    platform = get_platform()
    platform.set_dpi_awareness()

    # 2. 导入注册所有工具实现
    from .tools import desktop_tools, device_tools  # noqa: F401

    # 3. 创建 WebSocket 客户端
    client = EdgeWsClient()
    loop = asyncio.get_running_loop()

    # 4. 启动 A-12 键鼠活跃度与在座/锁屏监听器 (无摄像头方案)
    monitor = None
    if not settings.MOCK_MODE and sys.platform == "win32":
        try:
            from .platform_win.input_monitor import InputActivityMonitor

            def on_minute(stats: dict):
                asyncio.run_coroutine_threadsafe(
                    client.send_event("pc.input_stats", stats),
                    loop
                )

            def on_session(session_state: dict):
                asyncio.run_coroutine_threadsafe(
                    client.send_event("pc.session", session_state),
                    loop
                )

            monitor = InputActivityMonitor(
                on_minute_callback=on_minute,
                on_session_callback=on_session,
            )
            monitor.start()
        except Exception as e:
            logger.warning(f"启动键鼠监听异常: {e}")

    # 5. 启动 A-02 小爱语音桥并绑定多轮确认与热更新入口
    async def on_voice(text: str, timestamp_ms: int):
        # 捕获到接管口令后第一时间并行截断小爱原生默认回复，不阻塞上报后端
        asyncio.create_task(device_tools.interrupt_speaker(preempt_text="收到"))
        iso_time = datetime.now(timezone.utc).astimezone().isoformat()
        await client.send_event("voice.heard", {
            "text": text,
            "heard_at": iso_time,
            "handled_by_edge": False
        })

    voice_bridge = VoiceBridge(on_voice_heard=on_voice)
    device_tools.bind_voice_bridge(voice_bridge)
    desktop_tools.bind_config_targets(input_monitor=monitor, voice_bridge=voice_bridge)
    voice_bridge.start()

    # 6. 启动 Home Assistant 状态增量同步轮询器
    ha_poller = HAStatePoller(send_event=client.send_event)
    ha_poller.start()

    # 7. 启动长连接主事件循环
    try:
        await client.start()
    except asyncio.CancelledError:
        logger.info("进程正在退出...")
    finally:
        if monitor:
            monitor.stop()
        ha_poller.stop()
        voice_bridge.stop()
        await client.stop()
        logger.info("DeskMate Edge 进程已安全停止。")


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        logger.info("\n用户手动终止进程 (Ctrl+C)。")
        sys.exit(0)
