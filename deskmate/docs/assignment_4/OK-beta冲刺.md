# OK-beta冲刺

| 项目 | 内容 |
| :--- | :--- |
| **这个作业属于哪个课程** | [广东工业大学计算机学院 2024 级软件工程 (Class56-Grade2024-CS)](https://edu.cnblogs.com/campus/gdgy/Class56-Grade2024-CS/) |
| **这个作业要求在哪里** | [团队第四次作业—beta冲刺](https://edu.cnblogs.com/campus/gdgy/Class56-Grade2024-CS/homework/16789) |
| **团队名称** | **OK** |
| **团队成员-学号** | **赵海翔-3124004113**<br>**何卓文-3124004132**<br>**吴与同-3124004108** |
| **这个作业的目标** | 针对 Alpha 冲刺后暴露的功能短板、真机交互稳定性与前端视觉细节进行全面打磨；完善关键模块自动化单元测试；整理团队协作记录与成员收获；同步更新 GitHub 仓库并完成产品发布会（Sale）准备。 |
| **团队项目 GitHub 仓库** | [https://github.com/IntZhx2/IntZhx2/tree/main/deskmate](https://github.com/IntZhx2/IntZhx2/tree/main/deskmate) |

---

## 一、Alpha 冲刺后遗留问题、探索思路与 Beta 解决过程

在 Alpha 冲刺结束后，我们对 DeskMate 进行了多轮真实宿舍桌面使用与自测，结合 Alpha 总结中的遗留项，梳理出以下 **4 个影响“真正好用”和现场发布会体验的核心问题**，并在 Beta 阶段逐一攻克：

### 问题 1：桌面应用控制受限于预设清单，无法随口打开/关闭任意已安装软件
- **问题描述**：Alpha 阶段边缘端仅支持工作台内预先配置好的少数软件路径，当用户随口说“帮我打开网易云音乐”或“把微信关掉”时，智能体无法定位本机已安装应用，实用性受限。
- **探索思路**：在 Windows 上直接让大模型猜 `.exe` 路径既不可靠又有安全风险。我们决定在 Edge 端增加本机已安装应用的目录自动发现机制，结合中英文常用别名映射，同时引入危险应用黑名单（denylist）防止误操作核心系统进程。
- **解决过程**：
  1. 在 `edge/` 中实现 Windows 应用目录扫描、别名匹配与安全黑名单校验，将云边契约工具从 21 项扩展至 **23 项**；
  2. 在后端 PC 子智能体中打通打开/关闭任意已安装应用的调度链路，并在 `backend/tests/test_agents.py`（`test_pc_open_and_close_any_installed_app`）与 `edge/tests/test_edge_core.py`（`test_all_23_tools_registered_and_compat`、`test_windows_app_catalog_discovery_aliases_and_denylist`）中补齐自动化测试。

### 问题 2：屏幕代码审查容易污染剪贴板，且多轮工具调用偶发空尾段回复
- **问题描述**：
  1. 使用“帮我看看屏幕上的代码有没有问题”时，即使代码本身没有错误，旧逻辑也可能把说明文本写入剪贴板，覆盖用户原本复制的内容；
  2. 多轮工具调用结束时，部分大模型接口偶尔返回空的尾段总结文本，导致前端气泡显得“说完工具没结论”；
  3. 不同任务场景下大模型输出随机性不易控制。
- **探索思路**：把“判断代码是否有问题”与“写入剪贴板/弹 Toast”解耦，仅在确认存在可修复问题时才写入修复代码；在子智能体收尾阶段增加兜底回退机制，并透传可配置的 `temperature` 参数。
- **解决过程**：
  1. 优化 `analyze_screen` 代码审查流程：存在问题时自动将修复代码写入系统剪贴板并弹出右下角 Toast 通知；代码正常时跳过剪贴板写入（由 `test_analyze_screen_code_review_writes_clipboard_and_toast_on_issue` 与 `test_analyze_screen_code_review_skips_clipboard_when_no_issue` 覆盖验证）；
  2. 为 PC 子智能体增加尾段空回复自动回退逻辑（`test_pc_subagent_empty_tail_response_falls_back_to_screen_analysis`），确保用户始终能看到完整的屏幕分析结论；
  3. 在 `LLMClient` 中支持按配置透传 `temperature`（`test_llm_client_sends_configured_temperature`），让工具调用更稳定。

### 问题 3：前端部分图标线条畸变、跨页顶栏漂移、偏好设置页右侧大面积留白
- **问题描述**：
  1. 早期手写单路径 SVG 图标存在明显几何瑕疵：退出图标箭头中轴线穿出箭头尖端、专注台灯灯罩歪斜且多出一条竖线、空调雪花缺少斜向分叉、齿轮锯齿不对称；
  2. 品牌 Logo 仍使用通用图标占位，缺少产品辨识度；
  3. 切换不同页面时，由于长页面出现纵向滚动条、短页面无滚动条，导致右上角日期/同步状态/通知图标左右跳动漂移；
  4. 「偏好设置」页面设置了 `max-width: 1040px` 且左对齐，宽屏下右侧空出近 1/3 区域，视觉失衡。
- **探索思路**：全面梳理前端 34 枚图标并改为结构化 SVG 原语重绘；将团队定制 Logo 裁切优化为高清方形资源并统一到侧边栏、登录页与浏览器标签页；通过稳定滚动条槽位消除跨页跳动，并重构偏好设置页为全宽响应式 Bento 网格。
- **解决过程**：
  1. 重构 `frontend/src/components/Icon.vue`，用统一的 `24×24`、`1.75px` 线性规范重绘全部 **34 个图标**，彻底修复退出、台灯、空调、工作台、齿轮、温度计等图标线条；
  2. 将团队 Logo 居中裁切为 `512×512` 的 `public/logo.png`，替换 `App.vue` 侧边栏、`Login.vue` 登录页及 `index.html` favicon；
  3. 在 `style.css` 中启用 `html { overflow-y: scroll; scrollbar-gutter: stable; }` 并定制纤细浅绿滚动条，彻底消除跨页顶栏漂移；
  4. 重构 `Settings.vue` 为「环境自动化 + 离座照顾」全宽双列等高卡片 + 「疲劳关怀与心流」四列网格 + 独立卡片式底部操作栏；
  5. 为「我的工位」补充质感细节：实时同步脉冲呼吸光晕、专注卡片右上角柔光、台灯（暖琥珀）/空调（冰青）/环境（森林绿）三色语义图标与开启态微渐变边框，统一整体「护眼森林系」设计语言。

### 问题 4：现场发布会与路人随机体验的容错与兜底
- **问题描述**：发布会需要随机邀请两位同学现场体验智能体，若现场网络波动、真实硬件连接不稳定或免费大模型接口限流，容易造成冷场。
- **探索思路**：采用“快速正则直达 + 后端限流退避重试 + VirtualEdge 虚拟沙盒双保险”架构，确保无论真机还是沙盒模式都能流畅响应。
- **解决过程**：在发布会前完成 Windows 真机与演示沙盒双环境联调，保留快速正则通道处理高频设备指令（毫秒级不经过大模型），并对演示沙盒的一键事件注入与状态回显进行了回归检查。

---

## 二、项目特色功能与展示

DeskMate（桌伴）是一款面向学生与开发者的**软硬件协同桌面智能副驾**，围绕「无打扰、强隐私、真落地」打造了五大特色功能：

### 1. 一句话唤醒专属工作台（环境 + 桌面同步就绪）
- **功能亮点**：对小爱音箱或在网页端说一句“开始写软工作业”，后端并发调度环境硬件与 Windows 边缘端——台灯自动切至专注色温亮度、室温偏高时自动按偏好开启空调，同时电脑自动打开对应 IDE、文档网页并按预设比例分屏排布。
- **界面展示**：

![我的工位与设备控制界面](figures/beta_dashboard.png)

### 2. 任意已安装应用声控启停与多智能体透明协作
- **功能亮点**：支持通过自然语言直接打开/关闭 Windows 本机已安装的常用软件（具备别名识别与系统进程黑名单保护）；在「桌伴助手」页面中，采用流式输出并内置**智能体协作轨迹折叠面板**，每一步调用了哪个工具、耗时与结果一目了然。
- **界面展示**：

![桌伴助手多智能体对话与轨迹](figures/beta_chat.png)

### 3. 隔空声控看报错、代码审查直写剪贴板
- **功能亮点**：双手敲代码卡壳时，无需切屏搜网页，直接语音让桌伴分析当前屏幕报错或审查代码；多模态模型仅在内存中分析截图（不落盘），确认存在修复方案时自动将干净代码写入 Windows 剪贴板并弹出系统 Toast，编辑器里直接 `Ctrl+V` 即可使用。
- **功能展示**：

![报错分析与剪贴板联动](figures/beta_vision_clipboard.png)

> *注：上图为前端离线预览模式下的代码高亮输出效果示意，发布会现场/真机演示时可补充实拍 Windows Toast 弹窗或录屏片段。*

### 4. 无摄像头 5 维疲劳守护与心流智能顺延
- **功能亮点**：彻底**不使用摄像头**，键鼠监听也**仅统计敲击次数、绝不记录按键内容**。结合 7 天个人中位数基线、人体传感器、室温湿度与前台应用类型（阅读场景降权防误报），动态计算 `L0~L3` 疲劳等级；当番茄钟到点但你正处于高频敲代码的心流状态时，自动顺延 10 分钟，不粗暴打断思路。
- **界面展示**：

![每日复盘与偏好设置](figures/beta_reports_settings.png)

### 5. VirtualEdge 演示沙盒（无硬件也能完整体验）
- **功能亮点**：内置 `demo` 账号隔离的虚拟边缘环境，支持在「演示沙盒」页面一键注入入座/离座、锁屏、室温变化、模拟打字节奏与语音指令，既方便无硬件开发联调，也为现场发布会提供可靠兜底。
- **界面展示**：

![演示沙盒控制台](figures/beta_demo.png)

---

## 三、关键模块自动化单元测试与展示

项目对 **后端（FastAPI + 多智能体 + 健康引擎）**、**前端（Vue 3 + Pinia + 实时通信）** 与 **边缘端（Windows 工具注册与 HA 同步）** 均编写了完善的自动化单元测试，三端合计 **139 项用例全部通过**，覆盖核心业务逻辑、异常边界与安全约束：

### 1. 三端测试模块清单

| 端侧 | 测试框架 | 测试文件 | 覆盖的关键模块与典型用例 |
| :--- | :--- | :--- | :--- |
| **后端** | `pytest` + `pytest-asyncio` + `pytest-cov` | `backend/tests/test_agents.py`<br>`backend/tests/test_api.py`<br>`backend/tests/test_runtime.py`<br>`backend/tests/test_websocket.py`<br>`backend/tests/test_wellbeing.py` | - 快速正则直达不走大模型（`test_fast_path_never_uses_llm`）<br>- 屏幕代码审查剪贴板写入与无误跳过（`test_analyze_screen_code_review_*`）<br>- 子智能体空回复兜底与任意应用启停（`test_pc_open_and_close_any_installed_app`）<br>- 5 维疲劳分级、防抖与心流顺延上限（`test_fatigue_l1_to_l2_*`、`test_flow_extension_cap_and_leave_reset`）<br>- 工作台并发编排、WebSocket 增量合并与权限隔离（共 **101 项用例**，总语句覆盖率 **88%**） |
| **前端** | `Vitest` + `jsdom` | `frontend/tests/api.test.ts`<br>`frontend/tests/chat.test.ts`<br>`frontend/tests/markdown.test.ts`<br>`frontend/tests/realtime.test.ts`<br>`frontend/tests/sse.test.ts`<br>`frontend/tests/store.test.ts` | - 登录态令牌隔离与 401 恢复（防止旧账号请求串入新账号）<br>- SSE 中文流式解析、中断保护与业务错误透传<br>- WebSocket 快照覆盖、增量节流合并与断线退避重连<br>- Markdown XSS 过滤与代码块高亮保留<br>- 预览沙盒模式工作台 CRUD 与本地设备模拟（共 29 项用例） |
| **边缘端** | Python `unittest`（Mock 隔离） | `edge/tests/test_edge_core.py` | - 23 项工具全量注册与 `2500K` 色温兼容（`test_all_23_tools_registered_and_compat`）<br>- 工具参数校验与超时保护（`test_tool_registry_timeout_protection`）<br>- Windows 应用目录发现、别名映射与黑名单（`test_windows_app_catalog_discovery_aliases_and_denylist`）<br>- HA 状态归一化与增量轮询、键鼠计数采集与 WS 信封校验（共 9 项用例） |

### 2. 运行命令与测试结果截图

```bash
# 1. 后端单元测试与覆盖率（101 passed，覆盖率 88%）
cd deskmate/backend && python -m pytest --cov=app --cov-report=term-missing

# 2. 前端单元测试与类型/构建检查（29 passed，vue-tsc 0 错误）
cd deskmate/frontend && pnpm test && pnpm build

# 3. 边缘端单元测试（9 passed）
cd deskmate/edge && python -m unittest discover -s tests -v
```

![后端 pytest 自动化测试通过截图](figures/test_backend.png)

![前端 Vitest 自动化测试通过截图](figures/test_frontend.png)

![边缘端 unittest 自动化测试通过截图](figures/test_edge.png)

---

## 四、团队协作记录与成员 Beta 冲刺体会

### 1. Beta 冲刺协作记录（2026-12-07 ~ 2026-12-20）

| 阶段 / 日期 | 协作主题 | 分工与产出 |
| :--- | :--- | :--- |
| **12/07 ~ 12/10** | Alpha 复盘与 Beta 痛点收敛 | 全员对照 Alpha 答辩反馈与真实使用体验，确定 Beta 核心目标：补强 Windows 任意应用控制、优化屏幕代码审查与子智能体兜底、精修前端 UI 细节冲刺发布会。 |
| **12/11 ~ 12/15** | 边缘端与智能体能力增强 | 赵海翔完成 Windows 应用目录自动发现、别名与安全黑名单并补齐 Edge 23 项工具单测；吴与同优化屏幕代码审查剪贴板判定、子智能体空尾段兜底与 `temperature` 配置，并补充后端自动化单测。 |
| **12/16 ~ 12/19** | 前端 UI 精修与联调验证 | 何卓文配合全员完成 34 枚线性 SVG 图标重绘、定制 Logo 替换、跨页顶栏防漂移修复、偏好设置全宽双列/四列重构及设备语义配色与呼吸动效升级。 |
| **12/19 ~ 12/20** | 博客定稿、发布会 PPT 与彩排 | 全员完成三端单测复跑截图、新 UI 功能录屏/截图、Beta 发布会 PPT 制作、随机体验脚本预演与 GitHub 仓库代码文档同步推送。 |

### 2. 每位成员的 Beta 冲刺体会与收获

#### 赵海翔（3124004113 · 硬件与边缘端开发）
> 进入 Beta 冲刺后，我的重心从“把功能跑通”转向了“让别人现场上手也能用得顺手”。Alpha 阶段只能打开工作台里提前配好的固定路径软件，离真正的语音桌面助手还差一口气。这次在边缘端实现 Windows 本机应用自动发现、常用别名映射和危险进程黑名单时，我更深刻地体会到工程边界的重要性——既要让用户随口说出软件名就能响应，又要守住不能误关系统关键进程的安全底线。把工具扩展到 23 项并补齐 Mock 隔离的自动化单测后，边缘端代码的可维护性明显上了一个台阶，也让我对发布会现场随机请同学上来体验更有底气了。

#### 何卓文（3124004132 · 前端与 UI 设计）
> Beta 阶段给我最大的收获是认识到“细节决定产品质感”。Alpha 时大家忙着把看板、对话、复盘和沙盒页面全部接通数据，回头细看才发现不少影响第一眼观感的细节问题：手写路径的退出、台灯、空调图标存在线条穿出或不对称，跨页切换时因为滚动条有无导致右上角时间左右晃动，偏好设置页右侧也留了一大片空白。这一轮我们把 34 个图标全部按统一描边规范重绘，换上了团队设计的微笑显示器与台灯 Logo，锁定滚动条槽位解决漂移，并给不同设备加入了暖光、冰青、森林绿的语义色彩与呼吸微动效。看到界面从“能用的课程作业”变成真正想拿去展示的产品，非常有成就感。

#### 吴与同（3124004108 · 后端与智能体开发）
> 在 Beta 冲刺中，把多智能体从“演示能跑”打磨到“边界稳健”是最锻炼人的部分。真实测试屏幕代码审查时我们发现，如果代码本来没问题却把大段说明塞进剪贴板，反而会打断用户；而大模型偶发的空尾段回复也会让对话体验断层。通过在后端细化工具触发条件、补上空回复兜底和可配置的 `temperature` 参数，再把这些边界全部固化进 `pytest` 自动化测试里，每次改代码都能快速回归验证。这让我真正理解了软件工程里“自动化测试不是为了交作业，而是敢于在截止日期前持续优化的底气”。

---

## 五、GitHub 仓库与交付物索引

- **团队项目主仓库**：[https://github.com/IntZhx2/IntZhx2/tree/main/deskmate](https://github.com/IntZhx2/IntZhx2/tree/main/deskmate)
- **核心代码目录**：
  - 前端控制台：`deskmate/frontend/`（Vue 3 + TypeScript + Element Plus + ECharts + Vitest）
  - 后端与多智能体：`deskmate/backend/`（FastAPI + SQLModel + 多智能体协调器 + Wellbeing 引擎 + pytest）
  - Windows 边缘端：`deskmate/edge/`（pywin32 + Home Assistant 同步 + 键鼠计数 + 小爱语音桥 + unittest）
  - 容器化部署：`deskmate/deploy/`（Nginx 多阶段托管 + Docker Compose）
- **Beta 冲刺文档**：`deskmate/docs/assignment_4/OK-beta冲刺.md`
