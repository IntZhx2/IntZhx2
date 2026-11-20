// 生成图 09 ~ 图 16（三大核心算法时序图、两大对象协作图、状态机、E-R 图、ORM 映射架构图）
import fs from 'node:fs/promises';
import path from 'node:path';
import { PALETTE, svgDoc, box, groupBox, arrowLine, erEntity, esc } from './svg_kit.mjs';

function seqParticipants(participants, topY, bottomY) {
  let svg = '';
  for (const p of participants) {
    const bw = p.w || 152;
    svg += box({ x: p.x - bw / 2, y: topY, w: bw, h: 46, rx: 8, title: p.label, lines: p.sub ? [p.sub] : [], fill: p.fill || PALETTE.greenSoft, stroke: p.stroke || PALETTE.green, titleSize: 12, textSize: 10 });
    svg += `<line x1="${p.x}" y1="${topY + 46}" x2="${p.x}" y2="${bottomY}" stroke="${PALETTE.lineLight}" stroke-width="1.6" stroke-dasharray="6 5"/>`;
    svg += box({ x: p.x - bw / 2, y: bottomY, w: bw, h: 34, rx: 6, title: p.label, fill: p.fill || PALETTE.greenSoft, stroke: p.stroke || PALETTE.green, titleSize: 11.5 });
  }
  return svg;
}

function seqMsg(x1, x2, y, text, opts = {}) {
  const { dashed = false, color = PALETTE.ink, labelOffset = -7, self = false } = opts;
  if (self) {
    const loopW = 54, loopH = 26;
    return `<g>
      <path d="M ${x1} ${y} L ${x1 + loopW} ${y} L ${x1 + loopW} ${y + loopH} L ${x1} ${y + loopH}" fill="none" stroke="${color}" stroke-width="1.5" marker-end="url(#arrow)"/>
      <rect x="${x1 + loopW + 6}" y="${y + 2}" width="${Math.max(80, text.length * 9 + 16)}" height="20" rx="4" fill="#ffffff"/>
      <text x="${x1 + loopW + 12}" y="${y + 16}" font-size="11.5" font-weight="600" fill="${color}">${esc(text)}</text>
    </g>`;
  }
  const midX = (x1 + x2) / 2;
  const tw = Math.max(60, text.length * 8.5 + 18);
  return `<g>
    <line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${color}" stroke-width="1.6" ${dashed ? 'stroke-dasharray="5 4"' : ''} marker-end="${dashed ? 'url(#openArrow)' : 'url(#arrow)'}"/>
    <rect x="${midX - tw / 2}" y="${y + labelOffset - 13}" width="${tw}" height="17" rx="3" fill="#ffffff" fill-opacity="0.92"/>
    <text x="${midX}" y="${y + labelOffset}" text-anchor="middle" font-size="11.5" font-weight="600" fill="${color}">${esc(text)}</text>
  </g>`;
}

function seqFrame(x, y, w, h, tag, title, color = PALETTE.blue) {
  const tagW = Math.max(46, tag.length * 9 + 16);
  return `<g>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="none" stroke="${color}" stroke-width="1.4" stroke-dasharray="5 3"/>
    <path d="M ${x} ${y} L ${x + tagW + 10} ${y} L ${x + tagW} ${y + 22} L ${x} ${y + 22} Z" fill="${color}"/>
    <text x="${x + 8}" y="${y + 15}" font-size="11" font-weight="700" fill="#ffffff">${esc(tag)}</text>
    <text x="${x + tagW + 18}" y="${y + 15}" font-size="11.5" font-weight="700" fill="${color}">${esc(title)}</text>
  </g>`;
}

function collabNode({ x, y, w = 175, h = 48, name, role = '', fill = '#ffffff', stroke = PALETTE.green }) {
  return `<g filter="url(#cardShadow)">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>
    <text x="${x + w / 2}" y="${y + (role ? 22 : 29)}" text-anchor="middle" font-size="12.5" font-weight="700" text-decoration="underline" fill="${PALETTE.ink}">${esc(name)}</text>
    ${role ? `<text x="${x + w / 2}" y="${y + 39}" text-anchor="middle" font-size="10.5" fill="${PALETTE.muted}">${esc(role)}</text>` : ''}
  </g>`;
}

export async function buildFiguresPart2(outDir) {
  // ---------------------------------------------------------------------------
  // 09. 时序图 A：场景 1 工作台并发与容错算法 (09_uml_seq_workspace.svg)
  // ---------------------------------------------------------------------------
  {
    const W = 1420, H = 900;
    const P = [
      { x: 100, w: 140, label: '用户 / 小爱', sub: 'Voice / Web' },
      { x: 300, w: 146, label: 'VoiceRouter', sub: '快速路径过滤' },
      { x: 510, w: 152, label: 'Orchestrator', sub: '协调者 + LLM', fill: PALETTE.blueSoft, stroke: PALETTE.blue },
      { x: 740, w: 162, label: 'WorkspaceExecutor', sub: '并发执行器', fill: PALETTE.blueSoft, stroke: PALETTE.blue },
      { x: 980, w: 152, label: 'EdgeHub', sub: 'RPC / VirtualEdge', fill: PALETTE.amberSoft, stroke: PALETTE.amber },
      { x: 1210, w: 160, label: 'FocusEngine & DB', sub: '会话持久化', fill: PALETTE.purpleSoft, stroke: PALETTE.purple },
    ];
    let body = seqParticipants(P, 95, 845);

    body += seqMsg(P[0].x, P[1].x, 175, '1. "我要开始写软工作业，帮我准备一下"');
    body += seqMsg(P[1].x, P[2].x, 212, '2. 未命中快速正则 → run(text)', { color: PALETTE.blue });
    body += seqMsg(P[2].x, P[2].x, 245, '3. LLM Function Calling → start_work(workspace="软工")', { self: true, color: PALETTE.blue });
    body += seqMsg(P[2].x, P[3].x, 305, '4. match_workspace("软工") 命中 → start(workspace)');

    // alt 未匹配时
    body += seqFrame(240, 328, 820, 68, 'alt', '工作台未配置时（Fuzzy Match 失败分支）', PALETTE.purple);
    body += seqMsg(P[2].x, P[4].x, 368, 'find_files(keyword) → 若找到则 voice_expect_reply(30s) 等口头确认', { dashed: true, color: PALETTE.purple });

    // par 并行执行
    body += seqFrame(580, 412, 510, 260, 'par', 'asyncio.gather(environment(), computer()) 并行执行且单项失败隔离', PALETTE.green);
    body += seqMsg(P[3].x, P[4].x, 462, '5a. lamp_set(on=true, 80%, 4000K)  [≤3s 先行]', { color: PALETTE.green });
    body += seqFrame(610, 480, 460, 58, 'opt', '室温 ≥ 27.5℃ 且空调推测关闭 & auto_rule="auto"', PALETTE.amber);
    body += seqMsg(P[3].x, P[4].x, 518, '5b. ac_set(on=true, mode="cool", temp=26)', { color: PALETTE.amber });
    body += `<line x1="580" y1="554" x2="1090" y2="554" stroke="${PALETTE.green}" stroke-width="1" stroke-dasharray="4 3"/>`;
    body += seqMsg(P[3].x, P[4].x, 585, '5c. gather(open_folder, open_url, open_app)', { color: PALETTE.blue });
    body += seqMsg(P[4].x, P[3].x, 618, '每项独立捕获 ToolError 并记录耗时 elapsed_ms', { dashed: true, color: PALETTE.muted });
    body += seqMsg(P[3].x, P[4].x, 654, '5d. arrange_windows("code_left_browser_right")  [启动完成后]', { color: PALETTE.blue });

    body += seqMsg(P[3].x, P[5].x, 706, '6. focus.start() 创建 FocusSession + FocusCheckpoint', { color: PALETTE.purple });
    body += seqMsg(P[3].x, P[2].x, 744, '7. 返回汇总 {focus, branches, failed_list, reply}', { dashed: true });
    body += seqMsg(P[2].x, P[4].x, 782, '8. speaker_tts("工作台已配置…预计专注45分钟，加油")', { color: PALETTE.green });
    body += seqMsg(P[2].x, P[0].x, 818, '9. 小爱语音播报 + SSE 推送工具轨迹与完成态', { dashed: true, color: PALETTE.green });

    await fs.writeFile(
      path.join(outDir, '09_uml_seq_workspace.svg'),
      svgDoc({ width: W, height: H, title: '图 9  UML 时序图：场景 1「工作台并发准备与容错算法」', subtitle: '对应 backend/app/agent/workspace_exec.py：环境/电脑并行执行、部分失败不阻断、窗口后置编排', body })
    );
  }

  // ---------------------------------------------------------------------------
  // 10. 时序图 B：场景 2 ReAct 6步规划与内存截图分析 (10_uml_seq_react_vl.svg)
  // ---------------------------------------------------------------------------
  {
    const W = 1420, H = 900;
    const P = [
      { x: 100, w: 140, label: '用户 / 小爱', sub: '语音/网页' },
      { x: 300, w: 146, label: 'Runtime', sub: '2s超时安抚' },
      { x: 515, w: 158, label: 'Orchestrator', sub: 'PC Agent (ReAct)', fill: PALETTE.blueSoft, stroke: PALETTE.blue },
      { x: 760, w: 160, label: 'LLM / VL / Search', sub: 'qwen-plus / vl-plus', fill: PALETTE.purpleSoft, stroke: PALETTE.purple },
      { x: 1005, w: 155, label: 'EdgeHub', sub: 'Schema 双重校验', fill: PALETTE.amberSoft, stroke: PALETTE.amber },
      { x: 1230, w: 155, label: 'Windows Edge & Web', sub: '截图/剪贴板/SSE', fill: PALETTE.greenSoft, stroke: PALETTE.green },
    ];
    let body = seqParticipants(P, 95, 845);

    body += seqMsg(P[0].x, P[1].x, 175, '1. "帮我分析桌面报错截图" / "写快排到剪贴板"');
    body += seqMsg(P[1].x, P[5].x, 212, '2. 启动 2s 异步安抚定时器 → 若超时先播“好的，正在处理”', { dashed: true, color: PALETTE.amber });
    body += seqMsg(P[1].x, P[2].x, 248, '3. orchestrator.run(text) → delegate("pc", task)');

    body += seqFrame(420, 272, 910, 415, 'loop', 'ReAct 规划循环 [最多 6 步 (max_agent_steps=6)，防模型死循环]', PALETTE.blue);
    body += seqMsg(P[2].x, P[3].x, 318, '4. complete(messages, PC_TOOLS + PC_LOCAL, qwen-plus)', { color: PALETTE.purple });
    body += seqMsg(P[3].x, P[2].x, 354, '5. 返回 tool_calls (如 analyze_screen / web_search / write_clipboard)', { dashed: true, color: PALETTE.purple });
    body += seqMsg(P[2].x, P[2].x, 386, '6. Draft202012Validator 校验工具白名单与参数', { self: true, color: PALETTE.amber });

    body += seqFrame(445, 442, 860, 142, 'opt', '分支：多模态截图分析（严禁图像落盘与写入日志轨迹）', PALETTE.rose);
    body += seqMsg(P[2].x, P[4].x, 482, '7a. take_screenshot(target, max_side=1280)', { color: PALETTE.amber });
    body += seqMsg(P[4].x, P[5].x, 514, 'mss 截屏/取桌面最新图 → 缩放 JPEG Base64 内存返回');
    body += seqMsg(P[2].x, P[3].x, 548, '7b. qwen-vl-plus 图像识别 → finally: image.clear() 立即释放内存', { color: PALETTE.rose });

    body += seqFrame(445, 598, 860, 74, 'opt', '分支：代码类结果自动写入系统剪贴板并弹窗提示', PALETTE.green);
    body += seqMsg(P[2].x, P[4].x, 638, '8. write_clipboard(code) + show_win_toast("参考代码已复制")', { color: PALETTE.green });
    body += seqMsg(P[2].x, P[5].x, 662, '9. trace 脱敏 (image_b64/text 替换为 [内容已省略]) → SSE 推前端', { dashed: true });

    body += seqMsg(P[2].x, P[5].x, 722, '10. WebHub.publish("assist.result", {kind, title, markdown}) 推右侧抽屉', { color: PALETTE.green });
    body += seqMsg(P[1].x, P[4].x, 760, '11. speech(reply) 剥离 Markdown 截断 ≤60 字 → speaker_tts 播报', { color: PALETTE.green });
    body += seqMsg(P[1].x, P[5].x, 796, '12. VoiceLog 写入脱敏轨迹与耗时 → 推送 voice.log 到网页', { dashed: true });

    await fs.writeFile(
      path.join(outDir, '10_uml_seq_react_vl.svg'),
      svgDoc({ width: W, height: H, title: '图 10  UML 时序图：场景 2「ReAct 有界规划与内存零落盘视觉分析」', subtitle: '对应 orchestrator.py + services.py：6 步有界循环、JSON Schema 双校验、截图内存用后即焚、三路输出', body })
    );
  }

  // ---------------------------------------------------------------------------
  // 11. 时序图 C：场景 3 多维疲劳检测、渐进介入与心流顺延 (11_uml_seq_fatigue_flow.svg)
  // ---------------------------------------------------------------------------
  {
    const W = 1420, H = 900;
    const P = [
      { x: 100, w: 145, label: 'Edge 监听器', sub: 'InputMonitor/传感器' },
      { x: 315, w: 146, label: 'Runtime', sub: '调度与事件总线' },
      { x: 545, w: 165, label: 'WellbeingEngine', sub: '5维打分 + 心流算法', fill: PALETTE.roseSoft, stroke: PALETTE.rose },
      { x: 785, w: 150, label: 'FocusEngine', sub: '番茄状态机', fill: PALETTE.blueSoft, stroke: PALETTE.blue },
      { x: 1015, w: 150, label: 'EdgeHub', sub: '灯/音箱/空调', fill: PALETTE.amberSoft, stroke: PALETTE.amber },
      { x: 1235, w: 150, label: 'WebHub & DB', sub: '推送与落库', fill: PALETTE.greenSoft, stroke: PALETTE.green },
    ];
    let body = seqParticipants(P, 95, 845);

    body += seqMsg(P[0].x, P[1].x, 175, '1. 每 60s 上报 pc.input_stats (无按键内容) + 室温');
    body += seqMsg(P[1].x, P[2].x, 212, '2. on_minute_stats(stat, focus_state, env_temp)', { color: PALETTE.rose });
    body += seqMsg(P[2].x, P[2].x, 244, '3. 查个人7天中位数基线 → 计算 5 维疲劳分 (0~100)', { self: true, color: PALETTE.rose });

    body += seqFrame(250, 305, 1080, 260, 'alt', '渐进式分级干预状态机（带 15 分钟同级冷却防抖）', PALETTE.rose);
    body += seqMsg(P[2].x, P[1].x, 344, '4a. [score ≥ 40 且未在心流] 返回 action_type="lamp_breathe"', { dashed: true, color: PALETTE.green });
    body += seqMsg(P[1].x, P[4].x, 376, 'lamp_effect(effect="breathe", duration_s=10) 无声物理提示', { color: PALETTE.green });
    body += `<line x1="250" y1="398" x2="1330" y2="398" stroke="${PALETTE.rose}" stroke-width="1" stroke-dasharray="4 3"/>`;
    body += seqMsg(P[2].x, P[1].x, 428, '4b. [score ≥ 55 或 L1 持续 10min] 返回 voice_care (qwen-turbo 生成≤40字)', { dashed: true, color: PALETTE.amber });
    body += seqMsg(P[1].x, P[4].x, 460, 'speaker_tts("房间有点闷，要调低一度吗？") + voice_expect_reply(30s)', { color: PALETTE.amber });
    body += seqMsg(P[0].x, P[1].x, 492, '用户在 30s 内回答 "好" → ac_set(temperature - 1)', { color: PALETTE.amber });
    body += `<line x1="250" y1="510" x2="1330" y2="510" stroke="${PALETTE.rose}" stroke-width="1" stroke-dasharray="4 3"/>`;
    body += seqMsg(P[2].x, P[1].x, 542, '4c. [score ≥ 75] 返回 force_break → 切 short_break + rest_overlay + 暖光', { color: PALETTE.rose });

    // 心流保护分支
    body += seqFrame(250, 585, 1080, 175, 'alt', '番茄钟到点：心流保护判定 (focus_state == focusing 且 remaining == 0)', PALETTE.purple);
    body += seqMsg(P[3].x, P[2].x, 626, '5. check_flow_extension(session_id)', { color: PALETTE.purple });
    body += seqMsg(P[2].x, P[3].x, 662, '6. [近10m活动率 ≥ 基线×1.1 且 ≤L1 且 次数<2] 返回 True', { dashed: true, color: PALETTE.purple });
    body += seqMsg(P[3].x, P[4].x, 698, '7. 顺延 10 分钟，触发一次轻呼吸灯 (不打断思路)', { color: PALETTE.green });
    body += seqMsg(P[3].x, P[5].x, 736, '8. 持久化 flow_extensions+1 & 推送 state.patch("心流保护中")', { color: PALETTE.blue });

    body += seqMsg(P[2].x, P[5].x, 800, '9. 记录 InputMinute / FatigueEvent 至 SQLite 供日报分析', { dashed: true });

    await fs.writeFile(
      path.join(outDir, '11_uml_seq_fatigue_flow.svg'),
      svgDoc({ width: W, height: H, title: '图 11  UML 时序图：场景 3「无摄像头疲劳打分、渐进介入与心流顺延算法」', subtitle: '对应 runtime.py / focus.py / wellbeing 接口：个人基线比对、L1→L2→L3 渐进介入及心流反向保护', body })
    );
  }

  // ---------------------------------------------------------------------------
  // 12. UML 协作图 A（通信图）：多智能体协同与双通道消息传递 (12_uml_collab_agent.svg)
  // ---------------------------------------------------------------------------
  {
    const W = 1400, H = 820;
    let body = '';
    const nUser = { x: 60, y: 360, w: 165, h: 52, name: ':User / 小爱', role: '外部消息发起者', fill: PALETTE.greenSoft, stroke: PALETTE.green };
    const nEdge = { x: 320, y: 150, w: 185, h: 52, name: ':EdgeWsClient', role: '现场语音桥 / 工具执行', fill: PALETTE.amberSoft, stroke: PALETTE.amber };
    const nRt = { x: 320, y: 360, w: 185, h: 56, name: ':Runtime', role: '用户隔离调度中枢', fill: PALETTE.greenSoft, stroke: PALETTE.green };
    const nVR = { x: 620, y: 150, w: 175, h: 52, name: ':VoiceRouter', role: '确认窗与快速正则', fill: PALETTE.blueSoft, stroke: PALETTE.blue };
    const nOrch = { x: 620, y: 360, w: 185, h: 56, name: ':Orchestrator', role: '主协调智能体', fill: PALETTE.blueSoft, stroke: PALETTE.blue };
    const nWork = { x: 620, y: 585, w: 185, h: 52, name: ':WorkspaceExecutor', role: '双分支并行执行器', fill: PALETTE.blueSoft, stroke: PALETTE.blue };
    const nLLM = { x: 980, y: 150, w: 185, h: 52, name: ':LLMClient', role: '千问文本 / VL / 搜索', fill: PALETTE.purpleSoft, stroke: PALETTE.purple };
    const nHub = { x: 980, y: 360, w: 185, h: 56, name: ':EdgeHub', role: 'Future RPC 路由器', fill: PALETTE.amberSoft, stroke: PALETTE.amber };
    const nWeb = { x: 980, y: 585, w: 185, h: 52, name: ':WebHub', role: '200ms 增量 & SSE', fill: PALETTE.greenSoft, stroke: PALETTE.green };
    const nDB = { x: 320, y: 585, w: 185, h: 52, name: ':Database', role: 'VoiceLog & Session', fill: PALETTE.purpleSoft, stroke: PALETTE.purple };

    [nUser, nEdge, nRt, nVR, nOrch, nWork, nLLM, nHub, nWeb, nDB].forEach(n => { body += collabNode(n); });

    // 实线对象链接
    const links = [
      [[225, 386], [320, 386]], // User - Runtime
      [[142, 360], [142, 176], [320, 176]], // User - EdgeWsClient
      [[412, 202], [412, 360]], // EdgeWsClient - Runtime
      [[505, 375], [620, 185]], // Runtime - VoiceRouter
      [[505, 388], [620, 388]], // Runtime - Orchestrator
      [[412, 416], [412, 585]], // Runtime - Database
      [[712, 202], [712, 360]], // VoiceRouter - Orchestrator
      [[712, 416], [712, 585]], // Orchestrator - WorkspaceExecutor
      [[805, 372], [980, 182]], // Orchestrator - LLMClient
      [[805, 388], [980, 388]], // Orchestrator - EdgeHub
      [[805, 611], [980, 611]], // Workspace - WebHub
      [[805, 595], [980, 405]], // Workspace - EdgeHub
      [[1072, 202], [1072, 360]], // EdgeHub - EdgeWsClient (via wss)
      [[505, 176], [980, 360]], // EdgeWsClient - EdgeHub
      [[505, 405], [980, 595]], // Runtime - WebHub
    ];
    for (const pts of links) {
      body += `<path d="${pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0]} ${p[1]}`).join(' ')}" fill="none" stroke="${PALETTE.line}" stroke-width="1.4"/>`;
    }

    // 带方向小箭头 + 层次编号消息（UML 通信图标准表达）
    const msgs = [
      { x: 235, y: 158, dx: 26, dy: 0, t: '1: 语音输入 / 网页提问', c: PALETTE.ink },
      { x: 422, y: 270, dx: 0, dy: 24, t: '1.1: voice.heard(text)', c: PALETTE.amber },
      { x: 525, y: 245, dx: 20, dy: -16, t: '1.2: route(text, conv_id)', c: PALETTE.blue },
      { x: 722, y: 275, dx: 0, dy: 24, t: '1.2.1: [未命中快速路径] run()', c: PALETTE.blue },
      { x: 890, y: 275, dx: 22, dy: -16, t: '1.2.1.1: complete(tools)', c: PALETTE.purple },
      { x: 640, y: 472, dx: 0, dy: 24, t: '1.2.2: start_work() / delegate()', c: PALETTE.blue },
      { x: 865, y: 375, dx: 26, dy: 0, t: '1.2.3: call(tool, args)', c: PALETTE.amber },
      { x: 745, y: 222, dx: -24, dy: -14, t: '1.2.4: tool.call → tool.result', c: PALETTE.amber },
      { x: 840, y: 542, dx: 24, dy: 14, t: '1.3: publish(assist.result / patch)', c: PALETTE.green },
      { x: 422, y: 495, dx: 0, dy: 24, t: '1.4: save(VoiceLog) [脱敏]', c: PALETTE.purple },
      { x: 242, y: 372, dx: -24, dy: 0, t: '2: speaker_tts(≤60字) + SSE', c: PALETTE.green },
    ];
    for (const m of msgs) {
      const len = Math.hypot(m.dx, m.dy);
      const ux = m.dx / len, uy = m.dy / len;
      const ax2 = m.x + m.dx, ay2 = m.y + m.dy;
      body += `<line x1="${m.x}" y1="${m.y}" x2="${ax2}" y2="${ay2}" stroke="${m.c}" stroke-width="2" marker-end="url(#arrow)"/>`;
      const tw = Math.max(80, m.t.length * 8.2 + 16);
      const tx = m.x + m.dx / 2 + (Math.abs(uy) > 0.5 ? 14 : 0);
      const ty = m.y + m.dy / 2 + (Math.abs(uy) > 0.5 ? 4 : -10);
      body += `<rect x="${tx - (Math.abs(uy) > 0.5 ? 4 : tw / 2)}" y="${ty - 12}" width="${tw}" height="17" rx="4" fill="#ffffff" fill-opacity="0.94" stroke="${m.c}" stroke-width="0.6"/>`;
      body += `<text x="${tx + (Math.abs(uy) > 0.5 ? tw / 2 - 4 : 0)}" y="${ty}" text-anchor="middle" font-size="11" font-weight="700" fill="${m.c}">${esc(m.t)}</text>`;
    }

    body += box({ x: 60, y: 690, w: 1280, h: 92, align: 'left', fill: '#fafbf9', stroke: PALETTE.lineLight, title: 'UML 协作图（通信图）阅读说明', lines: [
      '• 矩形内带下划线文本为参与交互的运行时对象实例（如 :Runtime、:Orchestrator）；实线表示对象间的结构化关联链接。',
      '• 带箭头的层次编号（1 → 1.1 → 1.2 → 1.2.1 → 1.2.3 → 1.4 → 2）严格标示一次语音/对话指令在多智能体对象拓扑中的消息传递顺序与控制流。'
    ], titleSize: 12.5, textSize: 11.5 });

    await fs.writeFile(
      path.join(outDir, '12_uml_collab_agent.svg'),
      svgDoc({ width: W, height: H, title: '图 12  UML 协作图 A：多智能体调度与跨端消息交互', subtitle: '展示对象间静态连接拓扑与带层次编号的动态消息传递（符合 UML 2.5 Communication Diagram 规范）', body })
    );
  }

  // ---------------------------------------------------------------------------
  // 13. UML 协作图 B（通信图）：离座感知与级联恢复对象协作 (13_uml_collab_presence.svg)
  // ---------------------------------------------------------------------------
  {
    const W = 1360, H = 760;
    let body = '';
    const nodes = [
      { x: 60, y: 200, w: 195, h: 54, name: ':InputActivityMonitor', role: '键鼠计数 & 锁屏感知', fill: PALETTE.amberSoft, stroke: PALETTE.amber },
      { x: 60, y: 450, w: 195, h: 54, name: ':Motion / Climate', role: '人体移动 & 温湿度', fill: PALETTE.amberSoft, stroke: PALETTE.amber },
      { x: 370, y: 325, w: 185, h: 54, name: ':Runtime', role: '调度循环 (1s tick)', fill: PALETTE.greenSoft, stroke: PALETTE.green },
      { x: 680, y: 150, w: 195, h: 54, name: ':PresenceEngine', role: '在座融合与离座阶梯', fill: PALETTE.blueSoft, stroke: PALETTE.blue },
      { x: 680, y: 330, w: 195, h: 54, name: ':FocusEngine', role: '计时暂停 / 恢复 / 顺延', fill: PALETTE.blueSoft, stroke: PALETTE.blue },
      { x: 680, y: 510, w: 195, h: 54, name: ':IWellbeingEngine', role: '疲劳评分 & 重置状态', fill: PALETTE.roseSoft, stroke: PALETTE.rose },
      { x: 1030, y: 220, w: 205, h: 54, name: ':StateStore & WebHub', role: '快照与增量广播', fill: PALETTE.purpleSoft, stroke: PALETTE.purple },
      { x: 1030, y: 440, w: 205, h: 54, name: ':EdgeHub', role: '伴眠/关灯/关空调', fill: PALETTE.amberSoft, stroke: PALETTE.amber },
    ];
    nodes.forEach(n => { body += collabNode(n); });

    const links = [
      [[255, 227], [370, 340]],
      [[255, 477], [370, 365]],
      [[555, 340], [680, 177]],
      [[555, 355], [680, 355]],
      [[555, 370], [680, 537]],
      [[875, 177], [1030, 240]],
      [[875, 195], [1030, 455]],
      [[875, 355], [1030, 255]],
      [[777, 204], [777, 330]],
      [[777, 384], [777, 510]],
    ];
    for (const pts of links) {
      body += `<path d="${pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0]} ${p[1]}`).join(' ')}" fill="none" stroke="${PALETTE.line}" stroke-width="1.4"/>`;
    }

    const msgs = [
      { x: 270, y: 255, dx: 24, dy: 24, t: '1a: pc.session(locked) / pc.input_stats', c: PALETTE.amber },
      { x: 275, y: 440, dx: 24, dy: -22, t: '1b: device.state(motion/climate)', c: PALETTE.amber },
      { x: 560, y: 248, dx: 22, dy: -20, t: '2: presence.tick() [每秒调度]', c: PALETTE.blue },
      { x: 788, y: 260, dx: 0, dy: 24, t: '2.1: [离座] pause() / [回座] resume()', c: PALETTE.blue },
      { x: 788, y: 432, dx: 0, dy: 24, t: '2.2: on_user_left(locked) / on_minute_stats()', c: PALETTE.rose },
      { x: 965, y: 192, dx: 24, dy: 10, t: '2.3: store.update(presence/focus)', c: PALETTE.purple },
      { x: 970, y: 382, dx: 24, dy: 24, t: '2.4: call(sleep_lamp/plug_off/ac_off)', c: PALETTE.amber },
      { x: 965, y: 300, dx: 24, dy: -12, t: '3: state.patch (200ms 节流推送)', c: PALETTE.green },
    ];
    for (const m of msgs) {
      body += `<line x1="${m.x}" y1="${m.y}" x2="${m.x + m.dx}" y2="${m.y + m.dy}" stroke="${m.c}" stroke-width="2" marker-end="url(#arrow)"/>`;
      const tw = Math.max(90, m.t.length * 8 + 16);
      const tx = m.x + m.dx / 2;
      const ty = m.y + m.dy / 2 - 12;
      body += `<rect x="${tx - tw / 2}" y="${ty - 12}" width="${tw}" height="17" rx="4" fill="#ffffff" fill-opacity="0.95" stroke="${m.c}" stroke-width="0.6"/>`;
      body += `<text x="${tx}" y="${ty}" text-anchor="middle" font-size="11" font-weight="700" fill="${m.c}">${esc(m.t)}</text>`;
    }

    body += box({ x: 60, y: 620, w: 1200, h: 86, align: 'left', fill: '#fafbf9', stroke: PALETTE.lineLight, title: '关键协作约束说明', lines: [
      '• PresenceEngine 是唯一决策离座与回座阶梯的控制对象：检测到锁屏立即发 2.1 pause() 与 2.4 sleep_lamp；失败的设备动作写入 completed 集合外的重试队列。',
      '• FocusEngine 与 IWellbeingEngine 通过抽象接口解耦，确保健康模块未接入或异常时仍可保持正常的番茄计时与节能控制。'
    ], titleSize: 12.5, textSize: 11.5 });

    await fs.writeFile(
      path.join(outDir, '13_uml_collab_presence.svg'),
      svgDoc({ width: W, height: H, title: '图 13  UML 协作图 B：在座感知、健康判定与级联节能对象协作', subtitle: '展示后端引擎层与通信枢纽层在状态感知、离座暂停及硬件节能中的消息协同关系', body })
    );
  }

  // ---------------------------------------------------------------------------
  // 14. 核心状态机全景图 (14_uml_state_machines.svg)
  // ---------------------------------------------------------------------------
  {
    const W = 1440, H = 900;
    let body = '';
    // 上左：专注会话状态机
    body += groupBox({ x: 30, y: 96, w: 680, h: 375, label: '状态机 1：专注会话状态机 (FocusEngine)', fill: '#f7faf8', stroke: PALETTE.greenBorder });
    body += `<circle cx="95" cy="180" r="10" fill="${PALETTE.ink}"/>`;
    body += box({ x: 145, y: 154, w: 115, h: 52, rx: 14, title: 'idle', lines: ['空闲待命'], fill: '#ffffff', stroke: PALETTE.line });
    body += box({ x: 380, y: 154, w: 145, h: 52, rx: 14, title: 'focusing', lines: ['专注计时中'], fill: PALETTE.greenSoft, stroke: PALETTE.green });
    body += box({ x: 380, y: 340, w: 145, h: 52, rx: 14, title: 'short_break', lines: ['短休 (5min)'], fill: PALETTE.blueSoft, stroke: PALETTE.blue });
    body += box({ x: 145, y: 340, w: 135, h: 52, rx: 14, title: 'paused', lines: ['离座暂停'], fill: PALETTE.amberSoft, stroke: PALETTE.amber });

    body += arrowLine({ points: [[105, 180], [145, 180]] });
    body += arrowLine({ points: [[260, 170], [380, 170]], label: 'start_work', labelY: 162, color: PALETTE.green });
    body += arrowLine({ points: [[380, 192], [260, 192]], label: 'stop_work', labelY: 208, color: PALETTE.rose });
    body += arrowLine({ points: [[420, 206], [420, 340]], label: '到点/L3强制休', labelX: 375, labelY: 274, color: PALETTE.blue });
    body += arrowLine({ points: [[485, 340], [485, 206]], label: '休息结束', labelX: 525, labelY: 274, color: PALETTE.green });
    body += arrowLine({ points: [[380, 198], [235, 340]], label: '锁屏/离座≥3m', labelX: 265, labelY: 262, color: PALETTE.amber });
    body += arrowLine({ points: [[265, 340], [405, 206]], label: '回座恢复', labelX: 350, labelY: 300, color: PALETTE.green });
    body += arrowLine({ points: [[202, 340], [202, 206]], label: 'stop_work / 重启保守暂停', labelX: 118, labelY: 275, color: PALETTE.rose });
    body += `<path d="M 525 166 L 595 166 L 595 194 L 525 194" fill="none" stroke="${PALETTE.purple}" stroke-width="1.6" marker-end="url(#arrow)"/>`;
    body += `<text x="602" y="176" font-size="11" font-weight="700" fill="${PALETTE.purple}">到点且处心流</text>`;
    body += `<text x="602" y="192" font-size="11" fill="${PALETTE.purple}">顺延10m (≤2次)</text>`;

    // 上右：疲劳等级状态机
    body += groupBox({ x: 730, y: 96, w: 680, h: 375, label: '状态机 2：多维疲劳等级状态机 (WellbeingEngine)', fill: '#faf7f7', stroke: PALETTE.roseBorder });
    body += `<circle cx="780" cy="180" r="10" fill="${PALETTE.ink}"/>`;
    body += box({ x: 820, y: 154, w: 115, h: 52, rx: 14, title: 'L0 正常', lines: ['score < 40'], fill: PALETTE.greenSoft, stroke: PALETTE.green });
    body += box({ x: 1055, y: 154, w: 125, h: 52, rx: 14, title: 'L1 轻度提示', lines: ['呼吸灯 10s'], fill: PALETTE.amberSoft, stroke: PALETTE.amber });
    body += box({ x: 1055, y: 340, w: 125, h: 52, rx: 14, title: 'L2 语音关心', lines: ['话术+调温问'], fill: PALETTE.amberSoft, stroke: PALETTE.amber });
    body += box({ x: 820, y: 340, w: 125, h: 52, rx: 14, title: 'L3 强建议休', lines: ['切短休+遮罩'], fill: PALETTE.roseSoft, stroke: PALETTE.rose });

    body += arrowLine({ points: [[790, 180], [820, 180]] });
    body += arrowLine({ points: [[935, 168], [1055, 168]], label: '≥40 持60s(非心流)', labelY: 158, color: PALETTE.amber });
    body += arrowLine({ points: [[1055, 192], [935, 192]], label: '<30 持3m / 离座≥3m', labelY: 210, color: PALETTE.green });
    body += arrowLine({ points: [[1095, 206], [1095, 340]], label: '≥55 或 L1 持10m', labelX: 1045, labelY: 294, color: PALETTE.amber });
    body += arrowLine({ points: [[1145, 340], [1145, 206]], label: '<45 持3m', labelX: 1190, labelY: 274, color: PALETTE.green });
    body += arrowLine({ points: [[1055, 366], [945, 366]], label: '≥75 持续60s', labelY: 356, color: PALETTE.rose });
    body += arrowLine({ points: [[882, 340], [882, 206]], label: '休息结束 / 离座清零', labelX: 810, labelY: 274, color: PALETTE.green });
    body += arrowLine({ points: [[1055, 346], [925, 206]], label: '离座≥3m 清零', labelX: 970, labelY: 248, color: PALETTE.green });

    // 下部：在座与离座阶梯状态机
    body += groupBox({ x: 30, y: 498, w: 1380, h: 372, label: '状态机 3：在座感知与离座节能阶梯状态机 (PresenceEngine)', fill: '#f6f8fb', stroke: PALETTE.blueBorder });
    body += `<circle cx="95" cy="645" r="10" fill="${PALETTE.ink}"/>`;
    body += box({ x: 145, y: 608, w: 205, h: 74, rx: 14, title: 'Present (在座)', lines: ['移动<5m OR 键鼠<120s', '且未锁屏 · 正常专注'], fill: PALETTE.greenSoft, stroke: PALETTE.green });
    body += box({ x: 470, y: 608, w: 220, h: 74, rx: 14, title: 'Absent_Sleep (伴眠)', lines: ['锁屏立即 / 静默 ≥3m', '暂停专注 · 灯 10% 2500K'], fill: PALETTE.amberSoft, stroke: PALETTE.amber });
    body += box({ x: 815, y: 608, w: 220, h: 74, rx: 14, title: 'Absent_PowerOff', lines: ['离座 ≥15 分钟', '关闭台灯 + 关闭桌面插座'], fill: PALETTE.amberSoft, stroke: PALETTE.amber });
    body += box({ x: 1155, y: 608, w: 220, h: 74, rx: 14, title: 'Absent_DeepAway', lines: ['离座 ≥30 分钟', '红外关闭空调 (防忘关浪费)'], fill: PALETTE.roseSoft, stroke: PALETTE.rose });

    body += arrowLine({ points: [[105, 645], [145, 645]] });
    body += arrowLine({ points: [[350, 645], [470, 645]], label: '锁屏 / 无活动≥3m', labelY: 632, color: PALETTE.amber });
    body += arrowLine({ points: [[690, 645], [815, 645]], label: '离座 ≥15m', labelY: 632, color: PALETTE.amber });
    body += arrowLine({ points: [[1035, 645], [1155, 645]], label: '离座 ≥30m', labelY: 632, color: PALETTE.rose });

    // 回座恢复弧线
    body += `<path d="M 580 682 L 580 760 L 247 760 L 247 682" fill="none" stroke="${PALETTE.green}" stroke-width="1.8" marker-end="url(#arrowGreen)"/>`;
    body += `<path d="M 925 682 L 925 795 L 220 795 L 220 682" fill="none" stroke="${PALETTE.green}" stroke-width="1.8" marker-end="url(#arrowGreen)"/>`;
    body += `<path d="M 1265 682 L 1265 830 L 195 830 L 195 682" fill="none" stroke="${PALETTE.green}" stroke-width="1.8" marker-end="url(#arrowGreen)"/>`;
    body += `<rect x="510" y="748" width="420" height="24" rx="5" fill="#ffffff" stroke="${PALETTE.greenBorder}" stroke-width="1"/>`;
    body += `<text x="720" y="764" text-anchor="middle" font-size="11.5" font-weight="700" fill="${PALETTE.green}">回座 (解锁 / 移动 / 键鼠活动) → 恢复灯光插座、恢复专注并播报剩余时间</text>`;

    await fs.writeFile(
      path.join(outDir, '14_uml_state_machines.svg'),
      svgDoc({ width: W, height: H, title: '图 14  核心业务状态机全景图', subtitle: '汇总专注会话状态机、疲劳滞回防抖状态机及离座阶梯节能状态机（均采用滞回阈值防临界抖动）', body })
    );
  }

  // ---------------------------------------------------------------------------
  // 15. 数据库概念 E-R 图 (15_db_er.svg)
  // ---------------------------------------------------------------------------
  {
    const W = 1500, H = 980;
    let body = '';
    body += groupBox({ x: 30, y: 98, w: 1440, h: 485, label: 'v1 核心运行域（7 实体 · 已在 backend/app/db.py 落地实现）', fill: '#f6faf7', stroke: PALETTE.greenBorder });
    body += groupBox({ x: 30, y: 608, w: 1440, h: 342, label: 'v2 健康分析与复盘扩展域（5 实体 · 对应 ARCHITECTURE §6 与 wellbeing 模块规划）', fill: '#f5f8fb', stroke: PALETTE.blueBorder });

    // v1 7 实体
    const tSchema = erEntity({
      x: 55, y: 130, w: 235, name: 'schemaversion', subtitle: '数据库迁移版本表',
      fields: [['PK', 'version', 'INTEGER']], headerFill: PALETTE.purple, stroke: PALETTE.purpleBorder
    });
    const tUser = erEntity({
      x: 340, y: 130, w: 270, name: 'user', subtitle: '系统用户表',
      fields: [['PK', 'id', 'INTEGER'], ['UK', 'username', 'VARCHAR (IDX)'], ['', 'password_hash', 'VARCHAR (PBKDF2)'], ['', 'is_demo', 'BOOLEAN']]
    });
    const tSet = erEntity({
      x: 685, y: 130, w: 265, name: 'usersettings', subtitle: '用户规则偏好表',
      fields: [['PK/FK', 'user_id', 'INTEGER → user.id'], ['', 'values', 'JSON (Settings)']]
    });
    const tCheck = erEntity({
      x: 1020, y: 130, w: 280, name: 'focuscheckpoint', subtitle: '计时断点恢复表',
      fields: [['PK', 'user_id', 'INTEGER'], ['', 'state', 'JSON (FocusState)']]
    });
    const tWs = erEntity({
      x: 45, y: 315, w: 295, name: 'workspaceprofile', subtitle: '工作台预设配置表',
      fields: [
        ['PK', 'id', 'INTEGER'], ['FK', 'user_id', 'INTEGER → user.id'], ['', 'name / aliases', 'VARCHAR / JSON'],
        ['', 'focus_minutes', 'INTEGER (45)'], ['', 'lamp / ac', 'JSON'], ['', 'items / layout', 'JSON / VARCHAR'], ['', 'custom_layout', 'JSON?']
      ]
    });
    const tSess = erEntity({
      x: 425, y: 300, w: 375, name: 'focussession', subtitle: '专注会话历史表',
      fields: [
        ['PK', 'id', 'INT'], ['FK', 'user_id', 'INT → user.id'], ['FK', 'workspace_id', 'INT?'],
        ['', 'workspace_name / goal', 'STR'], ['', 'started_at / ended_at', 'STR (UTC)'],
        ['', 'focus_seconds', 'INT'], ['', 'pomodoros_done / pause_count', 'INT'], ['', 'flow_extensions / end_reason', 'INT / STR']
      ]
    });
    const tVoice = erEntity({
      x: 845, y: 305, w: 355, name: 'voicelog', subtitle: '语音与智能体交互审计表',
      fields: [
        ['PK', 'id', 'INT'], ['IDX', 'user_id', 'INT'], ['', 'at', 'STR (UTC)'],
        ['', 'text / reply', 'STR'], ['', 'route', 'fast|orchestrator|...'],
        ['', 'trace', 'JSON (脱敏轨迹)'], ['', 'latency_ms / ok', 'INT / BOOL']
      ]
    });

    // v2 5 实体
    const tInput = erEntity({
      x: 45, y: 642, w: 315, name: 'inputminute', subtitle: '每分钟键鼠节奏表 (禁存字符)', headerFill: PALETTE.blue, stroke: PALETTE.blueBorder,
      fields: [['PK', 'id', 'INT'], ['FK', 'user_id', 'INT → user.id'], ['', 'minute', 'STR (UTC)'], ['', 'keys / clicks / scrolls', 'INT'], ['', 'active_seconds / app_switches', 'INT'], ['', 'top_category / activity_rate', 'STR / FLOAT']]
    });
    const tFatigue = erEntity({
      x: 382, y: 642, w: 315, name: 'fatigueevent', subtitle: '疲劳分级介入事件表', headerFill: PALETTE.rose, stroke: PALETTE.roseBorder,
      fields: [['PK', 'id', 'INT'], ['FK', 'user_id', 'INT → user.id'], ['FK', 'session_id', 'INT? → session'], ['', 'at / level / score', 'STR / INT / FLOAT'], ['', 'reasons / action_taken', 'JSON / STR']]
    });
    const tPres = erEntity({
      x: 718, y: 642, w: 235, name: 'presenceevent', subtitle: '在座/离座变更记录表', headerFill: PALETTE.amber, stroke: PALETTE.amberBorder,
      fields: [['PK', 'id', 'INT'], ['FK', 'user_id', 'INT → user.id'], ['', 'at', 'STR (UTC)'], ['', 'present', 'BOOL'], ['', 'trigger', 'motion|lock|idle']]
    });
    const tEnv = erEntity({
      x: 974, y: 642, w: 230, name: 'envreading', subtitle: '工位温湿度时序表', headerFill: PALETTE.amber, stroke: PALETTE.amberBorder,
      fields: [['PK', 'id', 'INT'], ['FK', 'user_id', 'INT → user.id'], ['', 'at', 'STR (UTC)'], ['', 'temperature', 'FLOAT (℃)'], ['', 'humidity', 'FLOAT (%)']]
    });
    const tReport = erEntity({
      x: 1225, y: 642, w: 235, name: 'dailyreport', subtitle: 'AI 每日复盘报告表', headerFill: PALETTE.blue, stroke: PALETTE.blueBorder,
      fields: [['PK', 'id', 'INT'], ['FK', 'user_id', 'INT → user.id'], ['UK', 'day', 'DATE (YYYY-MM-DD)'], ['', 'stats', 'JSON'], ['', 'ai_comment', 'TEXT (≤300字)']]
    });

    body += tSchema.svg + tUser.svg + tSet.svg + tCheck.svg + tWs.svg + tSess.svg + tVoice.svg;
    body += tInput.svg + tFatigue.svg + tPres.svg + tEnv.svg + tReport.svg;

    // 联系连线与基数标注
    body += arrowLine({ points: [[610, 175], [685, 175]], label: '1 : 1', labelY: 166, markerEnd: '' });
    body += arrowLine({ points: [[475, 130], [475, 114], [1160, 114], [1160, 130]], label: '1 : 1 断点', labelX: 820, labelY: 110, color: PALETTE.amber, markerEnd: '' });
    body += arrowLine({ points: [[420, 258], [420, 278], [200, 278], [200, 315]], label: '1 : N 拥有', labelX: 295, labelY: 270, color: PALETTE.green });
    body += arrowLine({ points: [[475, 258], [475, 300]], label: '1 : N', labelX: 500, labelY: 280, color: PALETTE.green });
    body += arrowLine({ points: [[545, 258], [545, 278], [980, 278], [980, 305]], label: '1 : N 审计', labelX: 775, labelY: 270, color: PALETTE.amber });
    body += arrowLine({ points: [[340, 415], [425, 415]], label: '0..1 : N', labelX: 382, labelY: 403, color: PALETTE.blue });
    body += arrowLine({ points: [[540, 508], [540, 642]], label: '1 : N 触发', labelX: 575, labelY: 572, color: PALETTE.rose });
    body += arrowLine({ points: [[610, 232], [822, 232], [822, 595], [190, 595], [190, 642]], dashed: true, label: 'User 1 : N (全表租户隔离)', labelX: 1120, labelY: 590, color: PALETTE.blue });
    body += arrowLine({ points: [[822, 595], [1342, 595], [1342, 642]], dashed: true, markerEnd: 'url(#arrowBlue)', color: PALETTE.blue });

    await fs.writeFile(
      path.join(outDir, '15_db_er.svg'),
      svgDoc({ width: W, height: H, title: '图 15  DeskMate 数据库完整概念 E-R 图（12 实体）', subtitle: '严格区分 v1 已落库核心域（7 张实体表）与 v2 健康分析扩展域（5 张实体表），标明 PK/FK/UK 与联系基数', body })
    );
  }

  // ---------------------------------------------------------------------------
  // 16. 对象关系映射 ORM 三层架构图 (16_db_orm_mapping.svg)
  // ---------------------------------------------------------------------------
  {
    const W = 1440, H = 820;
    let body = '';
    const col1 = { x: 40, w: 410, t: '第 1 层：API 契约校验 & Python ORM 实体类' };
    const col2 = { x: 515, w: 410, t: '第 2 层：ORM 映射桥 & 序列化规则' };
    const col3 = { x: 990, w: 410, t: '第 3 层：SQLite / PostgreSQL 物理表与内存态' };

    [col1, col2, col3].forEach((c, i) => {
      const fills = [PALETTE.greenSoft, PALETTE.blueSoft, PALETTE.amberSoft];
      const strokes = [PALETTE.greenBorder, PALETTE.blueBorder, PALETTE.amberBorder];
      body += groupBox({ x: c.x, y: 102, w: c.w, h: 685, label: c.t, fill: fills[i], stroke: strokes[i], dashed: false });
    });

    const rows = [
      {
        y: 145, h: 98,
        c1: ['User / UserSettings', 'app/db.py (SQLModel, table=True)', 'id, username, password_hash, values'],
        c2: ['PBKDF2 26万轮加盐 · 写前 StrictModel', 'values: dict ↔ Column(JSON)', '对外响应排除 password_hash'],
        c3: ['user / usersettings 表', 'UK(username) · PK/FK(user_id)', '启动幂等预置 admin & demo 隔离']
      },
      {
        y: 262, h: 108,
        c1: ['WorkspaceProfile', 'app/db.py + schemas/contracts.py', 'aliases, lamp, ac, items, custom_layout'],
        c2: ['list[str] / dict ↔ Column(JSON)', 'WorkspaceIn 校验 URL 与字段范围', '响应 exclude={"user_id"} 租户隔离'],
        c3: ['workspaceprofile 表', 'INDEX(user_id) · 预置默认工作台', '消除多对多子表 Join 开销']
      },
      {
        y: 388, h: 108,
        c1: ['FocusSession & FocusCheckpoint', 'app/db.py + engine/focus.py', 'started_at(UTC), focus_seconds, state'],
        c2: ['整数微秒累计防误差 · 时区转换', 'FocusCheckpoint.state ↔ JSON', '重启恢复自动置为 paused 保守态'],
        c3: ['focussession / focuscheckpoint 表', 'INDEX(user_id) · PK(user_id)', '跨本地午夜自动清零今日累计']
      },
      {
        y: 514, h: 108,
        c1: ['VoiceLog & Wellbeing v2 实体', 'VoiceLog / InputMinute / DailyReport', 'trace, reasons, stats, ai_comment'],
        c2: ['Runtime.trace() 自动脱敏剪贴板/图片', 'stats/trace ↔ Column(JSON)', 'SchemaVersion 版本显式迁移防降级'],
        c3: ['voicelog + 5 张 v2 扩展表', 'INDEX(user_id) · UK(day)', '每小时清理 >30 天 VoiceLog']
      },
      {
        y: 640, h: 122,
        c1: ['非持久化运行时状态对象', 'StateStore (devices/presence/focus/fatigue)', '截图 image_b64 · 键盘击键实时计数'],
        c2: ['严格禁止落库（隐私与安全红线）', '仅驻留进程内存 · 200ms 增量推 Web', '分析完毕 finally: image.clear()'],
        c3: ['进程内存 + 显式禁存清单', '✗ 禁用摄像头画面  ✗ 禁存按键字符', '✗ 禁存截图文件  ✗ 禁存完整窗口标题']
      }
    ];

    for (const r of rows) {
      const isMem = r.y >= 640;
      body += box({ x: 60, y: r.y, w: 370, h: r.h, title: r.c1[0], lines: r.c1.slice(1), fill: '#ffffff', stroke: isMem ? PALETTE.rose : PALETTE.greenBorder, titleSize: 12.5, textSize: 11 });
      body += box({ x: 535, y: r.y, w: 370, h: r.h, title: r.c2[0], lines: r.c2.slice(1), fill: '#ffffff', stroke: isMem ? PALETTE.rose : PALETTE.blueBorder, titleSize: 12, textSize: 11 });
      body += box({ x: 1010, y: r.y, w: 370, h: r.h, title: r.c3[0], lines: r.c3.slice(1), fill: isMem ? PALETTE.roseSoft : '#ffffff', stroke: isMem ? PALETTE.rose : PALETTE.amberBorder, titleSize: 12.5, textSize: 11 });
      body += arrowLine({ points: [[430, r.y + r.h / 2], [535, r.y + r.h / 2]], color: isMem ? PALETTE.rose : PALETTE.green });
      body += arrowLine({ points: [[905, r.y + r.h / 2], [1010, r.y + r.h / 2]], color: isMem ? PALETTE.rose : PALETTE.blue });
    }

    await fs.writeFile(
      path.join(outDir, '16_db_orm_mapping.svg'),
      svgDoc({ width: W, height: H, title: '图 16  对象关系映射（ORM）与隐私数据分级存储架构图', subtitle: '展示 Python SQLModel 实体类 ↔ SQLAlchemy JSON/外键映射 ↔ SQLite 物理表及内存零落盘红线', body })
    );
  }
}
