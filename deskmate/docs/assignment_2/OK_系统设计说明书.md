# OK_系统设计说明书

## 文档控制与修订记录

| 文档编号 | `DM-SDD-001` | 文档版本 | `V1.0` |
| :--- | :--- | :--- | :--- |
| **编制团队** | OK 团队 | **编制日期** | 2026 年 11 月 19 日 |
| **编制依据** | GB/T 8567-2006《计算机软件文档编制规范》（软件设计说明 SDD） | **基线来源** | `PRD v0.2`、`ARCHITECTURE v0.2`、`CONTRACTS v2` |
| **主笔与审核** | 吴与同（后端架构/UML）、赵海翔（硬件/边缘端）、何卓文（前端原型/健康引擎） | **适用阶段** | 第二次团队作业（原型设计 + 概要设计）及后续开发实施 |

| 版本 | 修订日期 | 修订人 | 修订内容说明 |
| :---: | :---: | :---: | :--- |
| `V0.1` | 2026-11-12 | 吴与同、赵海翔 | 确定自顶向下六层架构、云边 WebSocket 拓扑与硬件实体映射 |
| `V0.2` | 2026-11-15 | 吴与同、何卓文 | 完成 5 类 UML 建模（用例图、活动图、类图、时序图、协作图）与状态机设计 |
| `V1.0` | 2026-11-19 | OK 团队全员 | 对齐真实工程源码与 `CONTRACTS v2`，补全前后台高保真原型规范并定稿 |

---

## 1 引言

### 1.1 编写目的

本系统设计说明书依据国家标准 **GB/T 8567-2006《计算机软件文档编制规范》** 中《软件设计说明（SDD）》的结构要求编制，旨在将《DeskMate 桌伴软件需求规格说明书（SRS）》中的功能目标与非功能约束转化为清晰、完整、分层的软件体系结构与接口设计蓝图。

本说明书采用**自顶向下、逐层细化（L1 系统总体层 → L2 UML 逻辑与行为层 → L3 子系统组件与算法层 → L4 外部与内部接口契约层）**的描述方法，为以下工作提供统一设计依据：
1. 为成员 A（赵海翔）、成员 B（吴与同）、成员 C（何卓文）在 Sprint 1~Sprint 3 的编码联调提供一致的模块边界与通信协议；
2. 为数据库详细设计与前端/后台高保真原型实现提供准确的业务规则与状态转换约束；
3. 为课程教师与助教评审团队概要设计、UML 建模规范性及软硬件协同深度提供依据。

### 1.2 项目背景与系统范围

**DeskMate（桌伴）** 是一款面向高校学生与程序员学习办公场景的桌面智能体系统（Desktop OS Copilot）。系统围绕**三大核心痛点场景**展开：
- **场景 1（一句话唤醒工作台）**：用户语音或文本下发学习指令后，系统并行驱动台灯、空调与 Windows 桌面应用/文件夹打开及自适应分屏，并自动开启专注番茄钟；
- **场景 2（隔空声控电脑助手）**：通过多智能体 6 步有界规划，支持屏幕/桌面最新报错截图内存视觉分析、后台联网搜索总结及参考代码自动写入剪贴板；
- **场景 3（无摄像头多维疲劳检测与心流保护）**：在严格禁用摄像头和禁用键盘字符记录的前提下，融合人体移动、键鼠计数节奏、发呆时长、室温与深夜时段，实施“L1 呼吸灯 → L2 语音关心 → L3 建议休息”渐进干预、心流自动顺延及离座阶梯节能。

系统功能边界严格遵循项目基线分层：
- **P0 核心范围（本次设计主干，F-01 ~ F-12）**：工作台唤醒、隔空声控电脑助手、多维疲劳检测与渐进干预、心流保护、在座感知与离座响应、专注会话番茄钟、环境联动、语音通道、Web 实时控制台、网页对话、每日 AI 复盘报告、线上演示沙盒与后台运维治理原型。
- **P1 规划扩展（预留接口，F-13 ~ F-16）**：工作台窗口记忆抓取、收工模式一键总结、分心守护提醒、周报趋势分析。
- **P2 远期展望（F-17）**：DDL（截止时间）与学习计划拆解智能体。

### 1.3 术语与缩略语定义

为满足国标文档“所有缩写须事先定义”的要求，下文首次出现的所有英文缩略语与专有术语均在此表统一定义：

| 缩写 / 术语 | 英文全称 / 源名称 | 中文定义与在本系统中的含义 |
| :--- | :--- | :--- |
| **AC** | Air Conditioner | 空调设备，本系统中指经小爱红外通道控制的宿舍/书房空调 |
| **AI** | Artificial Intelligence | 人工智能，本系统中用于多智能体规划、视觉分析与每日复盘点评 |
| **API** | Application Programming Interface | 应用程序编程接口 |
| **BLE** | Bluetooth Low Energy | 低功耗蓝牙协议，小米人体传感器 2 与温湿度计 3 的本地通信方式 |
| **CI** | Continuous Integration | 持续集成，自动化测试与构建验证环境 |
| **CPU** | Central Processing Unit | 中央处理器 |
| **CRUD** | Create, Read, Update, Delete | 增加、读取、更新、删除四类基本数据操作 |
| **DB / DBDD** | Database / Database Design Description | 数据库 / 数据库设计说明书（配套文档 `OK_数据库设计说明书.pdf`） |
| **DDL** | Data Definition Language / Deadline | 数据库定义语言（建表语句）；在 F-17 中指任务截止时间 |
| **DPI** | Dots Per Inch | 每英寸像素点数，Windows 高分屏缩放因子（本项目实测 150% 缩放即 `dpi_scale=1.5`） |
| **Edge** | Edge Agent | 运行于用户本地 Windows 笔记本的边缘端守护进程，只负责感知上报与受限工具执行 |
| **ER** | Entity-Relationship | 实体-联系模型，用于数据库概念结构设计 |
| **Fast Path** | Fast Path Regex Router | 快速路径正则匹配器，命中后不调用大模型，3 秒内直达执行 |
| **FK / PK / UK** | Foreign Key / Primary Key / Unique Key | 外键 / 主键 / 唯一键 |
| **GB/T** | Guobiao / Tuijian | 中华人民共和国推荐性国家标准 |
| **HA** | Home Assistant | 开源智能家居本地控制中枢（运行于本地 Docker 容器 `8123` 端口） |
| **HTTP / HTTPS** | Hypertext Transfer Protocol (Secure) | 超文本传输协议（安全加密版） |
| **IDE** | Integrated Development Environment | 集成开发环境（如 VS Code） |
| **IP** | Internet Protocol | 网际互连协议（及公网 IP 地址） |
| **IR** | Infrared | 红外线遥控信号（小爱音箱 Play 增强版发射 38kHz 红外控制空调） |
| **ISO 8601** | International Organization for Standardization 8601 | 国际日期与时间表示标准，本系统统一采用带时区格式（如 `2026-11-20T21:30:00+08:00`） |
| **JPEG** | Joint Photographic Experts Group | 联合图像专家小组标准，本系统内存截图压缩传输格式 |
| **JSON** | JavaScript Object Notation | 轻量级数据交换格式 |
| **JWT** | JSON Web Token | 基于 JSON 的开放鉴权令牌标准，本系统采用 `HS256` 算法 |
| **LLM** | Large Language Model | 大语言模型（如 `qwen-plus` 主模型、`qwen-turbo` 快速模型） |
| **LRU** | Least Recently Used | 最近最少使用淘汰策略（用于限制内存对话历史容量） |
| **MIoT** | Xiaomi IoT | 小米物联网设备通信协议规范 |
| **OS** | Operating System | 操作系统（本项目面向 Windows 10/11 现场端与 Linux 容器服务端） |
| **Orchestrator** | Multi-Agent Orchestrator | 多智能体协调者，负责复杂意图理解、任务分解与子智能体委派 |
| **ORM** | Object-Relational Mapping | 对象关系映射（本系统基于 SQLModel 实现） |
| **P0 / P1 / P2** | Priority 0 / 1 / 2 | 需求优先级分层：P0 为必交付核心，P1 为体验增强，P2 为远期展望 |
| **PBKDF2** | Password-Based Key Derivation Function 2 | 基于口令的密钥派生哈希算法（本项目采用 SHA-256 迭代 260,000 次） |
| **PC** | Personal Computer | 个人计算机（本系统现场演示端为 Windows 10/11 笔记本） |
| **PRD** | Product Requirements Document | 产品需求文档 |
| **ReAct** | Reasoning and Acting | 推理与行动交替循环的智能体规划范式（本系统上限 6 步） |
| **REST** | Representational State Transfer | 表述性状态转移架构风格的 HTTP 接口 |
| **RPC** | Remote Procedure Call | 远程过程调用（后端通过 WebSocket 向 Edge 下发 `tool.call` 并等待 `tool.result`） |
| **SDD** | Software Design Description | 软件设计说明 / 系统设计说明书 |
| **SRS** | Software Requirements Specification | 软件需求规格说明书 |
| **SSE** | Server-Sent Events | 服务器发送事件流，用于 `/api/chat` 实时流式推送回复与工具轨迹 |
| **ToolSpec** | Tool Specification | 符合 OpenAI Function Calling 规范的工具 JSON Schema 描述 |
| **TTS** | Text-to-Speech | 文本转语音合成播报 |
| **UI** | User Interface | 用户界面 |
| **UML** | Unified Modeling Language | 统一建模语言（遵循 UML 2.5 规范） |
| **UNC** | Universal Naming Convention | 通用命名约定网络路径（如 `\\server\share`，本系统安全策略禁止打开） |
| **URL** | Uniform Resource Locator | 统一资源定位符 |
| **UTC** | Coordinated Universal Time | 协调世界时，后端数据库持久化统一基准时间 |
| **VirtualEdge** | Virtual Edge Simulator | 云端内置虚拟边缘模拟器，用于脱离真实硬件的自测与 demo 演示 |
| **VL** | Vision-Language Model | 视觉语言多模态大模型（如 `qwen-vl-plus`） |
| **WS / WSS** | WebSocket / WebSocket Secure | 全双工长连接通信协议及其 TLS 加密版本 |

### 1.4 参考资料与冲突裁决原则

1. `deskmate/docs/CONTRACTS.md`（契约版本 v2）：**系统唯一接口真相源**，通信字段、默认阈值与内部接口签名以此为准；
2. `deskmate/docs/ARCHITECTURE.md`（v0.2）：系统分层、多智能体设计与数据模型基线；
3. `deskmate/docs/PRD.md`（v0.2）与 `deskmate/docs/assignment_b/SRS.md`（V1.0）：功能场景与验收指标来源；
4. `deskmate/docs/hardware/entities.md` 与 `deskmate/edge/config/devices.yaml`：真实物理设备映射清单；
5. GB/T 8567-2006《计算机软件文档编制规范》：本文档章节组织与符号规范依据。

---

## 2 总体设计（L1 系统架构层）

### 2.1 需求规定与功能追踪矩阵

本阶段设计完整覆盖全部 P0 功能（F-01 至 F-12）与后台治理需求，下表建立“需求编号 → 核心设计模块 → 架构承载层”的双向可追踪映射：

| 功能编号 | 功能名称 | 负责成员 | 核心设计组件 | 对应原型视图 |
| :---: | :--- | :---: | :--- | :--- |
| **F-01** | 工作台一句话唤醒 | 赵海翔 / 吴与同 / 何卓文 | `Orchestrator`、`WorkspaceExecutor`、`desktop_tools`、`Workspaces` | `F-P03` |
| **F-02** | 隔空声控电脑助手 | 吴与同 / 赵海翔 | `Orchestrator(PC Agent)`、`services(web_search/analyze_screen)` | `F-P04` |
| **F-03** | 多维疲劳检测与渐进干预 | 何卓文 / 赵海翔 | `InputActivityMonitor`、`IWellbeingEngine`、`Runtime.apply_wellbeing_action` | `F-P02` / `F-P05` |
| **F-04** | 心流保护（智能顺延） | 何卓文 / 吴与同 | `FocusEngine.tick()`、`WellbeingEngine.check_flow_extension()` | `F-P02` |
| **F-05** | 在座感知与离座阶梯响应 | 吴与同 / 赵海翔 | `PresenceEngine`、`device_tools`（伴眠/断电/关空调） | `F-P02` |
| **F-06** | 专注会话 / 番茄钟 | 吴与同 | `FocusEngine`、`FocusSession`、`FocusCheckpoint` | `F-P02` |
| **F-07** | 环境联动（灯/空调/插座） | 赵海翔 / 吴与同 | `device_tools`、HA REST API、小爱红外静默指令 | `F-P02` / `F-P07` |
| **F-08** | 双通道语音交互与确认窗 | 赵海翔 / 吴与同 | `VoiceBridge`、`VoiceRouter`、`Runtime.expect_confirmation` | `F-P04` |
| **F-09** | Web 实时控制台 | 何卓文 | `WebHub`、`StateStore`、`Dashboard.vue`（含手机端） | `F-P02` / `F-P08` |
| **F-10** | 网页对话与协同轨迹 | 何卓文 / 吴与同 | `/api/chat` SSE、`assist.result`、`Chat.vue` | `F-P04` |
| **F-11** | 每日学习/工作 AI 复盘 | 何卓文 | `WellbeingEngine.generate_daily_report`、`Reports.vue` | `F-P05` |
| **F-12** | 线上演示沙盒模式 | 吴与同 / 何卓文 | `VirtualEdge`、`/api/demo/inject`、`Demo.vue` | `F-P06` |
| **A-01~05** | 后台运维与规则审计 | 全员协同 | `health`、`User`、`TOOL_SCHEMAS`、`VoiceLog`、`FAST_PATH` | `A-P01` ~ `A-P05` |

### 2.2 功能架构思维导图

自顶向下将系统拆解为**多源状态感知、语音路由与多智能体规划、软硬件协同执行、无摄像头健康关怀、前台 Web 控制台、后台运维与演示沙盒** 6 大功能域、18 项子能力：

![图 1 DeskMate 桌伴系统功能架构思维导图](figures/01_mindmap.svg)

### 2.3 六层总体软件架构

系统遵循“控制面集中于云端、执行与感知下沉至边缘、状态变更由中心单向广播”的原则，划分为自顶向下的六层体系结构：

![图 2 DeskMate 系统六层总体架构图](figures/02_layered_arch.svg)

各层核心职责与关键设计决策如下：
1. **L1 表现与交互层**：包含 Vue 3 + TypeScript 前台控制台（支持 1440px 桌面与 390px 移动端响应式）、后台运维审计原型，以及小爱音箱自然语言语音通道（辅以浏览器 Web Speech API 兜底）。
2. **L2 网关与通信层**：Nginx 承担静态资源托管、HTTPS 终止及 `/api`、`/ws` 反向代理（显式关闭 SSE 缓冲 `X-Accel-Buffering: no`）；后端 FastAPI 暴露 RESTful API、SSE 对话流以及 `/ws/web`（JWT 鉴权）与 `/ws/edge`（Edge Token 鉴权）双 WebSocket 枢纽。
3. **L3 业务与多智能体层**：坚持**“需要可靠的地方用确定性代码，需要理解与表达的地方用大模型”**——工作台并发启动、11 条快速路径正则、离座阶梯规则与疲劳融合打分均由确定性引擎实现；复杂意图分解、开放式电脑规划、关心话术与日报点评交由多智能体协同大模型完成。
4. **L4 数据与状态层**：`StateStore` 维护进程内存中的实时运行态，通过 `WebHub` 以 200ms 节流合并增量广播；SQLModel ORM 驱动 SQLite 持久化业务实体（v1 已落库 7 表 + v2 规划 5 表），并严格守住截图与按键明文零落盘红线。
5. **L5 边缘适配与模拟层**：现场端 `EdgeWsClient` 通过 `PlatformBase` 抽象工厂隔离 Windows API 与跨平台 Mock；云端内置 `VirtualEdge` 实现与真实 Edge 完全一致的 21 项工具契约，支撑无硬件开发与 `demo` 账号隔离演示。
6. **L6 物理硬件与外部服务层**：整合 6 类书桌物理硬件（米家台灯 1S、智能插座 3、人体传感器 2、温湿度计 3、小爱 Play 增强版、红外空调）与云端大模型/联网搜索服务。

### 2.4 云边协同部署与硬件物理连接设计

针对校园宿舍及个人书桌无公网固定 IP 的网络约束，系统设计为**现场 Edge 主动向云端发起 `wss://.../ws/edge` 长连接外连**，彻底避免内网穿透配置与端口暴露风险。

![图 3 DeskMate 云边协同部署与硬件物理连接拓扑图](figures/03_deployment_hw.svg)

硬件子系统物理连接与接口适配规范（对照 `edge/config/devices.yaml`）：

| 逻辑设备名 | 真实硬件型号 | Home Assistant 物理实体 / 通道 | 物理连接链路 | 核心控制参数与保护边界 |
| :--- | :--- | :--- | :--- | :--- |
| `lamp` | 米家台灯 1S (`lamp4`) | `light.yeelink_cn_313523278_lamp4_s_2_light` | Wi-Fi → 小米云 / HA | 亮度 `1~100%`；**Edge 物理钳位 `2600K~5000K`**（平台契约 v2 校验 `2500~4800K`，有效交集 `2600~4800K`） |
| `plug` | 米家智能插座 3 (`v3`) | `switch.cuco_cn_945537660_v3_on_p_2_1` | Wi-Fi → 小米云 / HA | 开关控制 + 实时功率监测 (`W`) |
| `motion` | 小米人体传感器 2 (`bmgl01`) | `event.lumi_..._bmgl01_motion_detected_e_2_1` | BLE 蓝牙 → 小爱网关 | 移动事件 + 光照强度 (`Weak`/`Strong`)，只读 |
| `climate` | 米家温湿度计 3 (`t9`) | `sensor.miaomiaoc_..._t9_temperature_p_3_1001` | BLE 蓝牙 → 小爱网关 | 实时温度 (`℃`)、湿度 (`%`)，只读 |
| `speaker` | 小爱音箱 Play 增强版 (`L05C`) | `media_player.xiaomi_cn_567257618_l05c` | Wi-Fi + 红外 + BLE 网关 | 1.2s 云端对话轮询 + HA TTS 播报 + 红外发射 |
| `ac` | 宿舍/书房空调 | `notify.xiaomi_..._execute_text_directive_a_5_4` | 小爱 38kHz 红外 IR | 静默文本指令调温 (`16~30℃`)；**无回传→维护推测态** |

### 2.5 运行环境与外部依赖约束

1. **云端服务器**：2 核 2 GB 容器化部署（`deploy/docker-compose.yml`），运行非 root Python 3.11 + Uvicorn **单 Worker**（因 `EdgeHub` 的 WebSocket 连接、`asyncio.Future` 挂起表与 `StateStore` 驻留进程内存）。
2. **现场 Windows 端**：Windows 10/11 笔记本，与米家设备同一 Wi-Fi 局域网，运行 Docker Desktop（Home Assistant + `ha_xiaomi_home` 官方集成）及 `python -m deskmate_edge`。
3. **尚未接入/待联调模块边界**：后端 `app/wellbeing/`（任务卡 C-11、C-15）采用 `IWellbeingEngine` 依赖注入与预留路由方式接入；未注入前，REST 健康报告接口明确返回 HTTP `503`，前端只展示真实专注会话统计，不伪造虚假疲劳结论。

---

## 3 系统 UML 建模设计（L2 逻辑与行为层）

本章严格按照 UML 2.5 规范，通过**用例图、活动图、类图、时序图、协作图（通信图）与状态机图**六大视图，由静到动、从需求到对象协作完整刻画 DeskMate 的软件逻辑结构。

### 3.1 用例建模（需求分析视图）

系统识别出 6 类外部参与者：
- **主要人机参与者**：`学生用户 (admin)`、`演示评审员 (demo)`、`系统管理员`；
- **系统协作参与者**：`Windows Edge 端`、`米家设备与小爱`、`外部 LLM 与搜索`。

![图 4 DeskMate 系统 UML 用例图](figures/04_uml_usecase.svg)

关键用例规约摘要：

| 用例编号 | 用例名称 | 参与者 | 包含/扩展关系 | 前置与后置条件摘要 |
| :---: | :--- | :--- | :--- | :--- |
| `UC-01` | 一句话唤醒工作台 | 学生用户、Edge、米家 | `<<include>>` 专注番茄钟管理、离座感知 | 成功后硬件进入专注光、Windows 分屏排窗、FocusSession 入库 |
| `UC-02` | 隔空声控电脑助手 | 学生用户、Edge、LLM | `<<extend>>` 30s 语音多轮确认 | 最多 6 步 ReAct；结论 ≤60 字语音播报，完整图文推 `assist.result` |
| `UC-03` | 疲劳检测与渐进介入 | Edge、米家 | `<<extend>>` 心流保护顺延 | 个人基线比对；L1 呼吸灯 / L2 语音关心 / L3 强休息，心流期间抑制 L1 |
| `UC-04` | 演示事件注入（沙盒） | 演示评审员 | — | 校验 `is_demo=true`，通过 `VirtualEdge` 在内存仿真全流程，隔离真实硬件 |
| `UC-05` | 后台节点与规则审计 | 系统管理员 | — | 监控 Edge 心跳、治理 21 项 ToolSpec、审计 `VoiceLog` 脱敏合规性 |

### 3.2 业务流程活动建模（UML 泳道活动图）

#### 3.2.1 语音交互与工作台/电脑助手主流程（场景 1 & 2）

![图 5 UML 泳道活动图（语音交互与工作台/电脑助手核心流程）](figures/05_uml_activity_work.svg)

流程关键控制节点说明：
1. **确认窗口优先机制**：Edge 捕获 `voice.heard` 后，`VoiceRouter` 首先检查是否存在未过期的 30 秒确认窗口（如“要我把空调调低一度吗？”→ 用户答“好”），命中则直接执行待确认工具；
2. **快速路径分流**：未命中确认窗则按 `CONTRACTS §7` 顺序匹配 11 条正则，命中则在 3 秒内无 LLM 直达设备；
3. **并发 Fork / Join**：协调者解析出 `start_work` 后进入 `WorkspaceExecutor`，通过同步分叉条（Fork）并行触发环境分支与电脑分支，并在电脑启动项完成后串行调用 `arrange_windows`，最终汇合（Join）汇总结果与单项失败详情；
4. **三路规范输出**：所有智能体回复统一归集为“小爱 ≤60 字口语 TTS + 网页 SSE/抽屉 + 仅代码写剪贴板与通知”。

#### 3.2.2 无摄像头疲劳检测、心流保护与离座节能流程（场景 3）

![图 6 UML 泳道活动图（无摄像头疲劳介入、心流保护与离座节能）](figures/06_uml_activity_wellbeing.svg)

流程关键隐私与节能规则：
- **隐私硬约束**：`InputActivityMonitor` 后台线程仅累加 `keys`、`clicks`、`scrolls`、`active_seconds` 与前台分类，绝不读取按键具体字符；
- **离座分级节能**：Windows 锁屏（`Win+L`）立即确认离座并暂停番茄钟、切换 `10%/2500K` 伴眠光；非锁屏需“传感器无移动且键鼠空闲 ≥3 分钟”才确认离座；离座 ≥15 分钟关闭台灯和插座，≥30 分钟关闭空调；回座时精确恢复离开前灯光与插座状态并播报剩余分钟。

### 3.3 系统静态结构与类设计（UML 类图）

#### 3.3.1 后端平台核心类图 (`backend/app/`)

![图 7 后端平台核心类图](figures/07_uml_class_backend.svg)

核心类职责说明（精确对应后端源码）：
- **`Runtime`**：按 `user_id` 隔离的运行时聚合根，组合 `StateStore`、`EdgeHub`、`WebHub`、`FocusEngine`、`PresenceEngine`、`VoiceRouter`、`Orchestrator`，并持有 `asyncio.Lock` 防止并发对话冲突。
- **`EdgeHub` & `VirtualEdge`**：`EdgeHub` 管理真实 Edge 单连接与基于 `asyncio.Future` 的 RPC 关联表 `pending`；当真实 Edge 离线或用户为 `demo` 账号时透明委派 `VirtualEdge`，且**严格保证 RPC 执行中断线不自动重放**。
- **`IWellbeingEngine`**：在 `CONTRACTS §8` 中定义为跨模块抽象接口，在 `backend/app/integrations.py` 中对应 Python `Protocol` 类 `WellbeingEngine`，承担成员 C 健康模块与成员 B 平台之间的进程内依赖注入契约，包含 `on_minute_stats`、`check_flow_extension`、`on_user_left`、`generate_daily_report` 四个接口方法。

#### 3.3.2 边缘端跨平台抽象与数据实体类图 (`edge/` & `db.py`)

![图 8 Edge 跨平台抽象层与后端 SQLModel 实体类图](figures/08_uml_class_edge_orm.svg)

边缘端采用**抽象工厂 + 适配器模式**：`PlatformBase` 定义了 `set_dpi_awareness`、`arrange_windows`、`take_screenshot`、`read_clipboard`、`write_clipboard` 等 11 个抽象方法；运行时根据系统平台由 `platform_factory.py` 返回 `WindowsPlatform`（调用 `pywin32` / `mss` / `pynput`）或 `MockPlatform`（供 macOS/Linux CI 环境跑通单元测试）。

### 3.4 重要算法模块动态时序设计（UML 时序图）

#### 3.4.1 算法模块一：场景 1「工作台双分支并发与单项容错算法」

![图 9 UML 时序图：场景 1 工作台并发准备与容错算法](figures/09_uml_seq_workspace.svg)

该算法位于 `backend/app/agent/workspace_exec.py`，核心设计保证：
1. **双分支并发（`asyncio.gather`）**：台灯设置、空调 `27.5℃` 条件判定（支持 `auto`/`ask`/`off` 三种策略）与电脑软件/网页打开并行发出，确保说完话 **≤3 秒台灯先行变化**；
2. **单项异常隔离**：每个边缘调用均被独立 `try...except ToolError` 包裹并记录 `elapsed_ms`，单个网址或应用打开失败不会取消其余任务，并在最终语音汇总中告知用户；
3. **后置窗口编排**：仅当所有启动项返回后才执行 `arrange_windows`，避免窗口尚未创建完成时布局失败。

#### 3.4.2 算法模块二：场景 2「6 步有界 ReAct 规划与内存零落盘视觉分析算法」

![图 10 UML 时序图：场景 2 ReAct 有界规划与内存零落盘视觉分析](figures/10_uml_seq_react_vl.svg)

该算法位于 `orchestrator.py` 与 `services.py`，包含四重工程防护：
1. **2 秒首响安抚**：`Runtime.handle()` 启动异步定时器，若模型规划超过 `acknowledgement_s=2s`，先通过 `speaker_tts` 播报“好的，正在为你处理，稍等片刻”；
2. **6 步规划上限**：`max_agent_steps=6`，单轮及累计调用步数超限立即以 `STEP_LIMIT` 中断，防止大模型陷入死循环；
3. **JSON Schema 双重校验**：模型返回的每个工具名称与参数均先由平台 `Draft202012Validator` 校验，再到 Edge `RegisteredTool.execute` 二次校验；
4. **截图用后即焚**：`take_screenshot` 返回 JPEG Base64 仅在内存中拼接进 `qwen-vl-plus` 请求体，`finally` 块中调用 `messages.clear()` 与 `image.clear()` 立即清除，且 `Runtime.trace()` 自动将 `image_b64` 与剪贴板 `text` 脱敏为 `[内容已省略]`。

#### 3.4.3 算法模块三：场景 3「无摄像头 5 维疲劳融合评分与心流顺延算法」

![图 11 UML 时序图：场景 3 无摄像头疲劳打分、渐进介入与心流顺延算法](figures/11_uml_seq_fatigue_flow.svg)

算法融合设计规范：
- **个人基线**：统计近 7 天专注会话中“活跃分钟”综合活动率（`activity_rate = keys + 0.8*clicks + 0.5*scrolls`）的中位数，冷启动采用本次会话前 15 分钟均值，最低下限 `20 次/分钟`；
- **5 维疲劳评分（满分 100 分）**：
  `Score = W_presence (0~30) + W_drop (0~30) + W_idle (0~15) + W_hot (0~15) + W_night (0~10)`
  其中，各分项依次对应在座时长加权、键鼠节奏相对基线下降加权、在座发呆无操作加权、环境闷热加权与深夜时段加权；若前台分类为阅读/文档类且存在滚动操作，节奏下降权重减半，避免静坐看文献误判疲劳；
- **心流反向保护**：番茄钟到期时调用 `check_flow_extension(session_id)`，若最近 10 分钟平均活动率 `≥ 个人基线 × 1.1` 且当前疲劳等级 `≤ L1` 且本会话顺延次数 `< 2`，则自动顺延 10 分钟并仅用一次轻微呼吸灯提示，不打断用户思路。

### 3.5 对象协作关系设计（UML 通信/协作图）

#### 3.5.1 协作图 A：多智能体调度与跨端消息交互

![图 12 UML 协作图 A：多智能体调度与跨端消息交互](figures/12_uml_collab_agent.svg)

图中严格遵循 UML 协作图（Communication Diagram）规范，以带下划线对象框标识运行时实例，实线表示对象间关联，带箭头的层次序号（`1 → 1.1 → 1.2 → 1.2.1 → 1.2.3 → 1.4 → 2`）清晰刻画了语音指令从 `:EdgeWsClient` 进入 `:Runtime`，经 `:VoiceRouter` 过滤后由 `:Orchestrator` 协同 `:LLMClient`、`:WorkspaceExecutor` 与 `:EdgeHub` 完成执行，最终同步写入 `:Database`（`VoiceLog`）并推送至 `:WebHub` 的完整交互拓扑。

#### 3.5.2 协作图 B：在座感知、健康判定与级联节能对象协作

![图 13 UML 协作图 B：在座感知、健康判定与级联节能对象协作](figures/13_uml_collab_presence.svg)

每秒调度周期（`scheduler_interval_s=1s`）中，`:Runtime` 驱动 `:PresenceEngine` 聚合 `:InputActivityMonitor` 与 `:Motion/Climate` 状态；一旦确认离座，`:PresenceEngine` 协同 `:FocusEngine` 暂停计时（`2.1`）、通知 `:IWellbeingEngine` 清零疲劳累计（`2.2`）、更新 `:StateStore` 推送前端（`2.3`），并向 `:EdgeHub` 发送节能指令（`2.4`），任一硬件执行失败会在后续 `tick` 中自动幂等重试。

### 3.6 核心状态机设计

![图 14 核心业务状态机全景图](figures/14_uml_state_machines.svg)

三套状态机均引入了**滞回防抖区间**（如疲劳升级需连续 60 秒超阈值，降级需连续 3 分钟低于回落阈值 `L1→L0 < 30`、`L2→L1 < 45`），防止传感器抖动或单分钟短暂停顿引起频繁告警。

---

## 4 子系统与模块分层详细设计（L3 组件层）

### 4.1 后端平台子系统 (`backend/app/`)

| 子包 / 模块 | 核心文件 | 详细设计职责 |
| :--- | :--- | :--- |
| **应用入口与鉴权** | `main.py`、`auth.py`、`config.py` | FastAPI 生命周期管理、请求体 64KB 上限拦截中间件、PBKDF2 恒时登录校验与 60s/10次限流、JWT 签发解析、`Config` 安全种子校验（Token ≥ 32 字符，密码 ≥ 10 字符） |
| **跨端通信枢纽** | `ws/edge_hub.py`、`ws/web_hub.py`、`ws/envelope.py` | 契约 v2 信封校验；`EdgeHub` 管理 Future RPC 超时（Tool 默认超时 `3~15s`）与断线清理；`WebHub` 维护 128 容量有界发送队列（防慢客户端内存溢出）与 200ms 增量节流 |
| **规则与计时引擎** | `engine/focus.py`、`engine/presence.py`、`engine/state_store.py` | `FocusEngine` 采用整数微秒累计防浮点误差，支持跨本地午夜清零当日统计，重启后从 `FocusCheckpoint` 保守恢复为 `paused`；`PresenceEngine` 实现离开前设备状态快照保存与回座精准还原 |
| **多智能体协同** | `agent/voice_router.py`、`orchestrator.py`、`workspace_exec.py`、`llm.py`、`services.py`、`tools.py` | 11 条正则快速路径、LRU 限制 50 个会话 × 12 轮对话历史、OpenAI 兼容流式客户端、Bocha/内建联网搜索与内存图像分析、双层工具安全校验 |
| **虚拟仿真沙盒** | `sim/virtual_edge.py` | 内存中完整注册 6 类虚拟设备与 21 项契约工具，支持 `/api/demo/inject` 六类事件注入 |

### 4.2 Windows 边缘端子系统 (`edge/deskmate_edge/`)

- **高分屏适配**：`__main__.py` 启动首步调用 `SetProcessDpiAwareness(2)`（Per-Monitor DPI Aware），确保 150% 缩放屏幕下 `arrange_windows` 窗口分屏坐标误差 `≤ 20px`。
- **语音监听桥 (`voice_bridge.py`)**：加载 `.mi.token` 与小爱设备 ID（`f91bfdb1-8b3a-427b-8a47-ce85269c6ca1`），在线程池中以 `1.2s` 间隔轮询小米云对话记录接口，识别新增自然语言后上报 `voice.heard`。
- **硬件与桌面工具集 (`tools/device_tools.py`、`desktop_tools.py`)**：基于 `@registry.register` 装饰器自动生成 JSON Schema 供 `edge.hello` 握手上报；封装 `lamp_set`、`lamp_effect`、`plug_set`、`ac_set`、`speaker_tts`、`open_app`、`open_folder`、`arrange_windows`、`take_screenshot`、`read/write_clipboard`、`show_win_toast` 等 21 个标准工具。

### 4.3 健康算法与复盘子系统 (`backend/app/wellbeing/`)

模块通过 `create_app(wellbeing_factory=..., wellbeing_router=...)` 注入主应用，核心包含：
- `baseline.py`：近 7 天个人活跃度基准线计算；
- `fatigue.py`：5 维疲劳评分计算与 `L0~L3` 滞回状态机；
- `flow.py`：番茄钟到期心流状态评估；
- `copywriter.py`：调用 `qwen-turbo` 生成 ≤40 字结合上下文的关心话术（2 秒超时降级本地模板）；
- `report.py` & `router.py`：日/周统计聚合、AI 点评生成及 `/api/reports/*`、`/api/timeline` 路由实现。

### 4.4 前台 Web 控制台与后台管理原型设计

本阶段已完成涵盖 **前台 7 页 + 移动端（`390×844`）+ 后台管理 5 模块** 的全套高保真交互原型（[`prototype/index.html`](prototype/index.html)）及完整交互说明书（[`PROTOTYPE_SPEC.md`](PROTOTYPE_SPEC.md)）。核心代表界面如下：

![图 17 前台核心控制台原型 F-P02 我的工位](figures/proto_front_02_dashboard.png)

![图 18 前台多智能体对话与结果抽屉原型 F-P04](figures/proto_front_04_chat.png)

![图 19 后台运维总览原型 A-P01 运维与节点健康](figures/proto_admin_01_overview.png)

![图 20 后台 VoiceLog 隐私审计原型 A-P04](figures/proto_admin_04_voicelog.png)

---

## 5 接口设计（L4 契约层）

### 5.1 WebSocket 双向信封协议（契约 v2）

所有 `/ws/edge?token=<EDGE_TOKEN>` 与 `/ws/web?token=<JWT>` 均采用统一 JSON 信封：
```json
{
  "v": 2,
  "type": "event | cmd | result | ping | pong",
  "id": "uuid4-string",
  "ts": "2026-11-20T21:30:00+08:00",
  "name": "消息名，如 device.state / tool.call / state.patch",
  "payload": {}
}
```
- **保活与断线重连**：每 20 秒发送 `ping`，60 秒无任何通信判定断线；Edge 端执行 `1s → 2s → 4s → 8s → 16s → 30s` 指数退避重连。
- **错误码规范**：`BAD_ARGS`、`DEVICE_OFFLINE`、`NOT_ALLOWED`、`PERMISSION_DENIED`、`TIMEOUT`、`INTERNAL`。

### 5.2 RESTful API 与 SSE 路由规范

| 路由分组 | 方法与路径 | 核心输入 / 输出 | 鉴权与隔离 |
| :--- | :--- | :--- | :--- |
| **健康与登录** | `GET /api/health`、`POST /api/auth/login` | 健康状态 / 返回 JWT 与 `{id, username, is_demo}` | 公开（login 限流 10 次/分） |
| **状态与设备** | `GET /api/state`、`POST /api/devices/{dev}/command` | 快照 / 仅允许 `lamp`、`plug`、`ac` 写入 | Bearer JWT，demo 走 VirtualEdge |
| **工作台管理** | `GET/POST /api/workspaces`、`PUT/DELETE /api/workspaces/{id}` | `WorkspaceIn` 校验 URL 与布局 / 越权返回 404 | 按 `user_id` 严格隔离 |
| **专注会话** | `POST /api/focus/start\|stop`、`GET /api/focus/sessions` | `FocusState` / 按本地时区日期筛选会话 | 按 `user_id` 严格隔离 |
| **对话与日志** | `POST /api/chat` (SSE)、`GET /api/logs/voice` | 流式 `delta`/`tool`/`done`/`error`；最近 50 条日志 | 断开 SSE 即取消后台任务 |
| **设置与演示** | `GET/PUT /api/settings`、`POST /api/demo/inject` | 配置深合并并下发 `edge_config_update` / 6 类事件注入 | `/demo/inject` 仅允许 `is_demo=true` |
| **报告与时序** | `GET /api/reports/daily\|weekly`、`GET /api/timeline` | 日报/周报/分钟级时序曲线（未接入时返回 503） | Bearer JWT |

### 5.3 进程内模块接口规范

`IWellbeingEngine`（`backend/app/integrations.py` 与 `CONTRACTS §8`）核心签名：
- `on_minute_stats(stat: dict, current_focus: dict | None, env_temp: float) -> WellbeingAction | None`
- `check_flow_extension(focus_session_id: int) -> bool`
- `on_user_left(is_locked: bool) -> None`
- `generate_daily_report(date_str: str) -> dict`

---

## 6 数据结构与数据库设计概要

系统持久化数据由 SQLModel + SQLite 承载，清晰划分为 **v1 已实现核心域（7 张表）** 与 **v2 健康分析扩展域（5 张表）**，而实时设备态、在座态、专注倒计时及截图图像流均驻留内存 `StateStore`（计时检查点异步落库 `FocusCheckpoint`）。全部 E-R 模型、规范化关系模式、索引策略、SQLite 建表 DDL 及 SQLModel 对象关系映射细节详见配套文档 **《OK_数据库设计说明书.pdf》**。

---

## 7 系统安全、隐私、容错与运维设计

1. **三项隐私绝对红线**：
   - 彻底**不使用摄像头**，疲劳特征全部来自无侵入物理传感器与键鼠统计；
   - `InputActivityMonitor` 严禁记录按键具体字符，只上传汇总计数；
   - 截图仅在内存中经由多模态请求流转，禁止落盘、禁止进入 `VoiceLog.trace` 或长对话历史。
2. **工具调用安全围栏**：应用启动校验白名单；网址仅允许 `http://`/`https://`（禁带用户名信息）；本地路径正则校验盘符绝对路径并拒绝 `..` 父目录跳转；绝不向 LLM 暴露任意 shell 执行或文件删除工具。
3. **容错与故障隔离**：单分支/单设备故障仅记入结果列表，不阻断工作台其余动作与调度循环；网页端断线使用上次快照并禁用写入按钮，防止误操作。
4. **日志脱敏与部署安全**：`Nginx` 反代禁止将 URL query 中的 `?token=<JWT>` 原样写入公开访问日志；生产部署使用非 root Docker 容器与绑定挂载的持久卷存储 SQLite 数据库。
