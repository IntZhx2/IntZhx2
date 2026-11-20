# OK第二次团队作业——原型设计+概要设计

| 作业所属课程 | [广东工业大学计算机学院 2024 级软件工程 (Class56-Grade2024-CS)](https://edu.cnblogs.com/campus/gdgy/Class56-Grade2024-CS/) |
| :--- | :--- |
| **作业要求** | [第二次团队作业（原型设计+概要设计）](https://edu.cnblogs.com/campus/gdgy/Class56-Grade2024-CS/homework/16784) |
| **作业的目标** | 完成 DeskMate 桌伴系统的前后台与硬件原型设计、自顶向下系统概要设计（UML 五大核心建模图）、数据库概念/逻辑/ORM 设计，并输出符合国标规范的《系统设计说明书》与《数据库设计说明书》 |
| **团队理解的作业目标** | 把第一次作业梳理出的三大场景和真实需求，真正落地成“界面可点、结构可查、数据可落库、接口可对齐”的工程设计蓝图：前台交互与后台运维双端补齐，UML 与数据库表结构与真实代码严格一致，为冲刺交付杀手级功能打牢根基 |
| **团队名称** | **OK** |
| **团队成员学号-名字** | **3124004113 - 赵海翔**<br>**3124004132 - 何卓文**<br>**3124004108 - 吴与同** |

---

## 一、 原型设计（40%）

### 1.1 原型设计工具、设计规范与在线预览链接

- **原型设计工具与载体**：
  - 使用 **墨刀（Modao）** 组装高保真可点击在线原型（支持外部老师与助教免登录公开预览）；
  - 同时在仓库中沉淀了零后端静态可交互高保真原型站 [`prototype/index.html`](prototype/index.html) 与全量交互规则说明书 [`PROTOTYPE_SPEC.md`](PROTOTYPE_SPEC.md)。
- **统一视觉规范**：延续 DeskMate 极简护眼设计语言——主色采用深墨绿 `#315d46`、画布暖白 `#f6f7f4`、卡片纯白 `#ffffff` 配合 `1px` 低饱和边框；倒计时统一使用等宽数字 `tabular-nums`；告警与状态信息均配备文字标签与图标，不单纯依赖颜色区分。
- **在线原型预览链接**：
  - **墨刀（Modao）公开在线预览链接**：[DeskMate 墨刀公开在线原型（#deskmate-分享）](https://modao.cc/proto/KJG9ZZpNtos1mtmId8PUBD/sharing?view_mode=read_only&screen=rbpVbTNgLXnZrU3KN)
  - **硬件原型在线说明**：见下文第 1.4 节云边硬件物理连接拓扑图与桌面硬件实拍展示。

---

### 1.2 前台应用原型展示与交互规则描述（7 个桌面页 + 1 个移动端视图）

前台原型围绕 **“进入状态 → 投入专注 → 声控获助 → 复盘调整”** 主线展开，覆盖桌面端（`1440×900`）与移动端（`390×844`）：

#### （1）`F-P01` 登录与免登录体验预览页 & `F-P02` 我的工位主控制台
![前台原型 F-P01 登录与预览页](figures/proto_front_01_login.png)

![前台原型 F-P02 我的工位主控制台](figures/proto_front_02_dashboard.png)

- **交互与文本描述**：
  - 登录页左侧展示“不使用摄像头、键鼠只计数、截图不落盘”三项隐私承诺与桌面台灯插画；右侧提供账号密码登录与「进入 demo 演示沙盒」快捷入口。
  - 主控制台采用四层信息架构：**第一视觉层**为当前工作台（名称、目标、等宽番茄倒计时、今日专注累计）与「最近执行回执」卡；**第二视觉层**为专注关怀状态条（当前疲劳等级 `L0~L3`、实时活动率与个人基线对比）；**第三视觉层**为米家台灯 1S、红外空调、智能插座 3 与温湿度计控制卡；**第四视觉层**为每分钟工作节奏折线图。
- **核心业务规则**：
  - 空调卡片强制展示 **“红外控制 · 推测状态”** 橙色标签，因小爱红外通道无物理设备回读，避免误导用户；
  - 台灯边缘硬件端色温钳位在 `2600K~5000K`（规避米家 1S MIoT 硬件越界错误，平台契约校验 `2500K~4800K`）；WebSocket 断网时保留上次快照、弹出恢复提示并禁用下发控件。

#### （2）`F-P03` 工作台配置管理页 & `F-P04` 桌伴多智能体对话页
![前台原型 F-P03 工作台配置管理](figures/proto_front_03_workspaces.png)

![前台原型 F-P04 桌伴多智能体对话与结果抽屉](figures/proto_front_04_chat.png)

- **交互与规则描述**：
  - **工作台管理**：支持配置工作台名称、语音别名（如“软工”“大作业”）、专注时长、灯光/空调预设、多类启动项（VS Code 目录、文件夹、URL、应用）及 4 种分屏布局。网址强制校验 `http(s)://`，本地路径禁止 `..` 父目录穿越。
  - **桌伴助手**：与小爱音箱共用后端多智能体引擎，采用 SSE 流式推送回复；中间嵌有**可折叠「多智能体协同轨迹」卡片**，清晰展示协调者如何委派电脑/环境子智能体调用工具；右侧抽屉实时展示完整 Markdown 报错分析与代码片段，支持一键复制与桌面剪贴板联动。轨迹落库前自动将图像 Base64 与剪贴板正文脱敏为 `[内容已省略]`。

#### （3）`F-P05` 每日复盘页、`F-P06` 演示沙盒页、`F-P07` 偏好设置页 & `F-P08` 移动端视图
![前台原型 F-P05 每日复盘与健康报告](figures/proto_front_05_reports.png)

![前台原型 F-P06 线上演示沙盒控制台](figures/proto_front_06_demo.png)

![前台原型 F-P07 偏好设置页](figures/proto_front_07_settings.png)

![前台原型 F-P08 移动端响应式工位 (390×844)](figures/proto_front_08_mobile.png)

- **交互与规则描述**：
  - **每日复盘**：按日期聚合累计专注、完成番茄、心流顺延与会话数，展示 `qwen-turbo` 生成的 ≤300 字鼓励点评与三类统计图表，支持导出 Markdown；当健康报告后端返回 `503` 时降级展示真实专注会话数据，不画虚假曲线。
  - **演示沙盒**：专为无硬件条件下助教验收设计，仅 `demo` 账号可用，内置「01 准备工作台 → 02 模拟节奏下降 → 03 查看每日复盘」三步向导，可注入入座/离座/锁屏、打字速率（`0~240/min`）、室温（`18~34℃`）及模拟小爱语音。
  - **偏好设置**：配置空调联动规则、离座阶梯时长与疲劳阈值，后端 Pydantic 强校验 `伴眠 ≤ 关灯 ≤ 关空调` 及 `L1 < L2 < L3`，保存后同步下发至在线 Edge。
  - **移动端适配**：390px 视口首屏即可完成台灯开关与空调调温，底部采用「工位 / 工作台 / 助手 / 复盘 + 更多」4+1 导航栏。

---

### 1.3 后台管理原型展示与运维规则描述（5 个管理模块）

为满足系统运维、权限审计与规则治理需要，团队在后台管理原型中设计了 5 个完整模块：

![后台原型 A-P01 运维总览与节点健康监控](figures/proto_admin_01_overview.png)

![后台原型 A-P02 用户账号与沙盒隔离治理](figures/proto_admin_02_users.png)

![后台原型 A-P03 物理设备映射与 ToolSpec 权限治理](figures/proto_admin_03_devices_tools.png)

![后台原型 A-P04 VoiceLog 隐私审计台](figures/proto_admin_04_voicelog.png)

![后台原型 A-P05 全局规则与快速路径配置中心](figures/proto_admin_05_rules.png)

- **后台交互与安全规则摘要**：
  1. **A-P01 运维总览**：实时监测后端单 Worker 容器、SQLite Schema 版本、WS 在线数、快速路径 P95 延迟（≤3000ms），以及 Windows Edge（60s 心跳超时切换模拟）、Home Assistant 与小爱语音桥的健康状态。
  2. **A-P02 账号与隔离管理**：显式区分 `admin`（现场控制）与 `demo`（强制隔离至 `VirtualEdge`），校验 PBKDF2 26 万轮盐化密码策略、HS256 JWT 签发及登录防爆破限流（60 秒/10 次触发 HTTP 429）。
  3. **A-P03 设备映射与 ToolSpec 治理**：维护逻辑设备名到 HA `entity_id` 的映射表与安全边界，列明 21 项 Edge 动态注册工具及红框警示的**高危禁用能力清单**（无任意 shell、无删文件、无摄像头）。
  4. **A-P04 VoiceLog 隐私审计**：支持按路由分支（`fast`/`orchestrator`/`confirmation`）过滤交互日志，供管理员抽检确认剪贴板与截图载荷已脱敏且 30 天自动清理生效。
  5. **A-P05 全局规则与快速路径配置**：内置「快速路径在线测试器」，输入口语即可测试命中 `CONTRACTS §7` 哪条正则（0 LLM 消耗）或转入协调者 `qwen-plus` 规划。

---

### 1.4 硬件原型连接设计与实拍展示

由于桌面智能体涉及 6 类真实物联网与桌面设备协同，下面展示团队设计的 **云边协同物理连接与通信协议拓扑图** 及 **真实宿舍/书桌硬件搭建实拍图**：

![DeskMate 硬件物理连接与云边部署拓扑图](figures/03_deployment_hw.png)

![DeskMate 书桌真实硬件搭建与 Home Assistant 接入实拍](figures/hardware_real.jpg)

> **实拍图说明**：左侧为**米家台灯 1S** 与底座上的**小米人体传感器 2**、**小爱音箱 Play 增强版（L05C，含内置蓝牙 Mesh 网关与红外发射）**；右侧 Windows 桌面运行本地 **Home Assistant**（`Xiaomi Home` 集成），屏幕中可见已成功接入并实时同步**空调（红外）、米家台灯 1S、米家智能插座 3、米家智能温湿度计 3、小米人体传感器 2、小爱音箱 Play 增强版**全部物理设备实体。

- **硬件连接与通信说明**：
  - **BLE 低功耗蓝牙传感层**：小米人体传感器 2（`lumi.motion.bmgl01`）与米家温湿度计 3（`miaomiaoce.t9`）经由**小爱音箱 Play 增强版（L05C）**内置蓝牙 Mesh 网关接入小米云，再由本地 Docker 运行的 Home Assistant（`ha_xiaomi_home` 官方集成）统一暴露状态；
  - **Wi-Fi 与红外执行层**：米家台灯 1S 与智能插座 3 通过 Wi-Fi 接受 HA REST 控制；宿舍空调无 Wi-Fi 接口，由 Edge 通过 HA `notify.xiaomi_..._execute_text_directive` 驱动小爱音箱发射 38kHz 红外指令静默控温；
  - **云边主动外连通道**：针对宿舍无公网 IP 问题，Windows Edge 主动向云端发起 `wss://.../ws/edge` 长连接，并由后台线程以 1.2s 间隔轮询小爱云端对话历史捕获语音。

---

### 1.5 本次原型设计的五大突出特点

1. **隐私原则全界面可见化**：从登录页到工位侧栏、节奏图、后台审计台，持续显式呈现“无摄像头、键鼠仅计数、轨迹自动脱敏”的工程承诺。
2. **红外空调“推测态”诚实设计**：不把单向红外发送指令伪装成传感器回读，界面固定标注“推测状态”，体现工程严谨性。
3. **多智能体协同轨迹可观测**：`F-P04` 通过折叠轨迹卡 + 右侧代码/分析抽屉，让复杂的 6 步 ReAct 推理过程变得透明、可追溯。
4. **真机与虚拟沙盒严格分离**：`F-P06` 演示沙盒与 `A-P02` 账号隔离确保助教随时可在无硬件条件下体验全流程，且零风险波及真实宿舍设备。
5. **桌面/移动端一致体验**：针对 `390×844` 手机端重排首屏快控与底部导航，方便离开书桌前随手关灯调温。

---

## 二、 概要设计（40%）

### 2.1 自顶向下系统架构设计（L1 架构层）

#### （1）功能架构思维导图
自顶向下将系统分解为 6 大主干功能域（感知、路由与规划、协同执行、无摄像头健康关怀、前台控制台、后台运维与沙盒）：

![图 1 DeskMate 功能架构思维导图](figures/01_mindmap.png)

#### （2）六层软件体系结构图
系统采用六层解耦架构，坚持**“需要可靠的地方用确定性代码（工作台并发、快速路径、疲劳打分、离座阶梯），需要理解与表达的地方用大模型（协调者意图分解、PC Agent、关心话术、日报点评）”**：

![图 2 DeskMate 系统六层总体架构图](figures/02_layered_arch.png)

---

### 2.2 系统 UML 建模设计（L2 逻辑与行为层）

严格遵循 UML 2.5 规范完成**用例图、活动图、类图、时序图、协作图（通信图）及核心状态机图**全套建模：

#### （1）UML 用例图（需求分析）
涵盖 6 类参与者（学生用户 `admin`、演示评审员 `demo`、系统管理员、Windows Edge、米家/小爱、外部 LLM/搜索），清晰划分前台业务用例区与后台运维用例区，并标明 `<<include>>` 与 `<<extend>>` 关系：

![图 4 DeskMate 系统 UML 用例图](figures/04_uml_usecase.png)

#### （2）UML 泳道活动图（业务流程）
绘制两张泳道活动图分别刻画核心主业务流：
- **图 5** 刻画语音/网页输入经 30s 确认窗口、11 条快速路径正则分流、协调者任务分解、工作台 Fork/Join 并发启动到三路归集输出的完整业务流；
- **图 6** 刻画无摄像头键鼠计数、个人基线比对、5 维疲劳分级（`L1/L2/L3`）、心流顺延（≤2 次）及锁屏/3/15/30 分钟离座节能闭环。

![图 5 UML 泳道活动图：语音与工作台/电脑助手核心流程](figures/05_uml_activity_work.png)

![图 6 UML 泳道活动图：无摄像头疲劳介入与离座节能](figures/06_uml_activity_wellbeing.png)

#### （3）UML 类图（系统静态结构）
- **图 7（后端核心类图）** 精确映射 `backend/app/` 源码结构：`Runtime` 组合 `StateStore`、`EdgeHub`、`WebHub`、`FocusEngine`、`PresenceEngine`、`VoiceRouter`、`Orchestrator`；`EdgeHub` 在离线或演示态委派 `VirtualEdge`；健康引擎通过 `WellbeingEngine` Protocol（`CONTRACTS §8` 中记为 `IWellbeingEngine`）依赖注入；
- **图 8（边缘跨平台工厂与数据实体类图）** 展示 `edge/` 通过 `PlatformBase` 抽象出 `WindowsPlatform` 与 `MockPlatform`，使边缘端单测可脱离 Windows 在 macOS/Linux 运行；右侧展示 SQLModel 数据实体层。

![图 7 后端平台核心类图](figures/07_uml_class_backend.png)

![图 8 Edge 跨平台抽象层与 SQLModel 实体类图](figures/08_uml_class_edge_orm.png)

#### （4）UML 时序图（三大核心算法模块动态交互）
- **图 9（场景 1 工作台并发与容错算法）**：`WorkspaceExecutor` 使用 `asyncio.gather` 并行派发台灯/空调与软件启动，单分支 `ToolError` 独立捕获不取消其他任务，启动完成后才调用 `arrange_windows` 分屏；
- **图 10（场景 2 ReAct 6 步规划与内存零落盘视觉分析算法）**：展示 2 秒超预期安抚播报、6 步规划上限、平台+Edge 双重 Schema 校验，以及 `analyze_screen` 中截图 Base64 用后即焚（`finally: image.clear()`）与轨迹脱敏；
- **图 11（场景 3 多维疲劳评分与心流保护算法）**：展示个人 7 天中位数基线计算、5 维加权评分、15 分钟冷却防抖、L2 闷热 30s 确认降 1℃ 空调，以及番茄钟到期调用 `check_flow_extension` 自动顺延 10 分钟逻辑。

![图 9 UML 时序图：场景 1 工作台并发与容错算法](figures/09_uml_seq_workspace.png)

![图 10 UML 时序图：场景 2 ReAct 与内存截图分析算法](figures/10_uml_seq_react_vl.png)

![图 11 UML 时序图：场景 3 多维疲劳检测与心流顺延算法](figures/11_uml_seq_fatigue_flow.png)

#### （5）UML 协作图 / 通信图（对象协作与层次编号消息传递）
- **图 12** 展示多智能体调度拓扑中，`:EdgeWsClient`、`:Runtime`、`:VoiceRouter`、`:Orchestrator`、`:WorkspaceExecutor`、`:LLMClient`、`:EdgeHub`、`:WebHub` 与 `:Database` 之间带层次编号（`1 → 1.1 → 1.2 → 1.2.1 → 1.2.3 → 1.4 → 2`）的消息传递；
- **图 13** 展示离座感知与级联恢复中，`:InputActivityMonitor`、`:Runtime`、`:PresenceEngine`、`:FocusEngine` 与 `:IWellbeingEngine` 之间的协作关系。

![图 12 UML 协作图 A：多智能体调度与跨端消息交互](figures/12_uml_collab_agent.png)

![图 13 UML 协作图 B：在座感知、健康判定与级联节能](figures/13_uml_collab_presence.png)

#### （6）核心状态机全景图
汇总专注会话（`idle`/`focusing`/`short_break`/`paused`）、疲劳滞回防抖（`L0~L3`）与离座节能阶梯三套核心状态转换约束：

![图 14 核心业务状态机全景图](figures/14_uml_state_machines.png)

---

### 2.3 数据库设计（概念 E-R、关系模型与 ORM 映射）

#### （1）数据库概念 E-R 图（12 实体）
清晰划分 **v1 已在 `backend/app/db.py` 落地实现的 7 张核心表** 与 **v2 Wellbeing 健康分析模块规划的 5 张扩展表**，标注主码（PK）、外码（FK）、唯一码（UK）及联系基数：

![图 15 DeskMate 数据库完整概念 E-R 图（12 实体）](figures/15_db_er.png)

#### （2）规范化关系数据模型
1. **v1 核心运行域（7 表）**：
   - `schemaversion`(**version**)
   - `user`(**id**, username `[UK]`, password_hash, is_demo)
   - `usersettings`(**user_id***, values)
   - `workspaceprofile`(**id**, user_id*, name, aliases, focus_minutes, lamp, ac, items, layout, custom_layout)
   - `focussession`(**id**, user_id*, workspace_id, workspace_name, started_at, ended_at, goal, focus_seconds, pomodoros_done, pause_count, flow_extensions, end_reason)
   - `focuscheckpoint`(**user_id**, state)
   - `voicelog`(**id**, user_id, at, text, route, trace, reply, latency_ms, ok)
2. **v2 健康分析域（5 表）**：
   - `inputminute`(**id**, user_id*, minute, keys, clicks, scrolls, active_seconds, app_switches, front_process, top_category, activity_rate)
   - `fatigueevent`(**id**, user_id*, session_id*, at, level, score, reasons, action_taken)
   - `presenceevent`(**id**, user_id*, at, present, trigger)
   - `envreading`(**id**, user_id*, at, temperature, humidity)
   - `dailyreport`(**id**, user_id*, day `[UK with user_id]`, stats, ai_comment)

#### （3）对象关系映射（ORM 三层映射架构与核心对照）

![图 16 对象关系映射（ORM）与隐私数据分级存储架构图](figures/16_db_orm_mapping.png)

| Python SQLModel 类 | 物理库表名 | 关键属性 ↔ 字段与序列化映射说明 |
| :--- | :--- | :--- |
| `SchemaVersion` | `schemaversion` | `version: int` (PK)，防止程序降级误写高版本库文件 |
| `User` | `user` | `username: str` (`unique=True, index=True`)；API 响应仅保留 `{id, username, is_demo}`，剔除 `password_hash` |
| `UserSettings` | `usersettings` | `user_id` 既是 PK 又是 FK(`user.id`)；`values: dict` 经 `sa_column=Column(JSON)` 映射，写前经 Pydantic `Settings` 强校验 |
| `WorkspaceProfile` | `workspaceprofile` | `aliases`/`lamp`/`ac`/`items`/`custom_layout` 采用 `Column(JSON)` 消除多表 Join；响应裁剪 `exclude={"user_id"}` |
| `FocusSession` | `focussession` | `started_at`/`ended_at` 存 UTC ISO 8601 字符串；`focus_seconds` 按微秒累计整秒落库；冗余 `workspace_name` 防删工作台丢历史 |
| `FocusCheckpoint` | `focuscheckpoint` | `state: dict` 保存运行阶段与 `_resume_phase`，服务重启后保守恢复为 `paused` |
| `VoiceLog` | `voicelog` | `trace: list[dict]` 经 `Runtime.trace()` 脱敏后入 JSON 列；调度器每小时自动清理超过 30 天记录 |
| `InputMinuteRecord` *(v2)* | `inputminute` | 仅存计数与分类，禁止按键明文；复合索引 `(user_id, minute)` 加速 7 天个人基线查询 |
| `FatigueEvent` / `DailyReport` *(v2)* | `fatigueevent` / `dailyreport` | `reasons`/`stats` 为 JSON 列；`dailyreport` 建 `(user_id, day)` 联合唯一索引 |

> 完整建表 SQLite DDL、索引分析及字段字典详见附件文档 **`OK_数据库设计说明书.pdf`**。

---

## 三、 团队协作记录（20%）

### 3.1 团队项目预期开发计划时间安排表（具体到每周）

项目总周期为 8 周（`2026-10-26 ~ 2026-12-20`），每周安排与里程碑产出如下：

| 周次 | 日期范围 | 核心阶段 | 每周核心任务 | 关键里程碑（Milestone） | 预期交付产出物 |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **第 1 周** | 10/26 ~ 11/01 | 选题与探针验证 | 确立 DeskMate 选题、发起学习痛点调研问卷、打通 HA 与小爱云端语音/红外控制探针 | `M1` 硬件技术可行性探针跑通 | 问卷数据（19 份）、`entities.md`、`edge/spikes/` 验证脚本 |
| **第 2 周** | 11/02 ~ 11/08 | 需求分析与骨架搭建 | 编写 PRD/ARCH/CONTRACTS v2 契约、完成第一次作业博客与国标 SRS 草稿、搭建前后端与 Edge 基础骨架 | `M2` 首次团队作业交付与核心骨架立项 | `BLOG.md`、`DeskMate_SRS_B.pdf`、前后端/Edge 初始化工程 |
| **第 3 周** | 11/09 ~ 11/15 | 原型设计 + 概要设计（上） | 完成后台管理原型设计与前台规范复核、梳理 UML 用例/活动/类/时序/协作图、完成 12 表数据库 E-R 与 ORM 设计 | `M3` 系统架构与数据库基线冻结 | 16 张高清设计图集、前后台原型雏形、E-R 与关系模型 |
| **第 4 周** | 11/16 ~ 11/22 | 原型设计 + 概要设计（下） | 组装墨刀公开原型、精修并导出国标《系统设计说明书》与《数据库设计说明书》PDF、发布第二次团队博客 | `M4` 第二次团队作业完整交付 | `OK_系统设计说明书.pdf`、`OK_数据库设计说明书.pdf`、墨刀原型、博客 |
| **第 5 周** | 11/23 ~ 11/29 | 核心场景冲刺（Sprint 2 上） | 联调场景 1 工作台并发与 Windows 150% DPI 分屏；实现 `app/wellbeing/` 个人基线与 5 维疲劳评分引擎（C-11） | `M5` 场景 1 真机闭环 & 疲劳引擎上线 | `wellbeing/baseline.py`、`fatigue.py`、`flow.py` 及单测 |
| **第 6 周** | 11/30 ~ 12/06 | 核心场景冲刺（Sprint 2 下） | 联调场景 2 截图 VL 分析与剪贴板写入；上线 AI 日报与时序后端路由（C-15）；完成场景 3 全链路端到端联动 | `M6` 三大杀手级场景全链路贯通 | `wellbeing/report.py`、`router.py`、前后端完整联调 |
| **第 7 周** | 12/07 ~ 12/13 | 部署上线与稳定性压测 | 云服务器 Docker + Nginx HTTPS/WSS 上线部署；执行 PRD 附录 A 10 组语音指令（每组 10 次）实测与延迟统计 | `M7` 公网演示环境就绪 & 验收测试达标 | 生产环境上线 URL、100 次语音指令实测验收报告 |
| **第 8 周** | 12/14 ~ 12/20 | P1 润色与最终答辩交付 | 视进度补全 P1 体验项（收工模式/工作台记忆）、录制真机一镜到底演示视频、编写最终测试报告与答辩 PPT | `M8` 课程最终验收答辩完成 | 真机演示视频、项目总结报告、终版答辩 PPT |

### 3.2 团队项目预期开发计划分工安排表（具体到每人）

| 成员姓名 | 学号 | 团队角色 | 代码目录所有权 | 负责的详细开发与设计模块 |
| :--- | :---: | :--- | :--- | :--- |
| **赵海翔** | 3124004113 | **硬件与 Windows 边缘端开发** | `deskmate/edge/`<br>`deskmate/docs/hardware/` | 1. 本地 Docker 部署 Home Assistant 与 `ha_xiaomi_home` 接入 5 类物理设备；<br>2. 研发 `VoiceBridge`（小爱 1.2s 对话轮询）与红外空调静默控制工具；<br>3. 研发 Windows 边缘守护进程：DPI 感知、桌面分屏编排、`mss` 截图压缩、剪贴板交互、`pynput` 无字符键鼠计数监听器及 `platform_mock` 跨平台测试层；<br>4. 统筹团队进度、硬件连接拓扑设计与真机联调录制。 |
| **何卓文** | 3124004132 | **前端交互与健康算法（Wellbeing）开发** | `deskmate/frontend/`<br>`deskmate/backend/app/wellbeing/` | 1. 负责 Vue 3 + TS 前台控制台 7 大视图与移动端响应式界面开发；<br>2. 负责墨刀高保真原型设计与前后台交互/规则标注规范编写；<br>3. 研发 `WellbeingEngine` 核心算法（C-11）：7 天个人基线、5 维疲劳评分状态机、心流保护顺延逻辑与 `qwen-turbo` 关心话术；<br>4. 研发每日/周复盘统计聚合与 `/api/reports/*`、`/api/timeline` 路由（C-15）。 |
| **吴与同** | 3124004108 | **后端平台与多智能体架构开发** | `deskmate/backend/`（除 `wellbeing/`）<br>`deskmate/deploy/` | 1. 负责 FastAPI 工程骨架、SQLModel 数据库设计（7 张核心表）、显式迁移与 JWT/PBKDF2 安全鉴权（B-01）；<br>2. 研发 `/ws/edge` 与 `/ws/web` 双向 WebSocket Hub 与 `VirtualEdge` 虚拟沙盒（B-02/B-03）；<br>3. 研发 `VoiceRouter` 11 条快速路径、`Orchestrator` 多智能体调度、`WorkspaceExecutor` 并发执行器与 `Focus/Presence` 引擎（B-04~B-06）；<br>4. 负责云端 Docker + Nginx 容器化部署与《系统/数据库设计说明书》核心建模主笔。 |

### 3.3 本次作业团队协作过程记录与项目管理实践

- **项目管理平台与契约驱动协作**：
  - 团队采用 **GitHub 团队仓库 + 任务卡看板（[`docs/tasks/`](https://github.com/IntZhx2/IntZhx2/tree/main/deskmate/docs/tasks)）+ 唯一接口真相源（[`docs/CONTRACTS.md`](https://github.com/IntZhx2/IntZhx2/blob/main/deskmate/docs/CONTRACTS.md)）** 进行异步协同管理：所有跨端协议字段、WebSocket 信封与数据库模型均先在契约文档冻结，确保 A/B/C 三端并行推进零接口冲突。
- **本次作业阶段性协作流水记录（2026-11-09 ~ 2026-11-20）**：
  1. **11/09 ~ 11/12（建模基线对齐）**：吴与同在确认 `backend/app/` 与 `db.py` 源码后构建矢量绘图组件库（`cb17de2`），并与赵海翔核对 `entities.md` / `devices.yaml` 物理映射参数；
  2. **11/13 ~ 11/16（设计图纸与原型并行制作）**：吴与同完成架构图、UML 五大核心图及 12 实体 E-R/ORM 图（`ef1f121`、`6d664d7`）；何卓文同步补齐后台 5 模块与前台 8 视图高保真交互原型（`d073bed`、`355d22c`）并组装墨刀公开预览版；赵海翔绘制并核验云边物理部署拓扑图（`f22b612`）；
  3. **11/17 ~ 11/20（国标文档编审与交叉验收）**：吴与同主笔完成两份符合 GB/T 8567-2006 的设计说明书定稿（`def5d1c`、`474d3f8`）；赵海翔编写自动化渲染脚本（`8d6900f`）统一导出高清图集与正式 PDF，全员完成图文交叉核对、原型界面走查与博客汇总发布。
- **团队成员协同合影与环境基线**：团队线下分工讨论合影已在[第一次团队作业博客](../../BLOG.md)展示；本次硬件探针与跨平台代码均已在仓库 `deskmate/` 中留痕可查。

### 3.4 GitHub 团队全员贡献记录

截至当前基线，团队仓库中三位成员均有持续、真实的工程提交记录（基于 `git log` 统计，涵盖 `deskmate/` 全部后端、边缘端、前端与文档交付）：

| 成员姓名 | Git 提交作者名 | 代表性提交（Commit Hash & 说明） | 贡献覆盖范围 |
| :--- | :--- | :--- | :--- |
| **赵海翔** | `IntZhx2` / `Zhao Haixiang` | **第一阶段**：`0ddce84` 初始化分工、`eb969cc`~`88e0d25` 硬件探针与 Edge 守护进程、`84e3f8f`/`9632b85` 启动脚本与调研图表<br>**本次作业**：`f22b612` 硬件物理拓扑图、`8d6900f` 文档编译管线与双 PDF 导出、团队博客与索引统筹 | Edge 边缘端全套源码、硬件连接拓扑、文档构建管线与团队博客 |
| **何卓文** | `reminderxxx` / `Traewen Ho` | **第一阶段**：`6d48a83` 交付 DeskMate v2 工作台与在线演示（含 `frontend/` 7 视图与 29 项单测）<br>**本次作业**：`d073bed` 前台/移动端/后台高保真原型、`355d22c` 原型交互说明书与 13 张高清截图 | Vue 3 前台源码、墨刀在线原型、高保真交互原型与规则说明书 |
| **吴与同** | `FLC-niko` / `halo` / `吴与同` | **第一阶段**：`7aaf318`~`9be66ef` 后端鉴权、WebSocket Hub、多智能体编排、Docker 部署与 SRS（B-00~B-07）<br>**本次作业**：`cb17de2` 矢量绘图组件库、`ef1f121`/`6d664d7` 架构/UML/ER/ORM 图集、`def5d1c`《系统设计说明书》、`474d3f8`《数据库设计说明书》 | FastAPI 后端引擎、全套 UML/数据库建模与两份国标设计说明书主笔 |

---

## 四、 团队仓库与核心文档下载链接

| 资源名称 | GitHub 仓库链接 / 路径 | 云盘备用下载 / 在线预览链接 |
| :--- | :--- | :--- |
| **GitHub 团队仓库** | [https://github.com/IntZhx2/IntZhx2/tree/main/deskmate](https://github.com/IntZhx2/IntZhx2/tree/main/deskmate) | — |
| **《OK_系统设计说明书.pdf》** | [deskmate/OK_系统设计说明书.pdf](https://github.com/IntZhx2/IntZhx2/blob/main/deskmate/OK_%E7%B3%BB%E7%BB%9F%E8%AE%BE%E8%AE%A1%E8%AF%B4%E6%98%8E%E4%B9%A6.pdf) | [蓝奏云下载（提取码：6eil）](https://wwbuw.lanzoue.com/b01i612g1c) |
| **《OK_数据库设计说明书.pdf》** | [deskmate/OK_数据库设计说明书.pdf](https://github.com/IntZhx2/IntZhx2/blob/main/deskmate/OK_%E6%95%B0%E6%8D%AE%E5%BA%93%E8%AE%BE%E8%AE%A1%E8%AF%B4%E6%98%8E%E4%B9%A6.pdf) | [蓝奏云下载（提取码：6eil）](https://wwbuw.lanzoue.com/b01i612g1c) |
| **原型在线预览链接（墨刀）** | [deskmate/docs/assignment_2/prototype/index.html](https://github.com/IntZhx2/IntZhx2/blob/main/deskmate/docs/assignment_2/prototype/index.html)（高保真源码） | [DeskMate 墨刀在线预览（只读分享）](https://modao.cc/proto/KJG9ZZpNtos1mtmId8PUBD/sharing?view_mode=read_only&screen=rbpVbTNgLXnZrU3KN) |
