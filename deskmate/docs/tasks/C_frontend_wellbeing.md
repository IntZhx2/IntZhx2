# 任务卡 C —— 前端交互、健康状态算法（Wellbeing）与产品文档（负责人：成员 C）

> **工作目录**：`frontend/` 及 `backend/app/wellbeing/`  
> **技术栈**：Vue 3 + Vite + TypeScript + Pinia + Element Plus + ECharts；Python 3.11（状态算法与报告统计）  
> **重点说明**：本项目**彻底放弃摄像头视觉入侵**，专注健康算法依托于工位物理传感器、时间序列、环境指标及 Windows 键鼠敲击节奏。算法逻辑作为独立子模块随云端运行，提供标准接口供平台调度。  
> **AI 开发规范**：开工前阅读 `AGENTS.md`、`docs/CONTRACTS.md`（§4、§5、§8）与 `docs/PRD.md`（场景 3 核心及 F-03、F-04、F-09~F-12）。  
> **状态标记**：⬜ 未开始 / 🟡 进行中 / ✅ 完成

---

## 1. 第一次作业阶段（10/26 – 11/08）—— 产品、文档与视觉主责

### C-00 真实用户需求调研与量化分析 ⬜
- 组织线上问卷调研（问卷星），在班级群、技术社区收集 ≥ 50 份有效答卷；重点挖掘：
  - 每天面对电脑写作业/打代码的时长及中途注意力溃散痛点；
  - 遇到卡壳/报错时频繁切屏查资料的繁琐度；
  - 传统固定番茄钟被打断心流的烦恼，以及进入状态前的拖延准备时间；
- 产出调研结论图表（饼图/柱状图），撰写 1 页核心洞察，直接整合进选题报告与答辩 PPT 中。

### C-01 答辩演示文稿（PPT）主笔与排版美化 ⬜
- 设计围绕“桌面贾维斯”、“专注与健康守护”的科技暖调设计风格；
- 梳理现场演讲逻辑（严格控制在 4 分钟演讲 + 3 分钟答辩）：
  1. **开场与痛点**：由真实调研数据切入，对比传统自动化与桌面智能体本质差异；
  2. **三大杀手级场景**：场景 1（一句话准备工位）、场景 2（隔空声控电脑）、场景 3（多维疲劳渐进介入与心流保护）；
  3. **硬核技术支撑**：插入成员 A 录制的真机实操视频（30~60s）；展示多智能体协作与无摄像头隐私保护设计；
  4. **团队分工与愿景**：展示三人配合机制及未来展望。

### C-02 UI 原型设计、团队标志与思维导图 ⬜
- 绘制 DeskMate 品牌 Logo 与项目标志（满足需求文档硬性规范）；
- 使用 Figma/墨刀制作 Web 控制台高保真原型；
- 使用 XMind 整理功能架构思维导图（感知、规划、执行、分析、关怀五个主干）。

### C-03 团队博客发布 ⬜
- 按照作业博客格式标准要求排版，在截止时间（2026-11-08 23:59）前由队长提交发布。

---

## 2. 工程实现阶段任务（Sprint 1 ~ Sprint 3）

### C-10 前端工程脚手架搭建与状态同步中心 ✅（P0，Sprint 1）
- 初始化 Vue 3 + Vite + TypeScript 项目，引入 Element Plus 与 ECharts；
- 编写 `frontend/src/types/contracts.ts`，严格按照 `docs/CONTRACTS.md` 定义 TypeScript 类型接口；
- 建立 WebSocket 客户端：支持断网指数退避自动重连，连接后接收 `state.snapshot`，节流合并 `state.patch`。

**实际实现说明（2026-11-06，C-10）**
- `frontend/` 已建立 Vue 3/Vite/TypeScript strict/Pinia/Element Plus/ECharts 工程；类型集中于 `src/types/contracts.ts`，遵守 v2 snake_case。
- `lib/realtime.ts` 实现快照、100ms 客户端增量合并、20s 心跳、60s 超时和指数退避，重连不重放设备指令；`stores/app.ts` 管理登录和跨账号状态清理。
- 交付 `pnpm-lock.yaml`、构建产物生成流程及 Vitest 测试；实际验证与五分钟步骤见 `frontend/docs/VALIDATION.md`。

### C-11 Wellbeing 疲劳判定与心流保护引擎（场景 3 核心算法） ✅（P0，Sprint 1~2）
- **实现文件**：`backend/app/wellbeing/engine.py`、`baseline.py`、`fatigue.py`、`flow.py`、`copywriter.py`、`models.py`（严格实现 CONTRACTS §8 `IWellbeingEngine` 接口）
- **实际实现说明（2026-11-28）**：
  - 完成 7 天活跃分钟中位数个人基线（含当前会话与冷启动兜底）、5 维疲劳加权评分（阅读场景权重减半）、带滞回防抖与 15 分钟同级冷却的 `L0~L3` 状态机及心流 10 分钟顺延保护；
  - 新增数据库 v2 显式迁移落地 5 张健康分析表，并在 `create_app()` 默认挂载，通过 `pytest` 全量场景单测验证。

### C-12 现代极简 Web 实时监控面板 ✅（P0，Sprint 1~2）
- **实现文件**：`frontend/src/views/Dashboard.vue`、`frontend/src/views/Settings.vue`
- **实际实现说明（2026-11-28）**：
  - 已对接真实 Wellbeing 状态推送（显示 L0~L3 疲劳等级、综合得分、心流保护标签及个人基线状态），并在 `Settings.vue` 同步移除离座超时自动断电配置项。

### C-13 网页端人机对话与智能体协同可视化视图 ✅（P0，Sprint 2）
- **实现文件**：`frontend/src/views/Chat.vue`
  - 对接 `/api/chat` SSE 流式接口，支持 Markdown 渲染与代码高亮展示；
  - **协同轨迹折叠卡片**：清晰展示“协调者 Agent”如何分解任务并调用“电脑 Agent”或“环境 Agent”的执行轨迹；
  - **右侧抽屉式结果展示区**：展示声控助手返回的代码片段、网页搜索汇总与报错分析图文；
  - 浏览器原生 Web Speech API 语音录入支持，作为无物理音箱环境下的交互补充。

**实际实现说明（2026-11-06，C-13）**
- `frontend/src/views/Chat.vue`、`stores/chat.ts`、`lib/sse.ts` 实现 POST SSE、跨块中文、工具轨迹、停止等待、对话导出及错误恢复。
- `components/Markdown.vue` 用 marked + DOMPurify + highlight.js 安全渲染；`assist.result` 在结果抽屉显示；浏览器支持时提供语音输入，识别后仍由用户确认发送。
- 真实后端快速口令已在浏览器确认，受控流验证工具轨迹、业务失败和缺少 done 的中断；真实模型质量与麦克风权限链路仍需有凭据/设备时联验。

### C-14 线上演示控制台与虚拟调试沙盒 ✅（P0，Sprint 2）
- **实现文件**：`frontend/src/views/Demo.vue`
- **实际实现说明（2026-11-28）**：
  - `Demo.vue` 已连接具备真实 Wellbeing 引擎的后端环境，提交活动率与温度后即时触发疲劳评分更新与日报统计落库。

### C-15 每日工作/学习 AI 复盘报告页 ✅（P0，Sprint 2~3）
- **实现文件**：`frontend/src/views/Reports.vue`、`backend/app/wellbeing/report.py`、`backend/app/wellbeing/router.py`
- **实际实现说明（2026-11-28）**：
  - 完成 `GET /api/reports/daily`、`POST /api/reports/daily/generate`、`GET /api/reports/weekly` 与 `GET /api/timeline` 路由实现，支持按北京时间归集统计、AI 点评（含确定性模板兜底）与前后端完整联动。

## 三 五分钟手动复现（前端）

前提：Node.js 与依赖已准备好，真实联调时后端已按其 README 启动。
1. `cd frontend && pnpm dev`，打开终端显示的本地地址；点击「体验界面预览」，依次检查六个页面与示例标记。
2. 工作台编辑名称和启动项后保存；回首页调整灯光、空调，确认本地示例响应；退出会丢弃示例修改。
3. 使用管理员提供的 demo 密码登录。首页开始 1 分钟专注，进入沙盒锁屏/解锁，回首页确认暂停/恢复。
4. 对话发送「空调调到25度」，回首页确认 25℃；复盘页确认会话统计和健康服务未接入提示。
5. `pnpm test && pnpm build` 复现 25 项测试和严格类型/生产构建。完整证据见 `frontend/docs/VALIDATION.md`。

## 四 跨组请求与当前边界

- 给 B：前端按原 CONTRACTS v2 对接，未改后端/edge/deploy。部署需挂载 `frontend/dist`，反代同源 `/api` 与 `/ws`，并验证 SSE 不缓冲。
- 给 C 健康模块：需完成 C-11 与 C-15 后端；明确个人基线如何推送、DailyReport.stats 字段、跨日会话分日口径。现行 §8 没有 PRD 引用的 §8.3 公式细则，需共同确认后按流程升级契约。
- 给 B：本地独立联调中观察到 Uvicorn 默认 WebSocket 连接日志记录带 query JWT 的 URL，部署日志需脱敏；前端没有打印令牌，本轮未跨目录改动日志配置。
- 本轮用户要求前端分析、设计与实现。问卷、PPT、Figma/XMind、博客发布及 C-11 未在本轮完成；代码界面原型、SVG 标志和设计说明可用于后续作业材料，但不能视为那些交付项已验收。
- 补充运行依赖：marked/DOMPurify/highlight.js 用于 Markdown、安全清理和代码高亮；Prettier/jsdom 仅用于开发与测试。没有引入额外应用框架。


## 五 第二版前端与在线 Demo（2026-11-06）

- 按 `frontend/docs/TASTE_REVIEW.md` 重写首页信息层级、业务文案和全站视觉规范，增加最近执行确认；手机首屏增加设备快捷操作及带文字的导航。
- 增加 `VITE_DEMO_ONLY` 静态演示构建；示例助手按规则实际修改本页设备和专注状态，明确没有调用模型或操作 Windows。
- 自动化更新为 29 项通过，正常/演示生产构建均通过；首页检查 1440/1024/768/390px，真实交互检查记录见 `frontend/docs/V2_DELIVERY.md`。
- 用户已授权上传 Demo，本次部署前端静态示例。此交付不将 C-11、真实健康报告或公网真实硬件联动标记完成。

- Demo 已通过 Sites 发布（私有拥有者访问）：https://deskmate-workspace-v2.airy-crow-7478.chatgpt.site 。原生部署状态 succeeded；线上自动浏览器需要登录，未将该状态写为线上完整交互验收。
