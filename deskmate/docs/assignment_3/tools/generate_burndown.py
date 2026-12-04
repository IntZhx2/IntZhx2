"""DeskMate Alpha 冲刺（14 天）燃尽图与实际进度曲线生成脚本。

12/06 终稿收尾时，只需修改下方 ACTUAL_REMAINING（并置 PLANNED_REMAINING = None）
重新运行本脚本，即可一键导出纯实线的终版 PNG（300 DPI）与 SVG 图表。
"""

from pathlib import Path
import matplotlib.pyplot as plt
import matplotlib.ticker as mticker

# 统一主题配色（沿用 DeskMate 极简护眼规范）
BG_PAGE = "#f6f7f4"
BG_CARD = "#ffffff"
COLOR_PRIMARY = "#315d46"      # 深墨绿：实际曲线 / 已完成柱
COLOR_PRIMARY_LIGHT = "#d9e7de"
COLOR_ACCENT = "#d97706"       # 琥珀橙：当前基线节点 & 预计收尾线
COLOR_IDEAL = "#94a3b8"        # 浅灰蓝：理想参考线
COLOR_GRID = "#e2e8f0"
COLOR_TEXT = "#1e293b"
COLOR_MUTED = "#475569"

TOTAL_SP = 70
DAYS = [
    "11/22\n(D0)",
    "11/23\n(D1)",
    "11/24\n(D2)",
    "11/25\n(D3)",
    "11/26\n(D4)",
    "11/27\n(D5)",
    "11/28\n(D6)",
    "11/29\n(D7)",
    "11/30\n(D8)",
    "12/01\n(D9)",
    "12/02\n(D10)",
    "12/03\n(D11)",
    "12/04\n(D12)",
    "12/05\n(D13)",
    "12/06\n(D14)",
]

IDEAL_REMAINING = [70, 65, 60, 55, 50, 45, 40, 35, 30, 25, 20, 15, 10, 5, 0]

# D0 (基线启动前) ~ D13 (2026-12-05 提前 1 天全部完成，70/70 SP 归零)
ACTUAL_REMAINING = [70, 62, 55, 45, 40, 34, 29, 27, 22, 18, 14, 10, 5, 0]

# D13 已归零，无需绘制预计收尾虚线
PLANNED_REMAINING = None


def configure_fonts() -> None:
    plt.rcParams["font.sans-serif"] = [
        "Microsoft YaHei",
        "SimHei",
        "PingFang SC",
        "Noto Sans CJK SC",
        "DejaVu Sans",
    ]
    plt.rcParams["axes.unicode_minus"] = False


def render_burndown(out_dir: Path) -> None:
    fig, ax = plt.subplots(figsize=(11.5, 6.2), dpi=160)
    fig.patch.set_facecolor(BG_PAGE)
    ax.set_facecolor(BG_CARD)

    x_all = list(range(len(DAYS)))
    x_act = list(range(len(ACTUAL_REMAINING)))
    current_idx = len(ACTUAL_REMAINING) - 1

    # 1. 理想燃尽线
    ax.plot(
        x_all,
        IDEAL_REMAINING,
        linestyle="--",
        linewidth=2.0,
        color=COLOR_IDEAL,
        label="理想燃尽线（5.0 SP/天）",
        zorder=2,
    )

    # 2. 实际剩余曲线（实线 + 浅绿填充）
    ax.plot(
        x_act,
        ACTUAL_REMAINING,
        marker="o",
        markersize=6.5,
        linewidth=2.8,
        color=COLOR_PRIMARY,
        label="实际剩余工作量（11/23–12/05 已清零）",
        zorder=4,
    )
    ax.fill_between(x_act, ACTUAL_REMAINING, color=COLOR_PRIMARY_LIGHT, alpha=0.45, zorder=1)

    for idx, val in enumerate(ACTUAL_REMAINING):
        y_off = -14 if idx in (12, 13) else 8
        ax.annotate(
            f"{val}",
            (idx, val),
            textcoords="offset points",
            xytext=(0, y_off),
            ha="center",
            fontsize=9,
            fontweight="bold",
            color=COLOR_PRIMARY,
        )

    # 3. 预计剩余轨迹（点划线，已归零时不绘制）
    if PLANNED_REMAINING:
        x_plan = list(range(current_idx, len(DAYS)))
        ax.plot(
            x_plan,
            PLANNED_REMAINING,
            linestyle="-.",
            marker="o",
            markersize=5,
            linewidth=2.2,
            color=COLOR_ACCENT,
            label="预计收尾轨迹",
            zorder=3,
        )
        for offset_i, val in enumerate(PLANNED_REMAINING[1:], start=1):
            px = current_idx + offset_i
            ax.annotate(
                f"{val}",
                (px, val),
                textcoords="offset points",
                xytext=(0, 8),
                ha="center",
                fontsize=8.5,
                color=COLOR_ACCENT,
            )

    # 4. 当前进度竖线标注（放在竖线左侧空白处，避免越界）
    ax.axvline(current_idx, color=COLOR_ACCENT, linestyle=":", linewidth=1.6, alpha=0.85, zorder=2)
    completed_sp = TOTAL_SP - ACTUAL_REMAINING[current_idx]
    completed_pct = completed_sp / TOTAL_SP * 100
    ax.text(
        current_idx - 0.25,
        66.5,
        f"12/05 (D13) 全部完成\n已完成 {completed_sp}/{TOTAL_SP} SP ({completed_pct:.0f}%)\n提前 1 天燃尽归零",
        fontsize=9,
        color=COLOR_TEXT,
        ha="right",
        va="top",
        bbox=dict(boxstyle="round,pad=0.45", facecolor="#fffbeb", edgecolor=COLOR_ACCENT, alpha=0.95),
        zorder=5,
    )

    # 5. 关键拐点标注（错开位置避免重叠）
    ax.annotate(
        "D3: Wellbeing 引擎与\nv2 五表迁移合入 (-10 SP)",
        xy=(3, ACTUAL_REMAINING[3]),
        xytext=(1.1, 31.5),
        fontsize=8.5,
        color=COLOR_TEXT,
        arrowprops=dict(arrowstyle="->", color=COLOR_PRIMARY, lw=1.1, connectionstyle="arc3,rad=0.15"),
        bbox=dict(boxstyle="round,pad=0.3", facecolor=BG_PAGE, edgecolor=COLOR_PRIMARY, alpha=0.92),
    )
    ax.annotate(
        "D7: 真机联调与窗口轮询排障\n节奏小幅放缓 (-2 SP)",
        xy=(7, ACTUAL_REMAINING[7]),
        xytext=(4.3, 14.5),
        fontsize=8.5,
        color=COLOR_TEXT,
        arrowprops=dict(arrowstyle="->", color=COLOR_MUTED, lw=1.1, connectionstyle="arc3,rad=-0.15"),
        bbox=dict(boxstyle="round,pad=0.3", facecolor=BG_PAGE, edgecolor=COLOR_MUTED, alpha=0.92),
    )

    # 样式细节
    ax.set_title(
        "DeskMate Alpha 冲刺 14 天燃尽图（2026-11-23 ~ 2026-12-06）",
        fontsize=14,
        fontweight="bold",
        color=COLOR_TEXT,
        pad=22,
    )
    fig.text(
        0.5,
        0.915,
        "总任务规模：70 Story Points（AL-01 ~ AL-10）｜ 12/05 (D13) 提前 1 天完成全部任务",
        ha="center",
        fontsize=9.5,
        color=COLOR_MUTED,
    )
    ax.set_ylabel("剩余工作量（Story Points）", fontsize=10.5, color=COLOR_TEXT)
    ax.set_xticks(x_all)
    ax.set_xticklabels(DAYS, fontsize=8.5, color=COLOR_TEXT)
    ax.set_ylim(-2, 76)
    ax.set_xlim(-0.4, len(DAYS) - 0.5)
    ax.yaxis.grid(True, linestyle="--", color=COLOR_GRID, linewidth=0.9)
    ax.xaxis.grid(True, linestyle=":", color=COLOR_GRID, linewidth=0.6)
    for spine in ("top", "right"):
        ax.spines[spine].set_visible(False)
    for spine in ("left", "bottom"):
        ax.spines[spine].set_color("#cbd5e1")

    ax.legend(loc="lower left", frameon=True, facecolor=BG_CARD, edgecolor=COLOR_GRID, fontsize=9)
    fig.tight_layout(rect=[0, 0, 1, 0.90])

    fig.savefig(out_dir / "alpha_burndown.png", dpi=300, facecolor=BG_PAGE)
    fig.savefig(out_dir / "alpha_burndown.svg", facecolor=BG_PAGE)
    plt.close(fig)


def render_progress_curve(out_dir: Path) -> None:
    fig, ax1 = plt.subplots(figsize=(11.5, 6.2), dpi=160)
    fig.patch.set_facecolor(BG_PAGE)
    ax1.set_facecolor(BG_CARD)
    ax2 = ax1.twinx()

    x_all = list(range(len(DAYS)))
    x_act = list(range(len(ACTUAL_REMAINING)))
    current_idx = len(ACTUAL_REMAINING) - 1

    # 计算每日交付 SP 与累计完成率
    actual_daily = [0] + [
        ACTUAL_REMAINING[i - 1] - ACTUAL_REMAINING[i] for i in range(1, len(ACTUAL_REMAINING))
    ]
    actual_pct = [(TOTAL_SP - r) / TOTAL_SP * 100 for r in ACTUAL_REMAINING]
    ideal_pct = [(TOTAL_SP - r) / TOTAL_SP * 100 for r in IDEAL_REMAINING]

    # 右轴：每日交付柱状图
    bar_act = ax2.bar(
        x_act[1:],
        actual_daily[1:],
        width=0.52,
        color=COLOR_PRIMARY_LIGHT,
        edgecolor=COLOR_PRIMARY,
        linewidth=1.1,
        label="每日实际交付 SP（右轴）",
        zorder=1,
    )
    for idx, (bar, val) in enumerate(zip(bar_act, actual_daily[1:]), start=1):
        x_center = bar.get_x() + bar.get_width() / 2
        if idx == current_idx:
            x_center -= 0.14
        ax2.text(
            x_center,
            val + 0.35,
            f"+{val}",
            ha="center",
            va="bottom",
            fontsize=8.5,
            color=COLOR_PRIMARY,
            fontweight="bold",
        )

    if PLANNED_REMAINING:
        x_plan = list(range(current_idx, len(DAYS)))
        planned_daily = [
            PLANNED_REMAINING[i - 1] - PLANNED_REMAINING[i] for i in range(1, len(PLANNED_REMAINING))
        ]
        planned_pct = [(TOTAL_SP - r) / TOTAL_SP * 100 for r in PLANNED_REMAINING]

        bar_plan = ax2.bar(
            x_plan[1:],
            planned_daily,
            width=0.52,
            color="#fef3c7",
            edgecolor=COLOR_ACCENT,
            linestyle="--",
            linewidth=1.1,
            label="每日计划交付 SP（右轴）",
            zorder=1,
        )
        for bar, val in zip(bar_plan, planned_daily):
            ax2.text(
                bar.get_x() + bar.get_width() / 2,
                val + 0.35,
                f"+{val}",
                ha="center",
                va="bottom",
                fontsize=8.5,
                color=COLOR_ACCENT,
            )

    # 保证左轴折线画在右轴柱子之上
    ax1.set_zorder(ax2.get_zorder() + 1)
    ax1.patch.set_visible(False)

    # 左轴：累计完成率曲线
    ax1.plot(
        x_all,
        ideal_pct,
        linestyle="--",
        linewidth=1.9,
        color=COLOR_IDEAL,
        label="理想累计进度（左轴）",
        zorder=3,
    )
    ax1.plot(
        x_act,
        actual_pct,
        marker="o",
        markersize=6,
        linewidth=2.8,
        color=COLOR_PRIMARY,
        label="实际累计进度（左轴）",
        zorder=5,
    )
    for idx, pct in enumerate(actual_pct):
        if idx == 0:
            continue
        ax1.annotate(
            f"{pct:.0f}%",
            (idx, pct),
            textcoords="offset points",
            xytext=(0, 8),
            ha="center",
            fontsize=8.5,
            fontweight="bold",
            color=COLOR_PRIMARY,
        )

    if PLANNED_REMAINING:
        ax1.plot(
            x_plan,
            planned_pct,
            linestyle="-.",
            marker="o",
            markersize=5,
            linewidth=2.2,
            color=COLOR_ACCENT,
            label="预计收尾进度（左轴）",
            zorder=4,
        )
        for offset_i, pct in enumerate(planned_pct[1:], start=1):
            px = current_idx + offset_i
            ax1.annotate(
                f"{pct:.0f}%",
                (px, pct),
                textcoords="offset points",
                xytext=(0, 8),
                ha="center",
                fontsize=8.5,
                color=COLOR_ACCENT,
            )

    ax1.axvline(current_idx, color=COLOR_ACCENT, linestyle=":", linewidth=1.5, alpha=0.85)

    ax1.set_title(
        "DeskMate Alpha 冲刺实际进度曲线与每日交付速率（2026-11-23 ~ 2026-12-06）",
        fontsize=14,
        fontweight="bold",
        color=COLOR_TEXT,
        pad=22,
    )
    fig.text(
        0.5,
        0.915,
        "左轴：累计完成率（%）｜ 右轴：每日交付 Story Points（12/05 完成全部 70 SP，日均 5.4 SP）",
        ha="center",
        fontsize=9.5,
        color=COLOR_MUTED,
    )
    ax1.set_ylabel("累计完成百分比（%）", fontsize=10.5, color=COLOR_TEXT)
    ax2.set_ylabel("每日交付 Story Points", fontsize=10.5, color=COLOR_MUTED)
    ax1.set_xticks(x_all)
    ax1.set_xticklabels(DAYS, fontsize=8.5, color=COLOR_TEXT)
    ax1.set_ylim(-4, 112)
    ax2.set_ylim(0, 22)
    ax1.set_xlim(-0.5, len(DAYS) - 0.5)
    ax1.yaxis.set_major_formatter(mticker.PercentFormatter())
    ax1.yaxis.grid(True, linestyle="--", color=COLOR_GRID, linewidth=0.9)
    ax1.spines["top"].set_visible(False)
    ax2.spines["top"].set_visible(False)
    ax1.spines["left"].set_color("#cbd5e1")
    ax1.spines["bottom"].set_color("#cbd5e1")
    ax2.spines["right"].set_color("#cbd5e1")

    handles1, labels1 = ax1.get_legend_handles_labels()
    handles2, labels2 = ax2.get_legend_handles_labels()
    ax1.legend(
        handles1 + handles2,
        labels1 + labels2,
        loc="upper left",
        frameon=True,
        facecolor=BG_CARD,
        edgecolor=COLOR_GRID,
        fontsize=8.5,
    )
    fig.tight_layout(rect=[0, 0, 1, 0.90])

    fig.savefig(out_dir / "alpha_progress_curve.png", dpi=300, facecolor=BG_PAGE)
    fig.savefig(out_dir / "alpha_progress_curve.svg", facecolor=BG_PAGE)
    plt.close(fig)


def main() -> None:
    configure_fonts()
    out_dir = Path(__file__).resolve().parent.parent / "figures"
    out_dir.mkdir(parents=True, exist_ok=True)
    render_burndown(out_dir)
    render_progress_curve(out_dir)
    print(f"Generated charts in: {out_dir}")


if __name__ == "__main__":
    main()
