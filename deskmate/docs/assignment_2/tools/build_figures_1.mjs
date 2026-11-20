// 生成图 01 ~ 图 08（架构、硬件连接、用例图、泳道活动图、类图）
import fs from 'node:fs/promises';
import path from 'node:path';
import { PALETTE, svgDoc, box, groupBox, arrowLine, actor, useCase, umlClass, esc } from './svg_kit.mjs';

export async function buildFiguresPart1(outDir) {
  // ---------------------------------------------------------------------------
  // 01. 功能架构思维导图 (01_mindmap.svg)
  // ---------------------------------------------------------------------------
  {
    const W = 1440, H = 860;
    const cx = 720, cy = 445;
    const branches = [
      {
        side: 'left', y: 120, color: PALETTE.blue, soft: PALETTE.blueSoft, border: PALETTE.blueBorder,
        title: '1. 多源状态感知',
        items: ['米家硬件: 人体传感器2 / 温湿度计3 / 台灯与插座态', 'Windows 节奏: 键鼠计数(禁录内容) / 前台分类 / 锁屏', '语音入口: 小爱音箱云端轮询(≤1.2s) / 浏览器语音兜底']
      },
      {
        side: 'left', y: 365, color: PALETTE.green, soft: PALETTE.greenSoft, border: PALETTE.greenBorder,
        title: '2. 语音路由与多智能体规划',
        items: ['VoiceRouter: 30s 确认窗口 + 11 条快速路径正则(≤3s)', 'Orchestrator: Function Calling 任务拆解与 2s 超时安抚', 'Env/PC Agent: 灯光/空调选择 + 6 步有界 ReAct 联网/看图']
      },
      {
        side: 'left', y: 610, color: PALETTE.amber, soft: PALETTE.amberSoft, border: PALETTE.amberBorder,
        title: '3. 软硬件协同执行',
        items: ['环境控制: 台灯 2600~5000K / 插座 / 小爱红外静默控空调', '桌面编排: 白名单启动 IDE/目录/URL + DPI 自适应分屏', '信息辅助: 内存截图 VL 分析 / 代码自动写剪贴板 + Toast']
      },
      {
        side: 'right', y: 120, color: PALETTE.purple, soft: PALETTE.purpleSoft, border: PALETTE.purpleBorder,
        title: '4. 无摄像头健康关怀 (Wellbeing)',
        items: ['个人基线: 近 7 天活跃分钟活动率中位数（下限 20/min）', '5 维疲劳融合: 在座时长/节奏暴跌/发呆/闷热/深夜(0~100)', '渐进干预 & 心流保护: L1 呼吸灯→L2 语音→L3 休息 / 顺延≤2次']
      },
      {
        side: 'right', y: 365, color: PALETTE.green, soft: PALETTE.greenSoft, border: PALETTE.greenBorder,
        title: '5. 前台 Web 控制台 (Vue 3)',
        items: ['我的工位 & 工作台: 专注倒计时 / 设备调光 / 工作台 CRUD', '桌伴助手: SSE 流式输出 / 工具轨迹折叠 / 右侧结果抽屉', '每日复盘 & 设置: 3 类统计图表 / AI 点评 / 阈值即时生效']
      },
      {
        side: 'right', y: 610, color: PALETTE.rose, soft: PALETTE.roseSoft, border: PALETTE.roseBorder,
        title: '6. 后台运维与线上演示沙盒',
        items: ['演示沙盒: VirtualEdge 全真模拟 21 工具 + 6 类事件注入', '账号与权限: admin/demo 租户隔离 / PBKDF2 / JWT 鉴权', '审计与运维: VoiceLog 轨迹审计 / Edge 健康监控 / 30天清理']
      }
    ];

    let body = '';
    for (const b of branches) {
      const bx = b.side === 'left' ? 54 : 886;
      const bw = 500, bh = 160;
      const startX = b.side === 'left' ? cx - 120 : cx + 120;
      const endX = b.side === 'left' ? bx + bw : bx;
      const endY = b.y + bh / 2;
      const ctrlX = (startX + endX) / 2;
      body += `<path d="M ${startX} ${cy} C ${ctrlX} ${cy}, ${ctrlX} ${endY}, ${endX} ${endY}" fill="none" stroke="${b.border}" stroke-width="2.5"/>`;
      body += `<rect x="${bx}" y="${b.y}" width="${bw}" height="${bh}" rx="12" fill="#ffffff" stroke="${b.border}" stroke-width="1.8" filter="url(#cardShadow)"/>`;
      body += `<rect x="${bx}" y="${b.y}" width="${bw}" height="36" rx="12" fill="${b.soft}"/>`;
      body += `<rect x="${bx}" y="${b.y + 24}" width="${bw}" height="12" fill="${b.soft}"/>`;
      body += `<line x1="${bx}" y1="${b.y + 36}" x2="${bx + bw}" y2="${b.y + 36}" stroke="${b.border}" stroke-width="1"/>`;
      body += `<text x="${bx + 16}" y="${b.y + 24}" font-size="14" font-weight="700" fill="${b.color}">${esc(b.title)}</text>`;
      b.items.forEach((it, idx) => {
        const iy = b.y + 62 + idx * 32;
        body += `<circle cx="${bx + 18}" cy="${iy - 4}" r="3.2" fill="${b.color}"/>`;
        body += `<text x="${bx + 30}" y="${iy}" font-size="12" fill="${PALETTE.ink}">${esc(it)}</text>`;
      });
    }
    // 中心根节点
    body += `<rect x="${cx - 122}" y="${cy - 48}" width="244" height="96" rx="20" fill="${PALETTE.green}" stroke="${PALETTE.greenDark}" stroke-width="2.5" filter="url(#cardShadow)"/>`;
    body += `<text x="${cx}" y="${cy - 8}" text-anchor="middle" font-size="20" font-weight="700" fill="#ffffff">DeskMate 桌伴</text>`;
    body += `<text x="${cx}" y="${cy + 18}" text-anchor="middle" font-size="12.5" fill="#d9eadf">桌面智能体功能架构图</text>`;

    await fs.writeFile(
      path.join(outDir, '01_mindmap.svg'),
      svgDoc({ width: W, height: H, title: '图 1  DeskMate 桌伴系统功能架构思维导图', subtitle: '自顶向下分解 6 大功能主干与 18 项核心子能力（对照 PRD v0.2 与 CONTRACTS v2）', body })
    );
  }

  // ---------------------------------------------------------------------------
  // 02. 系统六层总体架构图 (02_layered_arch.svg)
  // ---------------------------------------------------------------------------
  {
    const W = 1360, H = 900;
    const layers = [
      {
        y: 96, h: 100, tag: 'L1 表现与交互层', fill: PALETTE.greenSoft, border: PALETTE.greenBorder, color: PALETTE.green,
        cards: [
          { x: 210, w: 350, t: 'Web 前台控制台 (Vue 3 + TS)', l: ['工位看板 / 工作台管理 / 对话抽屉 / 复盘 / 沙盒'] },
          { x: 580, w: 340, t: 'Web 后台管理原型 (运维审计)', l: ['节点健康 / 账号隔离 / ToolSpec / VoiceLog 审计'] },
          { x: 940, w: 370, t: '小爱语音交互端 (L05C + 兜底语音)', l: ['自然语言唤醒 / ≤60字口语播报 / 30s 多轮确认'] },
        ]
      },
      {
        y: 218, h: 100, tag: 'L2 网关与通信层', fill: PALETTE.blueSoft, border: PALETTE.blueBorder, color: PALETTE.blue,
        cards: [
          { x: 210, w: 260, t: 'Nginx 反向代理 (HTTPS/WSS)', l: ['静态资源托管 · SSE 零缓冲'] },
          { x: 490, w: 270, t: 'REST + SSE 接入 (FastAPI)', l: ['JWT Bearer 鉴权 · /api/chat 流'] },
          { x: 780, w: 260, t: 'WebHub (/ws/web)', l: ['snapshot 快照 · 200ms 增量节流'] },
          { x: 1060, w: 250, t: 'EdgeHub (/ws/edge)', l: ['Edge Token · Future RPC 超时管理'] },
        ]
      },
      {
        y: 340, h: 148, tag: 'L3 业务与智能体层', fill: '#f4f8f5', border: PALETTE.greenBorder, color: PALETTE.greenDark,
        cards: [
          { x: 210, w: 255, t: 'VoiceRouter & 确认窗', l: ['30s expect_confirmation', '11 条快速路径正则 (≤3s)'] },
          { x: 485, w: 280, t: 'Orchestrator & 子智能体', l: ['协调者 Function Calling', '环境 Agent + 6步电脑 ReAct'] },
          { x: 785, w: 255, t: 'WorkspaceExecutor', l: ['环境/电脑双分支并行并发', '部分失败降级汇总 · 分屏编排'] },
          { x: 1060, w: 250, t: '引擎层 Focus / Presence / WB', l: ['专注番茄状态机 · 离座阶梯', 'WellbeingEngine 5维疲劳/心流'] },
        ]
      },
      {
        y: 510, h: 106, tag: 'L4 数据与状态层', fill: PALETTE.purpleSoft, border: PALETTE.purpleBorder, color: PALETTE.purple,
        cards: [
          { x: 210, w: 360, t: 'StateStore 内存实时状态中心', l: ['devices / presence / focus / fatigue (按用户隔离)'] },
          { x: 590, w: 380, t: 'SQLModel ORM + SQLite (v1 7表 + v2 5表)', l: ['SchemaVersion 迁移 · 用户隔离持久化 · 30天清理'] },
          { x: 990, w: 320, t: '隐私红线与安全策略', l: ['禁用摄像头 · 截图零落盘 · 键鼠只计数'] },
        ]
      },
      {
        y: 638, h: 106, tag: 'L5 边缘适配与模拟层', fill: PALETTE.amberSoft, border: PALETTE.amberBorder, color: PALETTE.amber,
        cards: [
          { x: 210, w: 270, t: 'EdgeWsClient & ToolRegistry', l: ['主动外连 · edge.hello 动态注册'] },
          { x: 500, w: 280, t: 'PlatformBase (Win / Mock)', l: ['pywin32/mss/pynput 窗口与键鼠'] },
          { x: 800, w: 255, t: 'VoiceBridge & HA 适配器', l: ['小米云轮询 · HA REST 服务'] },
          { x: 1075, w: 235, t: 'VirtualEdge 虚拟现场', l: ['云端全真模拟 21 工具 (Demo)'] },
        ]
      },
      {
        y: 766, h: 100, tag: 'L6 物理硬件与外部服务', fill: '#f8f9fa', border: PALETTE.lineLight, color: PALETTE.secondary,
        cards: [
          { x: 210, w: 350, t: '米家设备与传感器 (5 类实体)', l: ['台灯1S / 插座3 / 人体2 / 温湿度计3 / 小爱 L05C'] },
          { x: 580, w: 350, t: '红外空调 & Windows 桌面环境', l: ['小爱 IR 静默指令 / VS Code / Chrome / 剪贴板'] },
          { x: 950, w: 360, t: '外部大模型与搜索服务', l: ['qwen-plus / qwen-turbo / qwen-vl-plus / Bocha'] },
        ]
      }
    ];

    let body = '';
    layers.forEach((L, idx) => {
      body += `<rect x="30" y="${L.y}" width="1300" height="${L.h}" rx="10" fill="${L.fill}" stroke="${L.border}" stroke-width="1.4"/>`;
      body += `<rect x="42" y="${L.y + 12}" width="152" height="${L.h - 24}" rx="8" fill="#ffffff" stroke="${L.border}" stroke-width="1.2"/>`;
      body += `<text x="118" y="${L.y + L.h / 2 + 5}" text-anchor="middle" font-size="13" font-weight="700" fill="${L.color}">${esc(L.tag)}</text>`;
      for (const c of L.cards) {
        body += box({
          x: c.x, y: L.y + 12, w: c.w, h: L.h - 24,
          title: c.t, lines: c.l, fill: '#ffffff', stroke: L.border, titleSize: 12.5, textSize: 11, rx: 8
        });
      }
      if (idx < layers.length - 1) {
        const ay1 = L.y + L.h;
        const ay2 = layers[idx + 1].y;
        [380, 680, 980].forEach(ax => {
          body += arrowLine({ points: [[ax, ay1], [ax, ay2]], color: PALETTE.line, width: 1.5, markerEnd: 'url(#arrow)', markerStart: 'url(#arrow)' });
        });
      }
    });

    await fs.writeFile(
      path.join(outDir, '02_layered_arch.svg'),
      svgDoc({ width: W, height: H, title: '图 2  DeskMate 系统六层总体架构图', subtitle: '自顶向下分层解耦：核心大脑驻留云端（L3），边缘端与虚拟现场共享同一契约接口（L5）', body })
    );
  }

  // ---------------------------------------------------------------------------
  // 03. 云边协同部署与硬件物理连接拓扑图 (03_deployment_hw.svg)
  // ---------------------------------------------------------------------------
  {
    const W = 1440, H = 880;
    let body = '';
    // 左侧：书桌现场物理拓扑
    body += groupBox({ x: 30, y: 100, w: 690, h: 745, label: '书桌现场节点（Windows 10/11 笔记本 + 局域网米家硬件）', fill: '#f6faf7', stroke: PALETTE.greenBorder });
    // 硬件设备区
    body += groupBox({ x: 52, y: 138, w: 646, h: 315, label: '物理硬件与感知层（6 类实体设备）', fill: '#ffffff', stroke: PALETTE.blueBorder });

    body += box({ x: 74, y: 168, w: 195, h: 86, title: '米家台灯 1S (lamp)', lines: ['yeelink.light.lamp4', '2600~5000K · Wi-Fi 接入'], fill: PALETTE.amberSoft, stroke: PALETTE.amberBorder, titleSize: 12.5, textSize: 11 });
    body += box({ x: 286, y: 168, w: 195, h: 86, title: '米家智能插座 3 (plug)', lines: ['cuco.plug.v3', '通断控制+功率监测 · Wi-Fi'], fill: PALETTE.amberSoft, stroke: PALETTE.amberBorder, titleSize: 12.5, textSize: 11 });
    body += box({ x: 498, y: 168, w: 180, h: 86, title: '桌面/宿舍空调 (ac)', lines: ['红外虚拟受控设备', '无状态回传→推测态'], fill: PALETTE.blueSoft, stroke: PALETTE.blueBorder, titleSize: 12.5, textSize: 11 });

    body += box({ x: 74, y: 342, w: 185, h: 86, title: '人体传感器 2 (motion)', lines: ['lumi.motion.bmgl01', '移动+光照 · BLE 蓝牙'], fill: PALETTE.greenSoft, stroke: PALETTE.greenBorder, titleSize: 12, textSize: 11 });
    body += box({ x: 274, y: 342, w: 195, h: 86, title: '智能温湿度计 3 (climate)', lines: ['miaomiaoce.t9', '温度/湿度 · BLE 蓝牙'], fill: PALETTE.greenSoft, stroke: PALETTE.greenBorder, titleSize: 12, textSize: 11 });
    body += box({ x: 484, y: 342, w: 194, h: 86, title: '小爱音箱 Play 增强版 (网关)', lines: ['L05C · Wi-Fi + IR + BLE网关', '语音桥 / TTS / 红外发射'], fill: PALETTE.purpleSoft, stroke: PALETTE.purpleBorder, titleSize: 12, textSize: 11 });

    // 物理连线
    body += arrowLine({ points: [[581, 342], [581, 254]], color: PALETTE.rose, dashed: true, label: '38kHz 红外 IR', labelY: 298 });
    body += arrowLine({ points: [[259, 385], [274, 385]], color: PALETTE.blue, markerEnd: '', width: 1 });
    body += arrowLine({ points: [[166, 342], [166, 300], [520, 300], [520, 342]], color: PALETTE.blue, label: 'BLE 蓝牙 Mesh 上报', labelX: 340, labelY: 293 });

    // Docker HA & Windows Edge
    body += box({ x: 56, y: 486, w: 300, h: 148, title: 'Home Assistant (Docker Desktop)', lines: ['端口 :8123 · ha_xiaomi_home 官方集成', '统一暴露 light / switch / sensor / notify 实体', '提供 REST API + WS 事件推流与 Token 鉴权'], fill: PALETTE.blueSoft, stroke: PALETTE.blueBorder, titleSize: 13, textSize: 11.5 });
    body += box({ x: 386, y: 486, w: 312, h: 148, title: 'Windows 笔记本 · Edge Agent', lines: ['python -m deskmate_edge (DPI=2 感知)', 'VoiceBridge (1.2s 轮询) + InputMonitor (60s)', 'pywin32 窗口编排 / mss 截图 / pyperclip 剪贴板'], fill: PALETTE.greenSoft, stroke: PALETTE.greenBorder, titleSize: 13, textSize: 11.5 });

    body += box({ x: 56, y: 676, w: 642, h: 142, title: '边缘侧安全与协议适配层 (edge/deskmate_edge/)', lines: [
      '• ToolRegistry: 动态上报 21 项 ToolSpec JSON Schema，执行 Pydantic 参数校验与超时熔断',
      '• PlatformBase 工厂隔离: platform_win (Windows API) vs platform_mock (跨平台单测)',
      '• 隐私与硬件保护: 严禁记录按键内容；色温强制钳位 2600K~5000K 防止 MIoT 属性越界'
    ], fill: '#ffffff', stroke: PALETTE.lineLight, align: 'left', titleSize: 13, textSize: 11.5 });

    // 连接 HA 和 Edge
    body += arrowLine({ points: [[356, 560], [386, 560]], color: PALETTE.blue, label: 'REST', labelY: 545, markerStart: 'url(#arrowBlue)', markerEnd: 'url(#arrowBlue)' });
    body += arrowLine({ points: [[170, 453], [170, 486]], color: PALETTE.amber, markerStart: 'url(#arrowAmber)', markerEnd: 'url(#arrowAmber)' });

    // 中间：小米云 & 公网链路
    body += box({ x: 755, y: 150, w: 220, h: 120, title: '小米 IoT 云 & 对话云', lines: ['MIoT 设备状态同步', 'userprofile.mina.mi.com', '对话历史拉取 (.mi.token)'], fill: '#fff9f2', stroke: PALETTE.amberBorder, titleSize: 13, textSize: 11 });
    body += arrowLine({ points: [[698, 210], [755, 210]], color: PALETTE.amber, markerStart: 'url(#arrowAmber)', markerEnd: 'url(#arrowAmber)', label: 'Wi-Fi', labelY: 198 });
    body += arrowLine({ points: [[755, 248], [728, 248], [728, 520], [698, 520]], color: PALETTE.amber, dashed: true, label: '1.2s HTTPS 轮询', labelX: 735, labelY: 380 });

    // 右侧：云服务器 Docker 部署
    body += groupBox({ x: 755, y: 315, w: 655, h: 530, label: '云服务器节点（Docker Compose 部署 · 2C2G）', fill: '#f5f8fb', stroke: PALETTE.blueBorder });
    body += box({ x: 785, y: 360, w: 270, h: 110, title: 'Nginx 反向代理容器', lines: ['HTTPS :443 / HTTP :8080', '静态托管 frontend/dist', '反代 /api · /ws · SSE 零缓冲'], fill: '#ffffff', stroke: PALETTE.blueBorder, titleSize: 13, textSize: 11.5 });
    body += box({ x: 1095, y: 360, w: 285, h: 110, title: '浏览器 Web 控制台', lines: ['PC 桌面端 (1440px)', '平板/手机响应式 (390px)', '前台控制台 + 后台管理原型'], fill: PALETTE.greenSoft, stroke: PALETTE.greenBorder, titleSize: 13, textSize: 11.5 });

    body += box({ x: 800, y: 515, w: 348, h: 165, title: 'DeskMate Backend (FastAPI 容器)', lines: [
      '• 非 root Python 3.11 + Uvicorn 单 Worker',
      '• /ws/edge (EDGE_TOKEN) + /ws/web (JWT)',
      '• Orchestrator / WorkspaceExec / Presence / Focus',
      '• WellbeingEngine (5维疲劳打分 + 心流保护)'
    ], fill: '#ffffff', stroke: PALETTE.greenBorder, align: 'left', titleSize: 13, textSize: 11.5 });

    body += box({ x: 1175, y: 515, w: 205, h: 76, title: 'VirtualEdge 模拟器', lines: ['demo 账号隔离沙盒', '内存模拟 21 项工具'], fill: PALETTE.purpleSoft, stroke: PALETTE.purpleBorder, titleSize: 12.5, textSize: 11 });
    body += box({ x: 1175, y: 604, w: 205, h: 76, title: 'SQLite 命名卷', lines: ['deskmate_data:/data', '12 表 ORM 持久化'], fill: PALETTE.amberSoft, stroke: PALETTE.amberBorder, titleSize: 12.5, textSize: 11 });

    body += box({ x: 800, y: 718, w: 580, h: 98, title: '外部云端 AI 与搜索服务 (OpenAI 兼容接口)', lines: [
      '• 主推理模型 (LLM_MODEL=qwen-plus): 协调者与电脑 Agent 6 步 ReAct 工具规划',
      '• 快速模型 (LLM_FAST_MODEL=qwen-turbo) & 视觉模型 (qwen-vl-plus): 话术、日报与内存截图分析',
      '• 联网搜索 (SEARCH_PROVIDER=llm_builtin / Bocha Web Search API)'
    ], fill: '#ffffff', stroke: PALETTE.lineLight, align: 'left', titleSize: 12.5, textSize: 11 });

    // 云边 wss 连接
    body += arrowLine({ points: [[698, 598], [800, 598]], color: PALETTE.green, width: 2.2, markerStart: 'url(#arrowGreen)', markerEnd: 'url(#arrowGreen)', label: 'wss /ws/edge', labelX: 749, labelY: 580 });
    body += arrowLine({ points: [[1095, 415], [1055, 415]], color: PALETTE.blue, markerStart: 'url(#arrowBlue)', markerEnd: 'url(#arrowBlue)', label: 'HTTPS+WSS', labelY: 400 });
    body += arrowLine({ points: [[920, 470], [920, 515]], color: PALETTE.blue, markerStart: 'url(#arrowBlue)', markerEnd: 'url(#arrowBlue)' });
    body += arrowLine({ points: [[1145, 553], [1175, 553]], color: PALETTE.purple, dashed: true, markerStart: 'url(#arrow)', markerEnd: 'url(#arrow)' });
    body += arrowLine({ points: [[1145, 642], [1175, 642]], color: PALETTE.amber, markerStart: 'url(#arrowAmber)', markerEnd: 'url(#arrowAmber)' });
    body += arrowLine({ points: [[1050, 680], [1050, 718]], color: PALETTE.line, markerStart: 'url(#arrow)', markerEnd: 'url(#arrow)' });

    await fs.writeFile(
      path.join(outDir, '03_deployment_hw.svg'),
      svgDoc({ width: W, height: H, title: '图 3  DeskMate 云边协同部署与硬件物理连接拓扑图', subtitle: '现场 Edge 主动外连云端 WebSocket 解决无公网 IP 痛点；标注 6 款硬件型号、通信协议与容器部署拓扑', body })
    );
  }

  // ---------------------------------------------------------------------------
  // 04. UML 用例图 (04_uml_usecase.svg)
  // ---------------------------------------------------------------------------
  {
    const W = 1440, H = 920;
    let body = '';
    // 系统边界
    body += `<rect x="270" y="96" width="900" height="795" rx="14" fill="#fafcfa" stroke="${PALETTE.green}" stroke-width="2"/>`;
    body += `<text x="720" y="124" text-anchor="middle" font-size="16" font-weight="700" fill="${PALETTE.green}">DeskMate 桌伴智能系统边界（前台应用 + 后台运维）</text>`;
    body += `<line x1="270" y1="138" x2="1170" y2="138" stroke="${PALETTE.lineLight}" stroke-width="1"/>`;

    // 前台与后台分区虚线
    body += `<line x1="290" y1="646" x2="1150" y2="646" stroke="${PALETTE.lineLight}" stroke-width="1.4" stroke-dasharray="6 4"/>`;
    body += `<text x="305" y="160" font-size="12" font-weight="700" fill="${PALETTE.green}">前台核心应用用例区</text>`;
    body += `<text x="305" y="668" font-size="12" font-weight="700" fill="${PALETTE.blue}">后台管理与运维用例区</text>`;

    // 参与者：左
    body += actor({ x: 115, y: 170, name: '学生用户 (admin)', role: '主使用者 · 语音/Web', color: PALETTE.green });
    body += actor({ x: 115, y: 440, name: '演示评审员 (demo)', role: '无硬件沙盒验收', color: PALETTE.purple });
    body += actor({ x: 115, y: 710, name: '系统管理员', role: '后台运维与审计', color: PALETTE.blue });

    // 参与者：右
    body += actor({ x: 1320, y: 185, name: 'Windows Edge 端', role: '桌面执行与键鼠采集', color: PALETTE.amber });
    body += actor({ x: 1320, y: 445, name: '米家设备与小爱', role: '灯/空调/插座/传感器', color: PALETTE.green });
    body += actor({ x: 1320, y: 710, name: '外部 LLM 与搜索', role: '千问文本/VL/联网', color: PALETTE.rose });

    // 用例椭圆
    const ucs = {
      login: { cx: 410, cy: 205, rx: 86, ry: 25, lines: ['账号登录与鉴权'] },
      ws: { cx: 410, cy: 285, rx: 92, ry: 26, lines: ['一句话唤醒工作台'] },
      wsCrud: { cx: 650, cy: 205, rx: 92, ry: 25, lines: ['工作台配置 CRUD'] },
      voiceFast: { cx: 410, cy: 370, rx: 92, ry: 26, lines: ['语音/网页快速控制'] },
      pcAssist: { cx: 650, cy: 370, rx: 95, ry: 28, lines: ['隔空声控电脑助手', '(搜网/看图/剪贴板)'] },
      focus: { cx: 410, cy: 465, rx: 90, ry: 26, lines: ['专注番茄钟管理'] },
      fatigue: { cx: 660, cy: 465, rx: 96, ry: 28, lines: ['疲劳检测与渐进介入'] },
      flow: { cx: 920, cy: 465, rx: 86, ry: 26, lines: ['心流保护顺延'] },
      presence: { cx: 920, cy: 285, rx: 94, ry: 26, lines: ['离座感知与级联节能'] },
      report: { cx: 650, cy: 565, rx: 92, ry: 26, lines: ['查看每日 AI 复盘报告'] },
      demoSandbox: { cx: 410, cy: 565, rx: 92, ry: 26, lines: ['演示事件注入 (沙盒)'] },
      confirm: { cx: 920, cy: 370, rx: 88, ry: 25, lines: ['30s 语音多轮确认'] },

      // 后台用例
      admNode: { cx: 420, cy: 725, rx: 96, ry: 25, lines: ['监控 Edge/HA 节点健康'], fill: PALETTE.blueSoft, stroke: PALETTE.blue },
      admUser: { cx: 680, cy: 725, rx: 96, ry: 25, lines: ['用户账号与沙盒隔离管理'], fill: PALETTE.blueSoft, stroke: PALETTE.blue },
      admTool: { cx: 940, cy: 725, rx: 100, ry: 25, lines: ['设备映射与 ToolSpec 治理'], fill: PALETTE.blueSoft, stroke: PALETTE.blue },
      admLog: { cx: 540, cy: 820, rx: 96, ry: 25, lines: ['VoiceLog 隐私脱敏审计'], fill: PALETTE.blueSoft, stroke: PALETTE.blue },
      admRule: { cx: 830, cy: 820, rx: 98, ry: 25, lines: ['快速路径正则与阈值配置'], fill: PALETTE.blueSoft, stroke: PALETTE.blue },
    };

    // 关联线先绘制（位于用例椭圆底层），并沿行间走廊走线避免穿越文本
    // 用户 -> 前台用例
    [ucs.login, ucs.ws, ucs.voiceFast, ucs.focus].forEach(u => {
      body += arrowLine({ points: [[148, 220], [u.cx - u.rx, u.cy]], markerEnd: '', color: PALETTE.green });
    });
    body += arrowLine({ points: [[148, 205], [295, 165], [535, 165], [568, 195]], markerEnd: '', color: PALETTE.green });
    body += arrowLine({ points: [[148, 228], [295, 326], [535, 326], [568, 355]], markerEnd: '', color: PALETTE.green });
    body += arrowLine({ points: [[148, 238], [282, 515], [535, 515], [575, 550]], markerEnd: '', color: PALETTE.green });

    // 演示评审员
    body += arrowLine({ points: [[148, 478], [282, 205], [324, 205]], markerEnd: '', color: PALETTE.purple });
    body += arrowLine({ points: [[148, 492], [ucs.demoSandbox.cx - ucs.demoSandbox.rx, ucs.demoSandbox.cy]], markerEnd: '', color: PALETTE.purple });
    body += arrowLine({ points: [[148, 502], [285, 612], [545, 612], [585, 585]], markerEnd: '', color: PALETTE.purple });

    // 管理员
    [ucs.admNode, ucs.admUser, ucs.admLog].forEach(u => {
      body += arrowLine({ points: [[148, 760], [u.cx - u.rx, u.cy]], markerEnd: '', color: PALETTE.blue });
    });
    body += arrowLine({ points: [[148, 775], [320, 865], [732, 825]], markerEnd: '', color: PALETTE.blue });
    body += arrowLine({ points: [[148, 750], [540, 682], [840, 720]], markerEnd: '', color: PALETTE.blue });

    // 右侧系统参与者关联
    body += arrowLine({ points: [[1288, 235], [1014, 285]], markerEnd: '', color: PALETTE.amber });
    body += arrowLine({ points: [[1288, 250], [1055, 326], [735, 326], [715, 350]], markerEnd: '', color: PALETTE.amber });
    body += arrowLine({ points: [[1288, 495], [1014, 290]], markerEnd: '', color: PALETTE.green });
    body += arrowLine({ points: [[1288, 505], [1045, 418], [525, 418], [485, 388]], markerEnd: '', color: PALETTE.green });
    body += arrowLine({ points: [[1288, 755], [1055, 515], [765, 515], [718, 392]], markerEnd: '', color: PALETTE.rose });
    body += arrowLine({ points: [[1288, 765], [742, 565]], markerEnd: '', color: PALETTE.rose });

    for (const u of Object.values(ucs)) {
      body += useCase(u);
    }

    // <<include>> 与 <<extend>> 关系
    body += arrowLine({ points: [[502, 285], [826, 285]], dashed: true, label: '<<include>>', color: PALETTE.blue, markerEnd: 'url(#openArrow)' });
    body += arrowLine({ points: [[318, 285], [295, 285], [295, 465], [320, 465]], dashed: true, label: '<<include>>', labelX: 295, labelY: 416, color: PALETTE.blue, markerEnd: 'url(#openArrow)' });
    body += arrowLine({ points: [[834, 465], [756, 465]], dashed: true, label: '<<extend>>', color: PALETTE.purple, markerEnd: 'url(#openArrow)' });
    body += arrowLine({ points: [[832, 370], [745, 370]], dashed: true, label: '<<extend>>', color: PALETTE.purple, markerEnd: 'url(#openArrow)' });

    await fs.writeFile(
      path.join(outDir, '04_uml_usecase.svg'),
      svgDoc({ width: W, height: H, title: '图 4  DeskMate 系统 UML 用例图', subtitle: '严格遵循 UML 2.5 用例建模规范：区分 6 类参与者、前后台边界与 <<include>>/<<extend>> 关系', body })
    );
  }

  // ---------------------------------------------------------------------------
  // 05. UML 泳道活动图 A：语音路由与场景1/2多智能体协同 (05_uml_activity_work.svg)
  // ---------------------------------------------------------------------------
  {
    const W = 1400, H = 900;
    let body = '';
    const lanes = [
      { x: 30, w: 280, title: '用户 / 小爱音箱', fill: '#fafbf9' },
      { x: 310, w: 320, title: 'Edge 语音桥 & VoiceRouter', fill: '#f6faf7' },
      { x: 630, w: 430, title: 'Orchestrator / 执行器 / PC Agent', fill: '#f5f8fb' },
      { x: 1060, w: 310, title: 'Windows 桌面 & 米家硬件', fill: '#fffaf3' },
    ];
    for (const ln of lanes) {
      body += `<rect x="${ln.x}" y="94" width="${ln.w}" height="776" fill="${ln.fill}" stroke="${PALETTE.lineLight}" stroke-width="1.4"/>`;
      body += `<rect x="${ln.x}" y="94" width="${ln.w}" height="38" fill="${PALETTE.greenSoft}" stroke="${PALETTE.lineLight}" stroke-width="1.4"/>`;
      body += `<text x="${ln.x + ln.w / 2}" y="118" text-anchor="middle" font-size="13.5" font-weight="700" fill="${PALETTE.ink}">${esc(ln.title)}</text>`;
    }

    // 起点
    body += `<circle cx="170" cy="172" r="12" fill="${PALETTE.ink}"/>`;
    body += box({ x: 65, y: 215, w: 210, h: 52, rx: 16, title: '说出语音或网页输入', lines: ['如“开始写软工”/“分析截图”'], fill: '#ffffff', stroke: PALETTE.green });
    body += arrowLine({ points: [[170, 184], [170, 215]] });

    // Edge 捕获与确认判断
    body += box({ x: 345, y: 215, w: 250, h: 52, rx: 16, title: '轮询捕获并打断原生回答', lines: ['voice.heard 上报 /ws/edge'], fill: '#ffffff', stroke: PALETTE.green });
    body += arrowLine({ points: [[275, 241], [345, 241]] });

    // 菱形：命中确认窗口或快速路径？
    const d1x = 470, d1y = 335;
    body += `<polygon points="${d1x},${d1y - 34} ${d1x + 95},${d1y} ${d1x},${d1y + 34} ${d1x - 95},${d1y}" fill="#ffffff" stroke="${PALETTE.amber}" stroke-width="1.8" filter="url(#cardShadow)"/>`;
    body += `<text x="${d1x}" y="${d1y - 3}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${PALETTE.ink}">命中 30s 确认窗</text>`;
    body += `<text x="${d1x}" y="${d1y + 13}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${PALETTE.ink}">或 11 条快速正则?</text>`;
    body += arrowLine({ points: [[470, 267], [470, 301]] });

    // 快速分支
    body += box({ x: 345, y: 425, w: 250, h: 56, rx: 16, title: '快速路径执行 (≤3s 无 LLM)', lines: ['直接派发 lamp_set / ac_set 等'], fill: PALETTE.greenSoft, stroke: PALETTE.green });
    body += arrowLine({ points: [[470, 369], [470, 425]], label: '命中', labelX: 492, labelY: 400 });

    // Orchestrator 分支
    body += box({ x: 675, y: 305, w: 340, h: 60, rx: 16, title: 'Orchestrator 意图理解与任务分解', lines: ['超 2s 先播“稍等” · 判定工作台 or 电脑任务'], fill: PALETTE.blueSoft, stroke: PALETTE.blue });
    body += arrowLine({ points: [[565, 335], [675, 335]], label: '未命中', labelY: 324 });

    // 菱形：任务类型
    const d2x = 845, d2y = 435;
    body += `<polygon points="${d2x},${d2y - 30} ${d2x + 88},${d2y} ${d2x},${d2y + 30} ${d2x - 88},${d2y}" fill="#ffffff" stroke="${PALETTE.blue}" stroke-width="1.8" filter="url(#cardShadow)"/>`;
    body += `<text x="${d2x}" y="${d2y + 4}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${PALETTE.ink}">start_work 还是 delegate?</text>`;
    body += arrowLine({ points: [[845, 365], [845, 405]] });

    // 并行工作台 Fork 条
    body += `<rect x="670" y="505" width="210" height="6" rx="3" fill="${PALETTE.ink}"/>`;
    body += arrowLine({ points: [[790, 452], [775, 452], [775, 505]], label: '场景1工作台', labelX: 730, labelY: 472 });

    body += box({ x: 648, y: 535, w: 120, h: 56, rx: 12, title: '环境分支', lines: ['灯+≥27.5℃空调'], fill: PALETTE.greenSoft, stroke: PALETTE.green, titleSize: 11.5, textSize: 10.5 });
    body += box({ x: 778, y: 535, w: 125, h: 56, rx: 12, title: '电脑分支', lines: ['开软件+分屏排窗'], fill: PALETTE.amberSoft, stroke: PALETTE.amber, titleSize: 11.5, textSize: 10.5 });
    body += arrowLine({ points: [[708, 511], [708, 535]] });
    body += arrowLine({ points: [[840, 511], [840, 535]] });

    // Join 条
    body += `<rect x="670" y="616" width="210" height="6" rx="3" fill="${PALETTE.ink}"/>`;
    body += arrowLine({ points: [[708, 591], [708, 616]] });
    body += arrowLine({ points: [[840, 591], [840, 616]] });

    // 场景2 ReAct
    body += box({ x: 915, y: 515, w: 132, h: 98, rx: 14, title: 'PC Agent', lines: ['≤6步 ReAct 循环', 'Schema 校验', '截图内存分析', '生成代码/摘要'], fill: PALETTE.purpleSoft, stroke: PALETTE.purple, titleSize: 12, textSize: 10.5 });
    body += arrowLine({ points: [[933, 435], [981, 435], [981, 515]], label: '场景2助手', labelX: 982, labelY: 475 });

    // 右侧硬件执行动作
    body += box({ x: 1090, y: 425, w: 250, h: 64, rx: 14, title: 'HA / 红外执行设备指令', lines: ['台灯亮度色温 / 空调制冷'], fill: '#ffffff', stroke: PALETTE.amber });
    body += box({ x: 1090, y: 530, w: 250, h: 80, rx: 14, title: 'Windows 桌面工具执行', lines: ['open_folder/url + arrange_windows', 'take_screenshot / write_clipboard'], fill: '#ffffff', stroke: PALETTE.amber });
    body += arrowLine({ points: [[595, 453], [1090, 453]], color: PALETTE.green });
    body += arrowLine({ points: [[903, 563], [908, 636], [1070, 636], [1070, 558], [1090, 558]], color: PALETTE.amber });
    body += arrowLine({ points: [[1047, 582], [1090, 582]], color: PALETTE.purple });

    // 汇总与三路输出
    body += box({ x: 675, y: 668, w: 340, h: 60, rx: 16, title: '汇总结果与单失败降级说明', lines: ['创建 FocusSession / 写 VoiceLog (脱敏轨迹)'], fill: '#ffffff', stroke: PALETTE.green });
    body += arrowLine({ points: [[775, 622], [775, 668]] });
    body += arrowLine({ points: [[981, 613], [981, 668]] });

    body += box({ x: 60, y: 760, w: 220, h: 64, rx: 16, title: '小爱 ≤60字口语播报', lines: ['+ 网页 SSE / assist.result', '+ 代码剪贴板 & Win Toast'], fill: PALETTE.greenSoft, stroke: PALETTE.green });
    body += arrowLine({ points: [[470, 481], [470, 792], [280, 792]], color: PALETTE.green });
    body += arrowLine({ points: [[845, 728], [845, 792], [280, 792]], color: PALETTE.blue });

    // 终点
    body += `<circle cx="170" cy="705" r="14" fill="#ffffff" stroke="${PALETTE.ink}" stroke-width="2"/>`;
    body += `<circle cx="170" cy="705" r="8" fill="${PALETTE.ink}"/>`;
    body += arrowLine({ points: [[170, 760], [170, 719]] });

    await fs.writeFile(
      path.join(outDir, '05_uml_activity_work.svg'),
      svgDoc({ width: W, height: H, title: '图 5  UML 泳道活动图（语音交互与工作台/电脑助手核心流程）', subtitle: '含并发 Fork/Join 节点、快速路径分流、6 步有界 ReAct 及三路输出归集', body })
    );
  }

  // ---------------------------------------------------------------------------
  // 06. UML 泳道活动图 B：无摄像头疲劳检测与离座阶梯 (06_uml_activity_wellbeing.svg)
  // ---------------------------------------------------------------------------
  {
    const W = 1400, H = 880;
    let body = '';
    const lanes = [
      { x: 30, w: 310, title: 'Edge 采集 (键鼠 / 传感器 / 锁屏)', fill: '#fafbf9' },
      { x: 340, w: 340, title: 'Presence & Focus 引擎', fill: '#f6faf7' },
      { x: 680, w: 370, title: 'WellbeingEngine 健康与心流引擎', fill: '#f5f8fb' },
      { x: 1050, w: 320, title: '物理联动 & Web 端触达', fill: '#fffaf3' },
    ];
    for (const ln of lanes) {
      body += `<rect x="${ln.x}" y="94" width="${ln.w}" height="756" fill="${ln.fill}" stroke="${PALETTE.lineLight}" stroke-width="1.4"/>`;
      body += `<rect x="${ln.x}" y="94" width="${ln.w}" height="38" fill="${PALETTE.blueSoft}" stroke="${PALETTE.lineLight}" stroke-width="1.4"/>`;
      body += `<text x="${ln.x + ln.w / 2}" y="118" text-anchor="middle" font-size="13" font-weight="700" fill="${PALETTE.ink}">${esc(ln.title)}</text>`;
    }

    body += `<circle cx="185" cy="164" r="11" fill="${PALETTE.ink}"/>`;
    body += box({ x: 55, y: 198, w: 260, h: 64, rx: 14, title: '每 60s 采集 InputMinute', lines: ['只累加按键/点击/滚轮计数', '提取前台分类 · 禁录字符内容'], fill: '#ffffff', stroke: PALETTE.green });
    body += arrowLine({ points: [[185, 175], [185, 198]] });

    body += box({ x: 55, y: 470, w: 260, h: 64, rx: 14, title: '监听锁屏与人体移动', lines: ['pc.session(locked) 立即上报', '人体传感器移动 + 温湿度数据'], fill: '#ffffff', stroke: PALETTE.amber });

    // Wellbeing 疲劳分支
    body += box({ x: 715, y: 194, w: 300, h: 72, rx: 14, title: '更新个人基线与 5 维疲劳打分', lines: ['Score = 在座(30)+降速(30)+发呆(15)', '+闷热(15)+深夜(10) · 阅读降权'], fill: PALETTE.blueSoft, stroke: PALETTE.blue });
    body += arrowLine({ points: [[315, 230], [715, 230]] });

    const fdx = 865, fdy = 328;
    body += `<polygon points="${fdx},${fdy - 30} ${fdx + 100},${fdy} ${fdx},${fdy + 30} ${fdx - 100},${fdy}" fill="#ffffff" stroke="${PALETTE.blue}" stroke-width="1.8"/>`;
    body += `<text x="${fdx}" y="${fdy + 4}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${PALETTE.ink}">评分阈值与冷却判定?</text>`;
    body += arrowLine({ points: [[865, 266], [865, 298]] });

    body += box({ x: 700, y: 386, w: 102, h: 66, rx: 10, title: 'L1 ≥40', lines: ['无声呼吸灯'], fill: PALETTE.greenSoft, stroke: PALETTE.green, titleSize: 12, textSize: 10.5 });
    body += box({ x: 814, y: 386, w: 104, h: 66, rx: 10, title: 'L2 ≥55/10m', lines: ['语音+空调问'], fill: PALETTE.amberSoft, stroke: PALETTE.amber, titleSize: 12, textSize: 10.5 });
    body += box({ x: 930, y: 386, w: 102, h: 66, rx: 10, title: 'L3 ≥75', lines: ['强制切休息'], fill: PALETTE.roseSoft, stroke: PALETTE.rose, titleSize: 12, textSize: 10.5 });
    body += arrowLine({ points: [[810, 348], [751, 348], [751, 386]] });
    body += arrowLine({ points: [[865, 358], [865, 386]] });
    body += arrowLine({ points: [[920, 348], [981, 348], [981, 386]] });

    // 番茄钟到期心流判定
    body += box({ x: 375, y: 300, w: 270, h: 62, rx: 14, title: 'FocusEngine 到点检查', lines: ['remaining_seconds == 0', '调用 check_flow_extension()'], fill: '#ffffff', stroke: PALETTE.green });
    body += box({ x: 715, y: 500, w: 300, h: 64, rx: 14, title: '心流保护判定 (≤2 次)', lines: ['近10min 活跃 ≥ 基线×1.1 且 ≤L1', '→ 自动顺延 10 分钟 + 轻呼吸灯'], fill: PALETTE.purpleSoft, stroke: PALETTE.purple });
    body += arrowLine({ points: [[510, 362], [510, 532], [715, 532]], label: '到点判定', labelX: 600, labelY: 520 });

    // 离座阶梯控制
    body += box({ x: 375, y: 470, w: 270, h: 64, rx: 14, title: '在座 / 离座融合判定', lines: ['锁屏立即离座；或静默 ≥3 分钟', '暂停 FocusSession 并记暂停次数'], fill: '#ffffff', stroke: PALETTE.amber });
    body += arrowLine({ points: [[315, 502], [375, 502]] });

    body += box({ x: 375, y: 576, w: 270, h: 86, rx: 14, title: '离座时间阶梯节能', lines: ['• ≥3m / 锁屏: 10% 2500K 伴眠光', '• ≥15m: 关台灯 + 关桌面插座', '• ≥30m: 红外关闭空调 (失败重试)'], fill: PALETTE.amberSoft, stroke: PALETTE.amber });
    body += arrowLine({ points: [[510, 534], [510, 576]] });

    body += box({ x: 375, y: 702, w: 270, h: 64, rx: 14, title: '回座自动恢复', lines: ['恢复离开前灯光与插座状态', '恢复剩余秒数并播报“欢迎回来”'], fill: PALETTE.greenSoft, stroke: PALETTE.green });
    body += arrowLine({ points: [[510, 662], [510, 702]], label: '检测到人', labelX: 546, labelY: 684 });

    // 右侧动作触达
    body += box({ x: 1085, y: 386, w: 250, h: 178, rx: 14, title: '渐进健康干预执行', lines: [
      '• lamp_effect(breathe, 10s)',
      '• speaker_tts(40字内关心语)',
      '• 闷热追问 + 30s 确认降 1℃',
      '• 网页 rest_overlay 休息遮罩'
    ], fill: '#ffffff', stroke: PALETTE.rose, align: 'left' });
    body += arrowLine({ points: [[1032, 419], [1085, 419]] });
    body += arrowLine({ points: [[1015, 532], [1085, 532]] });

    body += box({ x: 1085, y: 610, w: 250, h: 156, rx: 14, title: '节能与状态同步', lines: [
      '• 伴眠光 / 断灯断插座 / 关空调',
      '• WebHub 200ms 增量推前台',
      '• 落库 FatigueEvent / FocusSession'
    ], fill: '#ffffff', stroke: PALETTE.green, align: 'left' });
    body += arrowLine({ points: [[645, 619], [1085, 645]] });
    body += arrowLine({ points: [[645, 734], [1085, 734]] });

    body += `<circle cx="1210" cy="806" r="14" fill="#ffffff" stroke="${PALETTE.ink}" stroke-width="2"/>`;
    body += `<circle cx="1210" cy="806" r="8" fill="${PALETTE.ink}"/>`;
    body += arrowLine({ points: [[1210, 766], [1210, 792]] });

    await fs.writeFile(
      path.join(outDir, '06_uml_activity_wellbeing.svg'),
      svgDoc({ width: W, height: H, title: '图 6  UML 泳道活动图（无摄像头疲劳介入、心流保护与离座节能）', subtitle: '体现隐私红线（键鼠只计数）、个人基线、5 维评分、滞回防抖与阶梯设备节能', body })
    );
  }

  // ---------------------------------------------------------------------------
  // 07. UML 类图 A：后端核心引擎与多智能体 (07_uml_class_backend.svg)
  // ---------------------------------------------------------------------------
  {
    const W = 1480, H = 920;
    let body = '';

    const cRuntime = umlClass({
      x: 560, y: 105, w: 340, title: 'Runtime', headerFill: PALETTE.greenSoft, stroke: PALETTE.green,
      attrs: ['- user: User', '- db: Database', '- clock: Clock', '- settings: dict', '+ store: StateStore', '+ edge: EdgeHub', '+ web: WebHub', '+ focus: FocusEngine', '+ presence: PresenceEngine', '+ voice: VoiceRouter', '+ orchestrator: Orchestrator', '+ wellbeing: WellbeingEngine?'],
      methods: ['+ handle(text, conv_id, sink): dict', '+ event(name, payload): None', '+ inject(kind, value): dict', '+ tick(): None', '+ apply_wellbeing_action(action): None']
    });

    const cVoice = umlClass({
      x: 95, y: 115, w: 335, title: 'VoiceRouter', headerFill: PALETTE.blueSoft, stroke: PALETTE.blue,
      attrs: ['- rt: Runtime', '+ FAST_PATH: list[tuple]'],
      methods: ['+ route(text, conv_id): tuple', '+ execute_fast(action, match): tuple']
    });

    const cOrch = umlClass({
      x: 95, y: 310, w: 335, title: 'Orchestrator', headerFill: PALETTE.blueSoft, stroke: PALETTE.blue,
      attrs: ['- rt: Runtime', '+ histories: OrderedDict'],
      methods: ['+ run(text, conv_id): tuple', '+ delegate(agent, task): str', '+ loop(agent, messages, tools): str', '+ dispatch(agent, name, args): Any']
    });

    const cWork = umlClass({
      x: 95, y: 535, w: 335, title: 'WorkspaceExecutor', headerFill: PALETTE.blueSoft, stroke: PALETTE.blue,
      attrs: ['- runtime: Runtime', '- lock: asyncio.Lock'],
      methods: ['+ start(workspace, goal, min): dict']
    });

    const cLLM = umlClass({
      x: 95, y: 695, w: 335, title: 'LLMClient', headerFill: PALETTE.purpleSoft, stroke: PALETTE.purple,
      attrs: ['- config: Config', '- http: httpx.AsyncClient'],
      methods: ['+ complete(msgs, tools, model, on_delta): dict']
    });

    const cEdgeHub = umlClass({
      x: 1030, y: 105, w: 390, title: 'EdgeHub', headerFill: PALETTE.amberSoft, stroke: PALETTE.amber,
      attrs: ['- store: StateStore', '- virtual: VirtualEdge', '+ ws: WebSocket?', '+ pending: dict[str, Future]', '+ registered: dict[str, dict]'],
      methods: ['+ register(ws, payload): None', '+ call(tool, args, timeout): dict', '+ resolve(payload): None', '+ disconnect(ws): None']
    });

    const cVirtual = umlClass({
      x: 1030, y: 345, w: 390, title: 'VirtualEdge', headerFill: PALETTE.amberSoft, stroke: PALETTE.amber,
      attrs: ['- store: StateStore', '+ clipboard: str', '+ windows: list[dict]', '+ fail_tools: set[str]'],
      methods: ['+ reset_devices(): None', '+ call(name, args): dict']
    });

    const cWebHub = umlClass({
      x: 1030, y: 545, w: 390, title: 'WebHub', headerFill: PALETTE.amberSoft, stroke: PALETTE.amber,
      attrs: ['+ clients: dict[WebSocket, Queue]', '- pending: dict[str, Any]'],
      methods: ['+ attach(ws, snapshot): None', '+ publish(name, payload): None', '+ patch(changed): None']
    });

    const cFocus = umlClass({
      x: 520, y: 520, w: 220, title: 'FocusEngine', headerFill: PALETTE.greenSoft, stroke: PALETTE.green,
      attrs: ['- user_id: int', '- resume_phase: str', '- focus_minutes: int'],
      methods: ['+ start(ws, goal, min): dict', '+ pause() / resume()', '+ stop(reason): dict?', '+ tick(settings): str?']
    });

    const cPresence = umlClass({
      x: 765, y: 520, w: 230, title: 'PresenceEngine', headerFill: PALETTE.greenSoft, stroke: PALETTE.green,
      attrs: ['- last_motion: datetime', '- last_input: datetime', '+ locked: bool', '- away_since: datetime?'],
      methods: ['+ pc_session(payload): None', '+ tick(): None', '+ action(tool, args): bool']
    });

    const cStore = umlClass({
      x: 520, y: 740, w: 220, title: 'StateStore', headerFill: PALETTE.purpleSoft, stroke: PALETTE.purple,
      attrs: ['+ data: dict[str, Any]'],
      methods: ['+ snapshot(): dict', '+ update(**changed): None', '+ device(name, value): None']
    });

    const cWB = umlClass({
      x: 765, y: 720, w: 270, title: 'IWellbeingEngine', stereotype: '<<Protocol · WellbeingEngine>>', headerFill: PALETTE.roseSoft, stroke: PALETTE.rose,
      attrs: [],
      methods: ['+ on_minute_stats(stat, focus, temp)', '+ check_flow_extension(session_id)', '+ on_user_left(is_locked)', '+ generate_daily_report(date_str)']
    });

    const cCImpl = umlClass({
      x: 1090, y: 735, w: 330, title: 'WellbeingEngine (成员 C 实现)', headerFill: PALETTE.roseSoft, stroke: PALETTE.rose,
      attrs: ['- baseline_cache: dict', '- fatigue_state: FatigueState'],
      methods: ['+ on_minute_stats(...): WellbeingAction', '+ check_flow_extension(...): bool']
    });

    body += cRuntime.svg + cVoice.svg + cOrch.svg + cWork.svg + cLLM.svg + cEdgeHub.svg + cVirtual.svg + cWebHub.svg + cFocus.svg + cPresence.svg + cStore.svg + cWB.svg + cCImpl.svg;

    // 组合/聚合/依赖关系线
    body += arrowLine({ points: [[560, 175], [430, 175]], markerStart: 'url(#diamondSolid)', markerEnd: 'url(#openArrow)', label: '1' });
    body += arrowLine({ points: [[560, 270], [495, 270], [495, 395], [430, 395]], markerStart: 'url(#diamondSolid)', markerEnd: 'url(#openArrow)' });
    body += arrowLine({ points: [[560, 340], [472, 340], [472, 580], [430, 580]], markerStart: 'url(#diamondSolid)', markerEnd: 'url(#openArrow)' });
    body += arrowLine({ points: [[95, 415], [48, 415], [48, 745], [95, 745]], dashed: true, markerEnd: 'url(#openArrow)', label: '调用大模型', labelX: 48, labelY: 585 });

    body += arrowLine({ points: [[900, 195], [1030, 195]], markerStart: 'url(#diamondSolid)', markerEnd: 'url(#openArrow)' });
    body += arrowLine({ points: [[1225, 290], [1225, 345]], markerStart: 'url(#diamondHollow)', markerEnd: 'url(#openArrow)', label: '离线降级' });
    body += arrowLine({ points: [[900, 255], [965, 255], [965, 620], [1030, 620]], markerStart: 'url(#diamondSolid)', markerEnd: 'url(#openArrow)' });

    body += arrowLine({ points: [[640, 445], [640, 520]], markerStart: 'url(#diamondSolid)', markerEnd: 'url(#openArrow)' });
    body += arrowLine({ points: [[840, 445], [840, 520]], markerStart: 'url(#diamondSolid)', markerEnd: 'url(#openArrow)' });
    body += arrowLine({ points: [[640, 710], [640, 740]], dashed: true, markerEnd: 'url(#openArrow)' });
    body += arrowLine({ points: [[880, 700], [880, 720]], dashed: true, markerEnd: 'url(#openArrow)', label: '注入' });
    body += arrowLine({ points: [[1090, 800], [1035, 800]], dashed: true, markerEnd: 'url(#hollowTri)', label: '实现' });

    await fs.writeFile(
      path.join(outDir, '07_uml_class_backend.svg'),
      svgDoc({ width: W, height: H, title: '图 7  后端平台核心类图 (backend/app/)', subtitle: '精确映射后端源码：Runtime 组合核心引擎、EdgeHub/VirtualEdge 透明切换、IWellbeingEngine 依赖注入', body })
    );
  }

  // ---------------------------------------------------------------------------
  // 08. UML 类图 B：Edge 跨平台抽象与数据实体类 (08_uml_class_edge_orm.svg)
  // ---------------------------------------------------------------------------
  {
    const W = 1460, H = 880;
    let body = '';
    body += groupBox({ x: 30, y: 98, w: 720, h: 750, label: '边缘端 Edge 跨平台抽象工厂类图 (edge/deskmate_edge/)', fill: '#f6faf7', stroke: PALETTE.greenBorder });
    body += groupBox({ x: 775, y: 98, w: 655, h: 750, label: '后端 SQLModel 数据实体与持久化层 (backend/app/db.py)', fill: '#f5f8fb', stroke: PALETTE.blueBorder });

    const cClient = umlClass({
      x: 55, y: 135, w: 305, title: 'EdgeWsClient', headerFill: PALETTE.greenSoft, stroke: PALETTE.green,
      attrs: ['+ backend_url: str', '- _ws: WebSocketClientProtocol?', '- _running: bool'],
      methods: ['+ start() / stop()', '+ send_event(name, payload)', '- _send_edge_hello()', '- _handle_message(raw_msg)']
    });
    const cVoiceBridge = umlClass({
      x: 55, y: 340, w: 305, title: 'VoiceBridge', headerFill: PALETTE.purpleSoft, stroke: PALETTE.purple,
      attrs: ['+ speaker_device_id: str', '- _last_timestamp: int', '- token_file: Path'],
      methods: ['+ start() / stop()', '- _poll_loop() // 1.2s', '- _fetch_records(headers): list']
    });
    const cReg = umlClass({
      x: 55, y: 530, w: 305, title: 'ToolRegistry', headerFill: PALETTE.amberSoft, stroke: PALETTE.amber,
      attrs: ['- _tools: dict[str, RegisteredTool]'],
      methods: ['+ register(name, schema, timeout)', '+ get_all_specs(): list[dict]', '+ dispatch(tool_name, args)']
    });
    const cRegTool = umlClass({
      x: 55, y: 700, w: 305, title: 'RegisteredTool', headerFill: PALETTE.amberSoft, stroke: PALETTE.amber,
      attrs: ['+ name: str', '+ args_schema: BaseModel?', '+ timeout_s: int'],
      methods: ['+ to_spec(): dict', '+ execute(raw_args): tuple']
    });

    const cPlatBase = umlClass({
      x: 410, y: 135, w: 315, title: 'PlatformBase', stereotype: '<<abstract>>', headerFill: PALETTE.blueSoft, stroke: PALETTE.blue,
      attrs: [],
      methods: ['+ set_dpi_awareness()*', '+ get_open_windows()*', '+ arrange_windows(layout)*', '+ take_screenshot(target)*', '+ read_clipboard() / write_clipboard()*', '+ open_app(name) / open_folder()*']
    });
    const cPlatWin = umlClass({
      x: 410, y: 365, w: 315, title: 'WindowsPlatform', headerFill: PALETTE.greenSoft, stroke: PALETTE.green,
      attrs: ['- dpi_aware: bool'],
      methods: ['+ set_dpi_awareness() // DPI=2', '+ arrange_windows() // pywin32', '+ take_screenshot() // mss+PIL']
    });
    const cPlatMock = umlClass({
      x: 410, y: 530, w: 315, title: 'MockPlatform', headerFill: '#f4f5f4', stroke: PALETTE.line,
      attrs: ['- mock_windows: list', '- mock_clipboard: str'],
      methods: ['+ arrange_windows() // 内存模拟', '+ take_screenshot() // 占位图']
    });
    const cInputMon = umlClass({
      x: 410, y: 690, w: 315, title: 'InputActivityMonitor', headerFill: PALETTE.roseSoft, stroke: PALETTE.rose,
      attrs: ['- _keys_count: int', '- _clicks_count: int', '- _scrolls_count: int', '- _app_switches: int'],
      methods: ['+ start() / stop()', '- _harvest_minute(): InputMinute']
    });

    body += cClient.svg + cVoiceBridge.svg + cReg.svg + cRegTool.svg + cPlatBase.svg + cPlatWin.svg + cPlatMock.svg + cInputMon.svg;

    body += arrowLine({ points: [[55, 585], [38, 585], [38, 225], [55, 225]], dashed: true, markerEnd: 'url(#openArrow)', label: 'dispatch', labelX: 46, labelY: 332 });
    body += arrowLine({ points: [[207, 675], [207, 700]], markerStart: 'url(#diamondSolid)', markerEnd: 'url(#openArrow)', label: '1..*' });
    body += arrowLine({ points: [[520, 365], [520, 332]], markerEnd: 'url(#hollowTri)' });
    body += arrowLine({ points: [[640, 530], [640, 505], [735, 505], [735, 250], [725, 250]], markerEnd: 'url(#hollowTri)' });

    // 右侧 SQLModel 实体类
    const eUser = umlClass({
      x: 800, y: 135, w: 260, title: 'User', stereotype: '<<SQLModel, table=True>>', headerFill: PALETTE.greenSoft, stroke: PALETTE.green,
      attrs: ['+ id: int?', '+ username: str (UK)', '+ password_hash: str', '+ is_demo: bool'], methods: []
    });
    const eSet = umlClass({
      x: 1130, y: 135, w: 275, title: 'UserSettings', stereotype: '<<SQLModel, table=True>>', headerFill: PALETTE.greenSoft, stroke: PALETTE.green,
      attrs: ['+ user_id: int (PK, FK)', '+ values: dict (JSON)'], methods: []
    });
    const eWs = umlClass({
      x: 800, y: 310, w: 270, title: 'WorkspaceProfile', stereotype: '<<SQLModel, table=True>>', headerFill: PALETTE.blueSoft, stroke: PALETTE.blue,
      attrs: ['+ id: int?', '+ user_id: int (FK)', '+ name: str / aliases: list', '+ focus_minutes: int', '+ lamp: dict / ac: dict', '+ items: list / layout: str'], methods: []
    });
    const eFocus = umlClass({
      x: 1120, y: 310, w: 285, title: 'FocusSession', stereotype: '<<SQLModel, table=True>>', headerFill: PALETTE.blueSoft, stroke: PALETTE.blue,
      attrs: ['+ id: int?', '+ user_id: int (FK)', '+ workspace_id: int?', '+ started_at / ended_at: str', '+ focus_seconds: int', '+ pomodoros_done / pause_count', '+ flow_extensions: int'], methods: []
    });
    const eCheck = umlClass({
      x: 800, y: 530, w: 270, title: 'FocusCheckpoint', stereotype: '<<SQLModel, table=True>>', headerFill: PALETTE.amberSoft, stroke: PALETTE.amber,
      attrs: ['+ user_id: int (PK)', '+ state: dict (JSON)'], methods: []
    });
    const eVoice = umlClass({
      x: 1120, y: 530, w: 285, title: 'VoiceLog', stereotype: '<<SQLModel, table=True>>', headerFill: PALETTE.amberSoft, stroke: PALETTE.amber,
      attrs: ['+ id: int?', '+ user_id: int (IDX)', '+ at: str / text: str', '+ route: str / trace: list', '+ reply: str / latency_ms: int', '+ ok: bool'], methods: []
    });
    const eDb = umlClass({
      x: 800, y: 710, w: 605, title: 'Database & SchemaVersion', headerFill: PALETTE.purpleSoft, stroke: PALETTE.purple,
      attrs: ['+ engine: Engine (SQLite / PostgreSQL 兼容)', '+ SchemaVersion.version: int (PK, 当前 v1)'],
      methods: ['+ migrate_and_seed(config: Config): None  // 幂等建表并预置 admin/demo', '+ settings(user_id: int): dict[str, Any]']
    });

    body += eUser.svg + eSet.svg + eWs.svg + eFocus.svg + eCheck.svg + eVoice.svg + eDb.svg;
    body += arrowLine({ points: [[1060, 195], [1130, 195]], label: '1 : 1', labelY: 185 });
    body += arrowLine({ points: [[930, 275], [930, 310]], label: '1 : N', labelX: 955, labelY: 294 });
    body += arrowLine({ points: [[1070, 405], [1120, 405]], label: '0..1 : N', labelY: 394 });

    await fs.writeFile(
      path.join(outDir, '08_uml_class_edge_orm.svg'),
      svgDoc({ width: W, height: H, title: '图 8  Edge 跨平台抽象层与后端 SQLModel 实体类图', subtitle: '左侧展示 Windows/Mock 平台解耦工厂模式；右侧展示已落库的核心持久化实体及迁移器', body })
    );
  }
}
