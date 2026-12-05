"""DeskMate Edge 小米账号 Token 交互式快速刷新脚本
当 .mi.token 过期时，运行此脚本输入手机短信验证码即可换取新 Token
"""

import asyncio
from pathlib import Path
import aiohttp
from miservice import MiAccount, MiNAService


async def main():
    edge_dir = Path(__file__).resolve().parent
    token_file = edge_dir / ".mi.token"
    env_file = edge_dir / ".env"

    mi_user = ""
    mi_pass = ""
    if env_file.exists():
        with open(env_file, "r", encoding="utf-8") as f:
            for line in f:
                if line.startswith("MI_USER="):
                    mi_user = line.split("=", 1)[1].strip()
                elif line.startswith("MI_PASS="):
                    mi_pass = line.split("=", 1)[1].strip()

    if not mi_user or not mi_pass:
        print("[错误] 未在 edge/.env 中读取到 MI_USER 或 MI_PASS！")
        return

    print("==================================================")
    print("  DeskMate 小米云端 Token 快速刷新工具")
    print(f"  账号: {mi_user}")
    print("==================================================")
    print("正在连接小米云端服务器，如提示请输入手机收到的短信验证码...\n")

    try:
        async with aiohttp.ClientSession() as session:
            account = MiAccount(session, mi_user, mi_pass, token_store=str(token_file))
            mina = MiNAService(account)
            devices = await mina.device_list()
        print("\n✅ 小米账号验证成功！已获取绑定的智能设备：")
        for dev in devices or []:
            print(f"   - {dev.get('name')} (型号: {dev.get('hardware')})")
        print(f"\n🎉 最新的凭据已成功写入: {token_file}")
        print("现在可以重新启动 DeskMate 边缘端服务，语音监听桥将恢复正常！")
    except Exception as e:
        print(f"\n❌ 刷新失败: {e}")


if __name__ == "__main__":
    asyncio.run(main())
