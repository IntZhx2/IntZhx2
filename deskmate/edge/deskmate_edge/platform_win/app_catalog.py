"""Windows 本机已安装应用发现、别名映射与高危黑名单校验 (app_catalog.py)。

支持扫描开始菜单、桌面快捷方式、注册表 App Paths 与 UWP 应用，
在拦截高危系统/命令行程序的前提下，支持中英文别名启动与按名关闭。
"""

from __future__ import annotations

import json
import logging
import os
import re
import shutil
import subprocess
import sys
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Literal

logger = logging.getLogger("deskmate_edge.platform_win.app_catalog")

BLOCKED_LAUNCH_APPS: frozenset[str] = frozenset(
    {
        "cmd",
        "powershell",
        "pwsh",
        "powershell_ise",
        "wscript",
        "cscript",
        "mshta",
        "regedit",
        "reg",
        "regsvr32",
        "rundll32",
        "schtasks",
        "sc",
        "net",
        "net1",
        "netsh",
        "diskpart",
        "format",
        "shutdown",
        "bcdedit",
        "taskkill",
        "wmic",
        "mmc",
        "gpedit",
        "secpol",
        "control",
        "msiexec",
        "bash",
        "wsl",
        "conhost",
    }
)

BLOCKED_CLOSE_APPS: frozenset[str] = frozenset(
    {
        "system",
        "registry",
        "smss",
        "csrss",
        "wininit",
        "services",
        "lsass",
        "winlogon",
        "fontdrvhost",
        "dwm",
        "svchost",
        "sihost",
        "ctfmon",
        "taskhostw",
        "runtimebroker",
        "shellexperiencehost",
        "startmenuexperiencehost",
        "searchhost",
        "explorer",
        "conhost",
        "audiodg",
        "spoolsv",
        "msmpeng",
        "securityhealthservice",
        "deskmate",
        "deskmate_edge",
    }
)

UNSAFE_APP_RE = re.compile(r'[\\/:*?"<>|;&$`\r\n]|\.\.')

SKIP_SHORTCUT_KEYWORDS: tuple[str, ...] = (
    "uninstall",
    "卸载",
    "readme",
    "help",
    "帮助",
    "update",
    "更新",
    "修复",
    "repair",
)

COMMON_ALIAS_GROUPS: tuple[tuple[str, ...], ...] = (
    ("网易云音乐", "网易云", "cloudmusic"),
    ("微信", "wechat", "weixin"),
    ("qq", "腾讯qq"),
    ("钉钉", "dingtalk"),
    ("飞书", "feishu", "lark"),
    ("腾讯会议", "wemeet", "wemeetapp"),
    ("哔哩哔哩", "b站", "bilibili"),
    ("抖音", "douyin"),
    ("qq音乐", "qqmusic"),
    ("酷狗音乐", "kugou"),
    ("谷歌浏览器", "chrome", "google chrome"),
    ("微软浏览器", "edge", "msedge", "microsoft edge"),
    ("火狐", "firefox"),
    ("vscode", "vs code", "visual studio code", "code"),
    ("pycharm", "pycharm64"),
    ("idea", "intellij", "intellij idea", "idea64"),
    ("记事本", "notepad"),
    ("计算器", "calc", "calculator", "calculatorapp"),
    ("画图", "mspaint"),
    ("资源管理器", "文件资源管理器", "explorer"),
    ("wps", "wps office", "ksolaunch"),
    ("word", "winword", "microsoft word"),
    ("excel", "microsoft excel"),
    ("ppt", "powerpoint", "powerpnt", "microsoft powerpoint"),
    ("typora",),
    ("obsidian",),
    ("notion",),
    ("steam",),
    ("spotify",),
    ("potplayer", "potplayermini64", "potplayermini"),
    ("vlc",),
    ("obs", "obs64", "obs studio"),
    ("postman",),
    ("telegram",),
    ("discord",),
    ("cursor",),
    ("剪映", "jianying", "jianyingpro"),
)

_KIND_PRIORITY: dict[str, int] = {"lnk": 0, "exe": 1, "uwp": 2}


def normalize_app_token(name: str) -> str:
    """规范化应用名或进程名：合并空白、转小写并去掉 .exe 后缀。"""
    collapsed = " ".join(name.strip().split()).casefold()
    if collapsed.endswith(".exe"):
        collapsed = collapsed[:-4].strip()
    return collapsed


def expand_aliases(name: str) -> set[str]:
    """将应用名称扩展为同义别名集合（含自身规范化形式）。"""
    token = normalize_app_token(name)
    if not token:
        return set()
    tokens: set[str] = {token}
    compact = token.replace(" ", "")
    if compact:
        tokens.add(compact)
    for group in COMMON_ALIAS_GROUPS:
        normalized_group = {normalize_app_token(item) for item in group}
        compact_group = {item.replace(" ", "") for item in normalized_group}
        if token in normalized_group or compact in compact_group:
            tokens.update(normalized_group)
    return tokens


@dataclass
class AppEntry:
    """已发现的本机应用程序条目。"""

    name: str
    target: str
    kind: Literal["lnk", "exe", "uwp"]
    aliases: set[str] = field(default_factory=set)
    process_names: set[str] = field(default_factory=set)


class WindowsAppCatalog:
    """Windows 本机已安装应用发现与安全校验目录。"""

    def __init__(
        self,
        shortcut_dirs: list[Path] | None = None,
        ttl_s: float = 120.0,
        enable_registry: bool = True,
        enable_uwp: bool = True,
    ) -> None:
        self._shortcut_dirs = shortcut_dirs
        self._ttl_s = ttl_s
        self._enable_registry = enable_registry
        self._enable_uwp = enable_uwp
        self._entries: list[AppEntry] = []
        self._scanned_at: float = 0.0

    @staticmethod
    def validate_launch_name(name: str) -> str:
        """校验启动应用名称，拦截非法字符与高危系统程序。"""
        stripped = name.strip()
        if not stripped or UNSAFE_APP_RE.search(stripped):
            raise ValueError("应用名称包含非法字符")
        token = normalize_app_token(stripped)
        if not token:
            raise ValueError("应用名称包含非法字符")
        if token in BLOCKED_LAUNCH_APPS:
            raise PermissionError(f"禁止启动高危系统或命令行程序: {name}")
        return stripped

    @staticmethod
    def validate_close_name(name: str) -> str:
        """校验关闭应用名称，拦截非法字符与系统关键进程。"""
        stripped = name.strip()
        if not stripped or UNSAFE_APP_RE.search(stripped):
            raise ValueError("应用名称包含非法字符")
        tokens = expand_aliases(stripped)
        if not tokens:
            raise ValueError("应用名称包含非法字符")
        if tokens & BLOCKED_CLOSE_APPS:
            raise PermissionError(f"禁止关闭系统关键进程: {name}")
        return stripped

    def _default_shortcut_sources(self) -> list[tuple[Path, bool]]:
        sources: list[tuple[Path, bool]] = []
        program_data = os.environ.get("ProgramData")
        if program_data:
            sources.append(
                (Path(program_data) / "Microsoft" / "Windows" / "Start Menu" / "Programs", True)
            )
        app_data = os.environ.get("AppData")
        if app_data:
            sources.append(
                (Path(app_data) / "Microsoft" / "Windows" / "Start Menu" / "Programs", True)
            )
        sources.append((Path.home() / "Desktop", False))
        public_desktop = Path(r"C:\Users\Public\Desktop")
        if public_desktop.exists():
            sources.append((public_desktop, False))
        return sources

    def _scan_shortcuts(self) -> list[AppEntry]:
        sources: list[tuple[Path, bool]]
        if self._shortcut_dirs is not None:
            sources = [(folder, True) for folder in self._shortcut_dirs]
        else:
            sources = self._default_shortcut_sources()

        shell = None
        com_initialized = False
        if sys.platform == "win32":
            try:
                import pythoncom
                import win32com.client

                pythoncom.CoInitialize()
                com_initialized = True
                shell = win32com.client.Dispatch("WScript.Shell")
            except Exception as exc:
                logger.debug("WScript.Shell 初始化跳过: %s", exc)

        entries: list[AppEntry] = []
        try:
            for folder, recursive in sources:
                try:
                    if not folder.exists():
                        continue
                    iterator = folder.rglob("*.lnk") if recursive else folder.glob("*.lnk")
                    for lnk in iterator:
                        try:
                            if not lnk.is_file():
                                continue
                            size = lnk.stat().st_size
                        except OSError:
                            continue
                        stem = lnk.stem.strip()
                        lower_stem = stem.casefold()
                        if not stem or any(kw in lower_stem for kw in SKIP_SHORTCUT_KEYWORDS):
                            continue
                        if normalize_app_token(stem) in BLOCKED_LAUNCH_APPS:
                            continue
                        aliases = expand_aliases(stem)
                        proc_names: set[str] = set()
                        if shell is not None and size >= 76:
                            try:
                                target_path = str(
                                    shell.CreateShortCut(str(lnk)).Targetpath or ""
                                ).strip()
                                if target_path:
                                    target_stem = normalize_app_token(Path(target_path).stem)
                                    if target_stem in BLOCKED_LAUNCH_APPS:
                                        continue
                                    if target_stem:
                                        proc_names.add(target_stem)
                                        aliases.update(expand_aliases(target_stem))
                            except Exception:
                                pass
                        entries.append(
                            AppEntry(
                                name=stem,
                                target=str(lnk),
                                kind="lnk",
                                aliases=aliases,
                                process_names=proc_names,
                            )
                        )
                except OSError as exc:
                    logger.debug("跳过不可访问快捷方式目录 %s: %s", folder, exc)
        finally:
            shell = None
            if com_initialized:
                try:
                    import pythoncom

                    pythoncom.CoUninitialize()
                except Exception:
                    pass
        return entries

    def _scan_registry(self) -> list[AppEntry]:
        if not self._enable_registry or sys.platform != "win32":
            return []
        try:
            import winreg
        except ImportError:
            return []

        entries: list[AppEntry] = []
        subkey_path = r"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths"
        for hive in (winreg.HKEY_LOCAL_MACHINE, winreg.HKEY_CURRENT_USER):
            try:
                root_key = winreg.OpenKey(hive, subkey_path)
            except OSError:
                continue
            with root_key:
                idx = 0
                while True:
                    try:
                        sub_name = winreg.EnumKey(root_key, idx)
                        idx += 1
                    except OSError:
                        break
                    try:
                        with winreg.OpenKey(root_key, sub_name) as sub_key:
                            val, _ = winreg.QueryValueEx(sub_key, None)
                    except OSError:
                        continue
                    raw_path = str(val or "").strip().strip('"')
                    if not raw_path:
                        continue
                    exe_path = Path(os.path.expandvars(raw_path))
                    if not exe_path.is_file():
                        continue
                    key_stem = normalize_app_token(sub_name)
                    exe_stem = normalize_app_token(exe_path.stem)
                    if key_stem in BLOCKED_LAUNCH_APPS or exe_stem in BLOCKED_LAUNCH_APPS:
                        continue
                    display = Path(sub_name).stem or exe_path.stem
                    aliases = expand_aliases(display) | expand_aliases(exe_stem)
                    proc_names = {s for s in (key_stem, exe_stem) if s}
                    entries.append(
                        AppEntry(
                            name=display,
                            target=str(exe_path),
                            kind="exe",
                            aliases=aliases,
                            process_names=proc_names,
                        )
                    )
        return entries

    def _scan_uwp(self) -> list[AppEntry]:
        if not self._enable_uwp or sys.platform != "win32":
            return []
        try:
            proc = subprocess.run(
                [
                    "powershell",
                    "-NoProfile",
                    "-Command",
                    "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; "
                    "Get-StartApps | ConvertTo-Json -Compress",
                ],
                capture_output=True,
                text=True,
                encoding="utf-8",
                errors="ignore",
                timeout=4,
                creationflags=subprocess.CREATE_NO_WINDOW,
            )
            if proc.returncode != 0 or not proc.stdout.strip():
                return []
            parsed = json.loads(proc.stdout)
        except Exception as exc:
            logger.debug("Get-StartApps 扫描跳过: %s", exc)
            return []

        items = parsed if isinstance(parsed, list) else [parsed]
        entries: list[AppEntry] = []
        for item in items:
            if not isinstance(item, dict):
                continue
            name = str(item.get("Name") or "").strip()
            app_id = str(item.get("AppID") or "").strip()
            if not name or not app_id:
                continue
            lower_name = name.casefold()
            if any(kw in lower_name for kw in SKIP_SHORTCUT_KEYWORDS):
                continue
            token = normalize_app_token(name)
            if token in BLOCKED_LAUNCH_APPS:
                continue
            if app_id.lower().endswith(".exe") and normalize_app_token(Path(app_id).stem) in BLOCKED_LAUNCH_APPS:
                continue
            aliases = expand_aliases(name)
            entries.append(
                AppEntry(
                    name=name,
                    target=app_id,
                    kind="uwp",
                    aliases=aliases,
                    process_names=set(),
                )
            )
        return entries

    @staticmethod
    def _merge_entries(raw_entries: list[AppEntry]) -> list[AppEntry]:
        merged: dict[str, AppEntry] = {}
        for entry in raw_entries:
            key = normalize_app_token(entry.name)
            if not key:
                continue
            existing = merged.get(key)
            if existing is None:
                merged[key] = AppEntry(
                    name=entry.name,
                    target=entry.target,
                    kind=entry.kind,
                    aliases=set(entry.aliases) | {key},
                    process_names=set(entry.process_names),
                )
                continue
            existing.aliases.update(entry.aliases)
            existing.process_names.update(entry.process_names)
            if _KIND_PRIORITY[entry.kind] < _KIND_PRIORITY[existing.kind]:
                existing.name = entry.name
                existing.target = entry.target
                existing.kind = entry.kind
        return sorted(merged.values(), key=lambda item: item.name.casefold())

    def scan(self, force: bool = False) -> list[AppEntry]:
        """扫描并缓存本机已安装应用列表。"""
        now = time.monotonic()
        if not force and self._entries and (now - self._scanned_at) < self._ttl_s:
            return self._entries

        collected: list[AppEntry] = []
        for scanner in (self._scan_shortcuts, self._scan_registry, self._scan_uwp):
            try:
                collected.extend(scanner())
            except Exception as exc:
                logger.warning("扫描应用来源 %s 失败: %s", scanner.__name__, exc)

        self._entries = self._merge_entries(collected)
        self._scanned_at = time.monotonic()
        return self._entries

    def _match_entries(self, query: str, entries: list[AppEntry]) -> list[AppEntry]:
        query_tokens = expand_aliases(query)
        if not query_tokens:
            return []

        exact: list[AppEntry] = []
        partial: list[AppEntry] = []
        for entry in entries:
            entry_tokens = {normalize_app_token(entry.name)} | entry.aliases | entry.process_names
            if entry_tokens & query_tokens:
                exact.append(entry)
                continue
            if any(
                len(qt) >= 2 and (qt in et or et in qt)
                for qt in query_tokens
                for et in entry_tokens
                if len(et) >= 2
            ):
                partial.append(entry)

        exact.sort(key=lambda item: (_KIND_PRIORITY[item.kind], len(item.name), item.name.casefold()))
        partial.sort(key=lambda item: (_KIND_PRIORITY[item.kind], len(item.name), item.name.casefold()))
        return exact + partial

    @staticmethod
    def _ensure_entry_safe(entry: AppEntry) -> AppEntry:
        target_stem = normalize_app_token(Path(entry.target).stem)
        if target_stem in BLOCKED_LAUNCH_APPS or (entry.process_names & BLOCKED_LAUNCH_APPS):
            raise PermissionError(f"禁止启动高危系统或命令行程序: {entry.name}")
        return entry

    def resolve(self, query: str) -> AppEntry | None:
        """按中文名、英文名或进程名解析可启动应用条目。"""
        self.validate_launch_name(query)
        entries = self.scan()
        matches = self._match_entries(query, entries)
        if not matches and (time.monotonic() - self._scanned_at) >= 5.0:
            entries = self.scan(force=True)
            matches = self._match_entries(query, entries)
        if matches:
            return self._ensure_entry_safe(matches[0])

        for token in sorted(expand_aliases(query), key=len, reverse=True):
            if token in BLOCKED_LAUNCH_APPS:
                continue
            found = shutil.which(token)
            if not found:
                continue
            exe_stem = normalize_app_token(Path(found).stem)
            if exe_stem in BLOCKED_LAUNCH_APPS:
                raise PermissionError(f"禁止启动高危系统或命令行程序: {query}")
            return AppEntry(
                name=Path(found).stem,
                target=found,
                kind="exe",
                aliases=expand_aliases(query) | {exe_stem},
                process_names={exe_stem} if exe_stem else set(),
            )
        return None

    def list_apps(self, keyword: str = "", limit: int = 30) -> dict[str, Any]:
        """列出本机已发现应用（支持关键词过滤）。"""
        entries = self.scan()
        clean_kw = keyword.strip()
        matched = self._match_entries(clean_kw, entries) if clean_kw else list(entries)
        bounded = matched[: max(1, min(limit, 100))]
        return {
            "apps": [{"name": item.name, "kind": item.kind} for item in bounded],
            "total": len(matched),
        }

    def candidate_process_tokens(self, query: str) -> set[str]:
        """返回用于进程匹配的候选名称集合（不含 .exe 后缀）。"""
        tokens = expand_aliases(query)
        for entry in self._match_entries(query, self.scan()):
            tokens.update(entry.process_names)
            tokens.add(normalize_app_token(entry.name))
        return {t for t in tokens if t and t not in BLOCKED_CLOSE_APPS}
