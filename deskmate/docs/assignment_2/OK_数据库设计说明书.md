# OK_数据库设计说明书

## 文档控制与修订记录

| 文档编号 | `DM-DBDD-001` | 文档版本 | `V1.0` |
| :--- | :--- | :--- | :--- |
| **编制团队** | OK 团队 | **编制日期** | 2026 年 11 月 19 日 |
| **编制依据** | GB/T 8567-2006《计算机软件文档编制规范》（数据库设计说明书 DBDD） | **基线来源** | `backend/app/db.py`、`ARCHITECTURE.md` §6、`CONTRACTS.md` v2 |
| **主笔与审核** | 吴与同（持久化架构/v1 表/ORM）、何卓文（v2 健康分析表/报告口径）、赵海翔（Edge 采集字段核对） | **适用阶段** | 第二次团队作业（原型设计 + 概要设计）及后端数据迁移 |

| 版本 | 修订日期 | 修订人 | 修订内容说明 |
| :---: | :---: | :---: | :--- |
| `V0.1` | 2026-11-11 | 吴与同 | 整理 `backend/app/db.py` 中 7 张已实现核心表的物理结构与迁移机制 |
| `V0.2` | 2026-11-15 | 何卓文、吴与同 | 补齐 Wellbeing 模块 5 张时序/报告扩展表，形成 12 实体完整概念 E-R 图 |
| `V1.0` | 2026-11-19 | OK 团队全员 | 完善范式权衡分析、SQLite DDL 脚本与 SQLModel 对象关系映射（ORM）双向对照表 |

---

## 1 引言

### 1.1 编写目的

本数据库设计说明书依据国家标准 **GB/T 8567-2006《计算机软件文档编制规范》** 中《数据库设计说明书（DBDD）》的规范结构编写，全面阐述 **DeskMate（桌伴）** 系统的概念数据模型（E-R 模型）、逻辑关系模式、物理表结构与索引、**对象关系映射（ORM）** 以及安全运维设计。

为做到实事求是、不混淆代码现状与后续迭代规划，本文档明确区分：
- **v1 核心运行域（7 张实体表）**：已在 `deskmate/backend/app/db.py` 中通过 SQLModel 完整实现并随应用启动自动迁移落库；
- **v2 健康分析扩展域（5 张实体表）**：依据 `ARCHITECTURE.md` §6 与任务卡 C 规范定义，供 `backend/app/wellbeing/` 模块按显式迁移版本 `v2` 接入落库。

### 1.2 背景与数据存储范围

DeskMate 需要管理两类生命周期截然不同的数据：
1. **持久化结构化与半结构化数据**：用户账号与密码摘要、个性化规则设置、工作台配置预设、专注番茄会话历史、计时断点检查点、语音/智能体脱敏审计日志，以及分钟级键鼠统计、疲劳事件、在座变更、环境温湿度和每日 AI 复盘报告；
2. **严格禁止落盘的内存瞬态数据**：实时硬件设备快照（`StateStore`）、桌面报错截图二进制/Base64 图像流、用户键盘具体按键字符（**绝对禁止采集与存储**）以及完整的浏览器/窗口历史标题。

### 1.3 术语与缩略语定义

本文档涉及的全部数据库与软件工程缩写在此事先定义：

| 缩写 / 术语 | 英文全称 | 中文定义与在本系统中的含义 |
| :--- | :--- | :--- |
| **3NF** | Third Normal Form | 第三范式，关系数据库消除传递依赖的规范化标准 |
| **AC** | Air Conditioner | 空调设备逻辑实体名 |
| **AI** | Artificial Intelligence | 人工智能（用于每日 AI 复盘点评与智能体推理） |
| **API** | Application Programming Interface | 应用程序编程接口 |
| **CRUD** | Create, Read, Update, Delete | 增加、读取、更新、删除四类基本数据操作 |
| **DB / DBDD** | Database / Database Design Description | 数据库 / 数据库设计说明书 |
| **DBMS** | Database Management System | 数据库管理系统（本项目默认为 SQLite 3，兼容 PostgreSQL） |
| **DDL** | Data Definition Language | 数据定义语言（如 `CREATE TABLE`、`CREATE INDEX`） |
| **DML** | Data Manipulation Language | 数据操纵语言（如 `SELECT`、`INSERT`、`UPDATE`、`DELETE`） |
| **Edge** | Edge Agent | Windows 本地边缘端守护进程 |
| **ER** | Entity-Relationship | 实体-联系模型，概念结构设计核心工具 |
| **FK / PK / UK** | Foreign Key / Primary Key / Unique Key | 外键 / 主键 / 唯一键约束 |
| **GB/T** | Guobiao / Tuijian | 中华人民共和国推荐性国家标准 |
| **HTTP / WS** | Hypertext Transfer Protocol / WebSocket | 超文本传输协议 / 全双工长连接协议 |
| **IDX** | Index | 数据库普通索引或复合查询索引 |
| **ISO 8601** | International Organization for Standardization 8601 | 国际标准时间格式，本库持久化时间统一为带时区 UTC ISO 字符串 |
| **JSON** | JavaScript Object Notation | 半结构化对象交换格式（映射为 SQLAlchemy `Column(JSON)`） |
| **JWT** | JSON Web Token | 网页端接口认证令牌 |
| **LLM** | Large Language Model | 大语言模型 |
| **ORM** | Object-Relational Mapping | 对象关系映射（本项目基于 SQLModel + SQLAlchemy 实现） |
| **PBKDF2** | Password-Based Key Derivation Function 2 | 带随机盐的密钥派生哈希算法（SHA-256 迭代 260,000 次） |
| **REST** | Representational State Transfer | 表述性状态转移接口风格 |
| **SQL** | Structured Query Language | 结构化查询语言 |
| **TZ** | Time Zone | 运行时本地展示时区（默认 `Asia/Shanghai`） |
| **UTC** | Coordinated Universal Time | 协调世界时，所有时间戳落库统一转换至 UTC 基准 |
| **VirtualEdge** | Virtual Edge Simulator | 演示模式与单测使用的内存虚拟边缘环境 |
| **WAL** | Write-Ahead Logging | SQLite 预写日志模式，用于提升并发读写可靠性 |

### 1.4 参考资料

1. `deskmate/backend/app/db.py`（v1 ORM 实体与 `Database.migrate_and_seed` 源码）；
2. `deskmate/backend/app/schemas/contracts.py`（Pydantic v2 `StrictModel` 写前校验模型）；
3. `deskmate/docs/ARCHITECTURE.md`（§6 数据模型类图）；
4. `deskmate/docs/CONTRACTS.md`（契约版本 v2）；
5. GB/T 8567-2006《计算机软件文档编制规范》。

---

## 2 外部设计（DBMS 与接口规范）

### 2.1 数据库标识符与命名规范

- **数据库文件名与挂载路径**：本地与容器默认配置为 `sqlite:///./data/deskmate.db`（容器部署绑定至持久卷 `deskmate_data`）。
- **表命名规范**：SQLModel 默认以实体类名全小写作为物理表名（如 `User` → `user`、`WorkspaceProfile` → `workspaceprofile`、`FocusSession` → `focussession`），全局保持唯一且无复数后缀歧义。
- **字段命名规范**：全部数据库字段严格与 `CONTRACTS.md` 对齐，采用 `snake_case` 小写下划线命名（如 `password_hash`、`focus_seconds`、`flow_extensions`）。
- **时间存储规范**：后端所有引擎禁止直接调用无时区 `datetime.now()`，必须经由注入的 `Clock` 获取带时区 UTC 时间并序列化为 ISO 8601 字符串存储；按本地自然日查询时再按 `TZ=Asia/Shanghai` 转换切分。

### 2.2 DBMS 选型与跨库兼容性

| 运行场景 | 选型方案 | 关键配置与连接特性 |
| :--- | :--- | :--- |
| **单机 / 2C2G 容器（默认）** | **SQLite 3** | 配置 `connect_args={"check_same_thread": False}` 支持 FastAPI 异步线程池；自动化单测使用 `sqlite:///:memory:` 配合 `StaticPool` |
| **多节点扩展（预留）** | **PostgreSQL 15+** | 借助 SQLModel / SQLAlchemy 抽象引擎，`DATABASE_URL` 切换为 `postgresql+psycopg://...` 即可兼容 |

### 2.3 与应用程序的接口及显式版本迁移机制

应用程序不直接拼接裸 SQL，全部数据库访问统一经由 `app.db.Database` 实例提供的 `SQLAlchemy Engine` 与 `sqlmodel.Session` 上下文管理器完成：
1. **显式版本迁移（禁止隐式修改列）**：`schemaversion` 表记录当前库结构版本号（v1 = `1`）。服务启动执行 `migrate_and_seed(config)` 时，先检查 `SchemaVersion`：若检测到高于当前程序支持的未知版本号，服务**拒绝启动**（防止旧版镜像误写新版数据）；若未初始化则创建 v1 全量表并插入版本号 `1`。后续 v2 升级必须编写显式 `ALTER TABLE` / 建表迁移语句。
2. **租户资源强制隔离**：除 `user` 与 `schemaversion` 外，所有业务表均绑定 `user_id`；API 层通过 `owned_workspace()` 与 `WHERE user_id == current_user.id` 过滤，确保 `admin` 与 `demo` 账号数据彻底隔离。

---

## 3 概念结构设计（E-R 模型）

### 3.1 核心实体与业务域划分

系统共包含 **12 个核心概念实体**，按演进阶段划分为两大实体域：
- **v1 核心运行域（7 实体，已实现）**：`SchemaVersion`（迁移版本）、`User`（用户账号）、`UserSettings`（个性化规则配置）、`WorkspaceProfile`（工作台预设）、`FocusSession`（专注会话记录）、`FocusCheckpoint`（计时断点快照）、`VoiceLog`（语音与智能体交互日志）。
- **v2 健康分析扩展域（5 实体，待 Wellbeing 模块落库）**：`InputMinute`（每分钟键鼠节奏计数）、`FatigueEvent`（疲劳分级介入事件）、`PresenceEvent`（在座/离座状态变更）、`EnvReading`（工位温湿度采样）、`DailyReport`（AI 每日复盘报告）。

### 3.2 系统完整概念 E-R 图

![图 15 DeskMate 数据库完整概念 E-R 图（12 实体）](figures/15_db_er.svg)

### 3.3 实体间联系基数与业务约束

| 联系名称 | 参与实体与基数 | 业务语义与约束说明 |
| :--- | :--- | :--- |
| **持有配置** | `User (1) — (1) UserSettings` | 每个用户有且仅有一份规则设置 JSON，注册或种子初始化时自动创建 |
| **断点恢复** | `User (1) — (1) FocusCheckpoint` | 按 `user_id` 唯一保存当前运行态检查点，服务重启后保守恢复为 `paused` |
| **拥有工作台** | `User (1) — (N) WorkspaceProfile` | 每个用户可配置多个学习/工作台预设，默认预置 1 个“默认工作台” |
| **发起专注** | `User (1) — (N) FocusSession` | 记录用户全部历史专注会话，支持按本地自然日检索 |
| **关联工作台** | `WorkspaceProfile (0..1) — (N) FocusSession` | 会话可关联特定工作台；即使工作台日后被删除，`FocusSession.workspace_name` 仍保留历史快照 |
| **产生日志** | `User (1) — (N) VoiceLog` | 记录语音/网页对话原话、路由方式、脱敏轨迹与响应耗时，保留 30 天 |
| **触发疲劳** | `FocusSession (1) — (N) FatigueEvent` | 关联某次专注会话中触发的 `L1/L2/L3` 疲劳介入事件 |
| **采集与报告** | `User (1) — (N) InputMinute / PresenceEvent / EnvReading / DailyReport` | 所有健康采集与复盘报告均严格按 `user_id` 隔离，其中 `DailyReport` 对 `(user_id, day)` 唯一 |

---

## 4 逻辑结构设计（关系数据模型）

### 4.1 规范化关系模式清单

以下列出系统全部 12 张表的关系模式（**粗体**为主键 PK，`*` 为外键 FK，`[UK]` 为唯一键约束）：

1. **schemaversion** (**version**)
2. **user** (**id**, username `[UK]`, password_hash, is_demo)
3. **usersettings** (**user_id***, values)
4. **workspaceprofile** (**id**, user_id*, name, aliases, focus_minutes, lamp, ac, items, layout, custom_layout)
5. **focussession** (**id**, user_id*, workspace_id, workspace_name, started_at, ended_at, goal, focus_seconds, pomodoros_done, pause_count, flow_extensions, end_reason)
6. **focuscheckpoint** (**user_id**, state)
7. **voicelog** (**id**, user_id, at, text, route, trace, reply, latency_ms, ok)
8. **inputminute** *(v2)* (**id**, user_id*, minute, keys, clicks, scrolls, active_seconds, app_switches, front_process, top_category, activity_rate)
9. **fatigueevent** *(v2)* (**id**, user_id*, session_id*, at, level, score, reasons, action_taken)
10. **presenceevent** *(v2)* (**id**, user_id*, at, present, trigger)
11. **envreading** *(v2)* (**id**, user_id*, at, temperature, humidity)
12. **dailyreport** *(v2)* (**id**, user_id*, day `[UK with user_id]`, stats, ai_comment)

### 4.2 范式分析与合理反范式权衡

- **核心主表满足第三范式（3NF）**：`user`、`focussession`、`inputminute`、`fatigueevent`、`presenceevent`、`envreading` 中所有非主属性均完全函数依赖于各自单列自增主键 `id`，不存在部分依赖或传递依赖（`focussession` 中冗余保存 `workspace_name` 属于刻意快照设计，防止用户删除或改名工作台后破坏历史复盘记录的真实性）。
- **半结构化 JSON 列的工程反范式权衡**：`usersettings.values`（含 18 项嵌套阈值）、`workspaceprofile.items/aliases/lamp/ac`、`voicelog.trace` 与 `dailyreport.stats` 采用 JSON 列存储而非拆分为十余张细碎子表。此举消除了高频读取工作台和设置时的多表 `JOIN` 开销；同时通过应用层 Pydantic `StrictModel`（`extra="forbid", strict=True`）在写入前强制校验 JSON 内部结构与取值范围，兼顾结构灵活性与强类型安全。

---

## 5 物理结构设计与数据字典

### 5.1 物理表清单总览

| 序号 | 物理表名 | 对应 ORM 类 | 版本状态 | 预期增长规模 | 清理与保留策略 |
| :---: | :--- | :--- | :---: | :--- | :--- |
| 1 | `schemaversion` | `SchemaVersion` | v1 已实现 | 1 行/版本 | 永久保留 |
| 2 | `user` | `User` | v1 已实现 | 2~50 行 | 永久保留 |
| 3 | `usersettings` | `UserSettings` | v1 已实现 | 与 `user` 1:1 | 随用户保留 |
| 4 | `workspaceprofile` | `WorkspaceProfile` | v1 已实现 | 1~20 行/用户 | 用户手动 CRUD |
| 5 | `focussession` | `FocusSession` | v1 已实现 | ~5~15 行/天 | 长期保留供历史复盘 |
| 6 | `focuscheckpoint` | `FocusCheckpoint` | v1 已实现 | 1 行/用户 | 覆写更新 |
| 7 | `voicelog` | `VoiceLog` | v1 已实现 | ~50~300 行/天 | **超过 30 天自动清理** |
| 8 | `inputminute` | `InputMinuteRecord` | v2 规划 | ~300~600 行/天 | 保留 90 天（供 7 天基线与月报） |
| 9 | `fatigueevent` | `FatigueEvent` | v2 规划 | ~2~15 行/天 | 长期保留 |
| 10 | `presenceevent` | `PresenceEvent` | v2 规划 | ~10~40 行/天 | 保留 90 天 |
| 11 | `envreading` | `EnvReading` | v2 规划 | ~60~1440 行/天 | 保留 90 天 |
| 12 | `dailyreport` | `DailyReport` | v2 规划 | 1 行/天/用户 | 长期保留 |

### 5.2 全部 12 张物理表详细字段结构字典

#### 表 5-1 `schemaversion`（数据库版本表 · v1 已实现）
| 字段名 | SQLite 类型 | 兼容类型 | 约束 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `version` | `INTEGER` | `INT` | `PK, NOT NULL` | — | 当前 Schema 版本号（当前为 `1`） |

#### 表 5-2 `user`（系统用户表 · v1 已实现）
| 字段名 | SQLite 类型 | 兼容类型 | 约束 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `SERIAL` | `PK` | 自增 | 用户主键 ID |
| `username` | `VARCHAR` | `VARCHAR(80)` | `UK, IDX, NOT NULL` | — | 唯一登录名（默认预置 `admin` 与 `demo`） |
| `password_hash` | `VARCHAR` | `VARCHAR(255)` | `NOT NULL` | — | `pbkdf2_sha256$260000$<salt>$<digest>` |
| `is_demo` | `BOOLEAN` | `BOOLEAN` | `NOT NULL` | `0` | 是否演示隔离账号（仅 `true` 可调用注入接口） |

#### 表 5-3 `usersettings`（用户偏好设置表 · v1 已实现）
| 字段名 | SQLite 类型 | 兼容类型 | 约束 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `user_id` | `INTEGER` | `INT` | `PK, FK(user.id)` | — | 关联用户 ID |
| `values` | `JSON` | `JSONB` | `NOT NULL` | `DEFAULT_SETTINGS` | 含灯光预设、离座分钟阶梯、空调阈值、白名单等完整配置 |

#### 表 5-4 `workspaceprofile`（工作台配置表 · v1 已实现）
| 字段名 | SQLite 类型 | 兼容类型 | 约束 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `SERIAL` | `PK` | 自增 | 工作台 ID |
| `user_id` | `INTEGER` | `INT` | `FK(user.id), IDX, NOT NULL` | — | 所属用户 ID |
| `name` | `VARCHAR` | `VARCHAR(80)` | `NOT NULL` | — | 工作台名称（如“默认工作台”“软工大作业”） |
| `aliases` | `JSON` | `JSONB` | `NOT NULL` | `[]` | 语音模糊匹配别名数组（上限 20 项） |
| `focus_minutes` | `INTEGER` | `INT` | `NOT NULL` | `45` | 预计专注分钟数（校验范围 `1~240`） |
| `lamp` | `JSON` | `JSONB` | `NOT NULL` | `{80, 4000}` | 台灯预设 `{brightness, color_temp}` |
| `ac` | `JSON` | `JSONB` | `NOT NULL` | `{true, 26}` | 空调预设 `{auto_on, temperature}` |
| `items` | `JSON` | `JSONB` | `NOT NULL` | `[]` | 启动项列表（`vscode`/`folder`/`url`/`app`） |
| `layout` | `VARCHAR` | `VARCHAR(40)` | `NOT NULL` | `code_left_browser_right` | 窗口排布模式（含 `maximize`/`split_half`/`custom`） |
| `custom_layout` | `JSON` | `JSONB` | `NULL` | `NULL` | 当 `layout="custom"` 时必填的自定义坐标比例 |

#### 表 5-5 `focussession`（专注会话历史表 · v1 已实现）
| 字段名 | SQLite 类型 | 兼容类型 | 约束 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `SERIAL` | `PK` | 自增 | 会话记录 ID |
| `user_id` | `INTEGER` | `INT` | `FK(user.id), IDX, NOT NULL` | — | 所属用户 ID |
| `workspace_id` | `INTEGER` | `INT` | `NULL` | `NULL` | 关联工作台 ID（保留弱关联以防删除影响历史） |
| `workspace_name` | `VARCHAR` | `VARCHAR(80)` | `NOT NULL` | `"默认工作台"` | 会话开启时的工作台名称快照 |
| `started_at` | `VARCHAR` | `VARCHAR(40)` | `NOT NULL` | — | 会话开始 UTC ISO 8601 时间字符串 |
| `ended_at` | `VARCHAR` | `VARCHAR(40)` | `NULL` | `NULL` | 会话结束 UTC ISO 8601 时间（进行中为 NULL） |
| `goal` | `VARCHAR` | `VARCHAR(500)` | `NOT NULL` | `""` | 用户设定的本次专注目标 |
| `focus_seconds` | `INTEGER` | `INT` | `NOT NULL` | `0` | 有效累计专注秒数（扣除离座暂停时间） |
| `pomodoros_done` | `INTEGER` | `INT` | `NOT NULL` | `0` | 已完成的完整番茄钟个数 |
| `pause_count` | `INTEGER` | `INT` | `NOT NULL` | `0` | 离座或锁屏触发的暂停次数 |
| `flow_extensions` | `INTEGER` | `INT` | `NOT NULL` | `0` | 心流自动顺延次数（上限 `2`） |
| `end_reason` | `VARCHAR` | `VARCHAR(40)` | `NOT NULL` | `""` | 结束原因（`user` / `replaced` 等） |

#### 表 5-6 `focuscheckpoint`（计时断点恢复表 · v1 已实现）
| 字段名 | SQLite 类型 | 兼容类型 | 约束 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `user_id` | `INTEGER` | `INT` | `PK` | — | 用户主键（每用户 1 条检查点） |
| `state` | `JSON` | `JSONB` | `NOT NULL` | — | 含 `FocusState`、`_resume_phase`、`_focus_minutes`、`_day` |

#### 表 5-7 `voicelog`（语音与智能体审计日志表 · v1 已实现）
| 字段名 | SQLite 类型 | 兼容类型 | 约束 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `SERIAL` | `PK` | 自增 | 日志 ID |
| `user_id` | `INTEGER` | `INT` | `IDX, NOT NULL` | — | 所属用户 ID |
| `at` | `VARCHAR` | `VARCHAR(40)` | `NOT NULL` | — | 触发时刻 UTC ISO 8601 字符串 |
| `text` | `VARCHAR` | `TEXT` | `NOT NULL` | — | 用户输入文本（上限 4000 字） |
| `route` | `VARCHAR` | `VARCHAR(30)` | `NOT NULL` | — | 路由分支：`fast` \| `orchestrator` \| `confirmation` \| `busy` |
| `trace` | `JSON` | `JSONB` | `NOT NULL` | `[]` | 工具调用轨迹（截图/剪贴板内容已脱敏） |
| `reply` | `VARCHAR` | `TEXT` | `NOT NULL` | — | 系统返回文本 |
| `latency_ms` | `INTEGER` | `INT` | `NOT NULL` | `0` | 全链路处理耗时（毫秒） |
| `ok` | `BOOLEAN` | `BOOLEAN` | `NOT NULL` | `1` | 执行是否成功 |

#### 表 5-8 `inputminute`（每分钟键鼠节奏表 · v2 Wellbeing 扩展）
| 字段名 | SQLite 类型 | 兼容类型 | 约束 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `SERIAL` | `PK` | 自增 | 记录主键 |
| `user_id` | `INTEGER` | `INT` | `FK(user.id), IDX, NOT NULL` | — | 所属用户 ID |
| `minute` | `VARCHAR` | `VARCHAR(40)` | `IDX, NOT NULL` | — | 分钟整点 UTC ISO 时间 |
| `keys` / `clicks` / `scrolls` | `INTEGER` | `INT` | `NOT NULL` | `0` | 按键/点击/滚轮次数（**严禁存字符内容**） |
| `active_seconds` | `INTEGER` | `INT` | `NOT NULL` | `0` | 过去 60 秒内有操作秒数（`0~60`） |
| `app_switches` | `INTEGER` | `INT` | `NOT NULL` | `0` | 前台窗口切换次数 |
| `front_process` | `VARCHAR` | `VARCHAR(100)` | `NOT NULL` | `""` | 前台进程名（如 `Code.exe`） |
| `top_category` | `VARCHAR` | `VARCHAR(40)` | `NOT NULL` | `"other"` | 窗口分类：`study` \| `entertainment` \| `other` |
| `activity_rate` | `FLOAT` | `DOUBLE` | `NOT NULL` | `0.0` | 综合活跃率：`keys + 0.8*clicks + 0.5*scrolls` |

#### 表 5-9 ~ 5-12（`fatigueevent`、`presenceevent`、`envreading`、`dailyreport` · v2 Wellbeing 扩展）
| 表名 | 核心字段与类型 | 约束说明 |
| :--- | :--- | :--- |
| `fatigueevent` | `id (PK)`, `user_id (FK, IDX)`, `session_id (FK, NULL)`, `at (VARCHAR)`, `level (INT 1~3)`, `score (FLOAT 0~100)`, `reasons (JSON)`, `action_taken (VARCHAR)` | 记录 L1~L3 疲劳升级与介入动作 |
| `presenceevent` | `id (PK)`, `user_id (FK, IDX)`, `at (VARCHAR)`, `present (BOOLEAN)`, `trigger (VARCHAR: motion\|lock\|idle)` | 记录入座与离座切换触发源 |
| `envreading` | `id (PK)`, `user_id (FK, IDX)`, `at (VARCHAR)`, `temperature (FLOAT)`, `humidity (FLOAT)` | 记录工位温度（℃）与湿度（%）时序变化 |
| `dailyreport` | `id (PK)`, `user_id (FK)`, `day (DATE: YYYY-MM-DD)`, `stats (JSON)`, `ai_comment (TEXT ≤300字)` | 联合唯一约束 `UNIQUE(user_id, day)`，每日每用户 1 份 |

### 5.3 索引设计与高频查询路径

| 索引名称 | 目标表与列 | 索引类型 | 服务的业务查询或清理操作 |
| :--- | :--- | :--- | :--- |
| `ix_user_username` | `user(username)` | 唯一索引 | 登录接口按用户名毫秒级查重与鉴权 |
| `ix_workspaceprofile_user_id` | `workspaceprofile(user_id)` | 普通索引 | `Runtime.workspaces()` 按用户隔离拉取工作台列表 |
| `ix_focussession_user_id` | `focussession(user_id)` | 普通索引 | `GET /api/focus/sessions` 按用户与日期拉取历史记录 |
| `ix_voicelog_user_id` | `voicelog(user_id)` | 普通索引 | `GET /api/logs/voice` 倒序取最近 50 条语音交互日志 |
| `ix_voicelog_user_at` *(建议新增)* | `voicelog(user_id, at)` | 复合索引 | 调度器每小时执行 `WHERE user_id=? AND at < cutoff` 30 天过期清理 |
| `ix_inputminute_user_min` *(v2)* | `inputminute(user_id, minute)` | 复合索引 | 近 7 天个人中位数基线计算及 `/api/timeline` 当日曲线查询 |
| `uq_dailyreport_user_day` *(v2)* | `dailyreport(user_id, day)` | 唯一复合索引 | `GET /api/reports/daily?date=...` 幂等读写当日报告 |

### 5.4 SQLite 建表 DDL 脚本

```sql
-- =========================================================================
-- DeskMate v1 核心运行域 DDL（对应 backend/app/db.py 实际落地表结构）
-- =========================================================================
CREATE TABLE IF NOT EXISTS schemaversion (
    version INTEGER NOT NULL PRIMARY KEY
);

CREATE TABLE IF NOT EXISTS user (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username VARCHAR NOT NULL UNIQUE,
    password_hash VARCHAR NOT NULL,
    is_demo BOOLEAN NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS ix_user_username ON user (username);

CREATE TABLE IF NOT EXISTS usersettings (
    user_id INTEGER NOT NULL PRIMARY KEY,
    values JSON NOT NULL,
    FOREIGN KEY (user_id) REFERENCES user (id)
);

CREATE TABLE IF NOT EXISTS workspaceprofile (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name VARCHAR NOT NULL,
    aliases JSON NOT NULL DEFAULT '[]',
    focus_minutes INTEGER NOT NULL DEFAULT 45,
    lamp JSON NOT NULL DEFAULT '{}',
    ac JSON NOT NULL DEFAULT '{}',
    items JSON NOT NULL DEFAULT '[]',
    layout VARCHAR NOT NULL DEFAULT 'code_left_browser_right',
    custom_layout JSON,
    FOREIGN KEY (user_id) REFERENCES user (id)
);
CREATE INDEX IF NOT EXISTS ix_workspaceprofile_user_id ON workspaceprofile (user_id);

CREATE TABLE IF NOT EXISTS focussession (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    workspace_id INTEGER,
    workspace_name VARCHAR NOT NULL DEFAULT '默认工作台',
    started_at VARCHAR NOT NULL,
    ended_at VARCHAR,
    goal VARCHAR NOT NULL DEFAULT '',
    focus_seconds INTEGER NOT NULL DEFAULT 0,
    pomodoros_done INTEGER NOT NULL DEFAULT 0,
    pause_count INTEGER NOT NULL DEFAULT 0,
    flow_extensions INTEGER NOT NULL DEFAULT 0,
    end_reason VARCHAR NOT NULL DEFAULT '',
    FOREIGN KEY (user_id) REFERENCES user (id)
);
CREATE INDEX IF NOT EXISTS ix_focussession_user_id ON focussession (user_id);

CREATE TABLE IF NOT EXISTS focuscheckpoint (
    user_id INTEGER NOT NULL PRIMARY KEY,
    state JSON NOT NULL
);

CREATE TABLE IF NOT EXISTS voicelog (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    at VARCHAR NOT NULL,
    text VARCHAR NOT NULL,
    route VARCHAR NOT NULL,
    trace JSON NOT NULL DEFAULT '[]',
    reply VARCHAR NOT NULL,
    latency_ms INTEGER NOT NULL,
    ok BOOLEAN NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_voicelog_user_id ON voicelog (user_id);

-- =========================================================================
-- DeskMate v2 健康分析扩展域 DDL（供 Wellbeing 模块显式迁移使用）
-- =========================================================================
CREATE TABLE IF NOT EXISTS inputminute (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES user(id),
    minute VARCHAR NOT NULL,
    keys INTEGER NOT NULL DEFAULT 0,
    clicks INTEGER NOT NULL DEFAULT 0,
    scrolls INTEGER NOT NULL DEFAULT 0,
    active_seconds INTEGER NOT NULL DEFAULT 0,
    app_switches INTEGER NOT NULL DEFAULT 0,
    front_process VARCHAR NOT NULL DEFAULT '',
    top_category VARCHAR NOT NULL DEFAULT 'other',
    activity_rate REAL NOT NULL DEFAULT 0.0
);
CREATE INDEX IF NOT EXISTS ix_inputminute_user_min ON inputminute (user_id, minute);

CREATE TABLE IF NOT EXISTS fatigueevent (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES user(id),
    session_id INTEGER REFERENCES focussession(id),
    at VARCHAR NOT NULL,
    level INTEGER NOT NULL,
    score REAL NOT NULL,
    reasons JSON NOT NULL DEFAULT '[]',
    action_taken VARCHAR NOT NULL
);

CREATE TABLE IF NOT EXISTS presenceevent (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES user(id),
    at VARCHAR NOT NULL,
    present BOOLEAN NOT NULL,
    trigger VARCHAR NOT NULL
);

CREATE TABLE IF NOT EXISTS envreading (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES user(id),
    at VARCHAR NOT NULL,
    temperature REAL NOT NULL,
    humidity REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS dailyreport (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES user(id),
    day VARCHAR NOT NULL,
    stats JSON NOT NULL DEFAULT '{}',
    ai_comment TEXT NOT NULL DEFAULT '',
    UNIQUE (user_id, day)
);
```

### 5.5 内存非持久化运行时对象

`StateStore`（`backend/app/engine/state_store.py`）在进程内存中按用户维护：`edge_online`、`demo_mode`、`devices`（`lamp`/`plug`/`ac`/`motion`/`climate`/`speaker`）、`presence`（`PresenceState`）、`focus`（`FocusState`）、`fatigue`（`FatigueState`）与 `current_input_stats`。每次状态变更通过 `WebHub.patch()` 以 200ms 间隔向浏览器合并推送全量顶层字段。

---

## 6 对象关系映射（ORM 设计）

### 6.1 ORM 分层映射架构

系统采用 **SQLModel（基于 Pydantic v2 + SQLAlchemy 2.0）** 实现同一套声明式实体类同时承担“Python 类型标注”、“数据库表 DDL 映射”与“API 序列化/字段裁剪”。

![图 16 对象关系映射（ORM）与隐私数据分级存储架构图](figures/16_db_orm_mapping.svg)

### 6.2 实体类 ↔ 物理库表全局映射总表

| Python 实体类 | 定义位置 | 对应物理表名 | 主键映射 | 外键 / 关联关系 | API 输出裁剪规则 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `SchemaVersion` | `app/db.py` | `schemaversion` | `version: int` | 无 | 仅内部迁移使用，不暴露 API |
| `User` | `app/db.py` | `user` | `id: int \| None` | 被 `UserSettings` / `WorkspaceProfile` / `FocusSession` 引用 | `include={"id", "username", "is_demo"}`，严禁返回 `password_hash` |
| `UserSettings` | `app/db.py` | `usersettings` | `user_id: int` | `foreign_key="user.id"` | 仅返回 `row.values` 字典 |
| `WorkspaceProfile` | `app/db.py` | `workspaceprofile` | `id: int \| None` | `user_id -> user.id` | `exclude={"user_id"}` |
| `FocusSession` | `app/db.py` | `focussession` | `id: int \| None` | `user_id -> user.id`、`workspace_id` | `exclude={"user_id"}` |
| `FocusCheckpoint` | `app/db.py` | `focuscheckpoint` | `user_id: int` | 逻辑关联用户 ID | 仅 `FocusEngine` 内部断点恢复 |
| `VoiceLog` | `app/db.py` | `voicelog` | `id: int \| None` | `user_id (index=True)` | `exclude={"user_id"}` |
| `InputMinuteRecord` | `app/wellbeing/models.py` *(v2)* | `inputminute` | `id: int \| None` | `user_id -> user.id` | 聚合后经 `/api/timeline` 返回前端 |
| `FatigueEvent` | `app/wellbeing/models.py` *(v2)* | `fatigueevent` | `id: int \| None` | `user_id`、`session_id -> focussession.id` | 返回 `{at, level, score, reasons, action_taken}` |
| `PresenceEvent` | `app/wellbeing/models.py` *(v2)* | `presenceevent` | `id: int \| None` | `user_id -> user.id` | 供复盘统计离座次数 |
| `EnvReading` | `app/wellbeing/models.py` *(v2)* | `envreading` | `id: int \| None` | `user_id -> user.id` | 经 `/api/timeline` 返回温湿度曲线 |
| `DailyReport` | `app/wellbeing/models.py` *(v2)* | `dailyreport` | `id: int \| None` | `user_id -> user.id` | 返回 `{stats, ai_comment}` |

### 6.3 核心类属性 ↔ 数据库字段映射代码依据

以下映射直接对应 `deskmate/backend/app/db.py` 真实定义：
- 标量字段映射：`int | None = Field(default=None, primary_key=True)` → 自增 `INTEGER PRIMARY KEY`；`str = Field(unique=True, index=True)` → `VARCHAR UNIQUE` + 索引；
- 复杂半结构化列映射：`sa_column=Column(JSON)` 将 Python `dict[str, Any]` 与 `list[dict[str, Any]]` 自动序列化为 SQLite `JSON` 文本存储并在读取时反序列化为原生字典/列表；
- 写前强类型校验：来自 HTTP/WS 的用户输入在落库前必须先经过 `app/schemas/contracts.py` 中的 Pydantic `StrictModel`（如 `WorkspaceIn`、`Settings`、`InputMinute`）校验，确保配置阈值（如 `l1_score < l2_score < l3_score` 与 `absent_lamp_sleep_min <= absent_lamp_off_min <= absent_ac_off_min`）合法后才允许写入 `Session`。

---

## 7 数据库运用与运维设计

1. **幂等初始化与种子数据**：服务启动调用 `Database.migrate_and_seed(config)`，自动幂等检查并创建 `admin`（`is_demo=False`）与 `demo`（`is_demo=True`）两个初始用户，同步插入 `DEFAULT_SETTINGS` 与预设工作台“默认工作台”（含别名 `["软工", "软工大作业"]`）。已存在的密码与配置绝不被覆盖。
2. **认证密码与脱敏安全**：用户密码通过 `secrets.token_hex(16)` 生成 16 字节随机盐，采用 `hashlib.pbkdf2_hmac("sha256", ..., 260_000)` 存储；登录验证使用 `hmac.compare_digest` 恒时比较并配合虚拟用户恒时校验防计时侧信道枚举；`Runtime.trace()` 在持久化 `VoiceLog` 前自动将剪贴板内容和图像载荷脱敏。
3. **日志定时清理策略**：`Runtime.tick()` 每隔 3600 秒自动执行一次过期日志清理任务，删除 `VoiceLog.at < (now - session_retention_days)`（默认 30 天）的历史记录，防止单文件 SQLite 无限膨胀。
4. **备份与恢复方案**：容器环境挂载命名卷至 `/app/data`，通过 SQLite 在线备份命令 `sqlite3 deskmate.db ".backup 'deskmate_bak.db'"` 实现热备份；升级新版本前先备份库文件并核对 `schemaversion` 版本号。
