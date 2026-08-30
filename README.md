# DPI Packet Analyzer（全栈版）

基于 **NestJS + React + MySQL** 的轻量级深度包检测（DPI）引擎，支持上传 PCAP 抓包文件、应用流量识别（YouTube / Google / TikTok 等 16+ 种）、规则拦截，并将分析报告与规则持久化到 MySQL，提供可视化前端。

本项目在本人此前发布的 Python 单体版 [`packet-analyzer-python`](https://github.com/Mu880/packet-analyzer-python) 基础上，重构为前后端分离的全栈应用：DPI 协议栈解析核心逻辑保留并移植到 Node.js（纯 Buffer 手写，零第三方抓包依赖），后端改用 NestJS，新增 MySQL 持久化层与 React 可视化前端。

- 在线演示：https://improved-garbanzo-kkkk-82fd.vercel.app
- 代码仓库：https://github.com/Mu880/improved-garbanzo

## 技术栈

| 层 | 技术 | 说明 |
|---|---|---|
| 前端 | React 18 + Vite + TypeScript | 函数组件 + Hooks |
| UI / 图表 | Ant Design 5 + Recharts | 上传、表格、饼图 |
| 数据请求 | Axios + TanStack React Query | 缓存与失效 |
| 路由 | React Router 6 | SPA 路由 |
| 后端 | NestJS 10 + TypeScript | 模块化、装饰器风格 |
| ORM | TypeORM | 实体 / 迁移 / 关系 |
| 数据库 | MySQL 8 | 规则与报告持久化 |
| 部署 | Docker Compose / Vercel / Render | 本地一键与云端 |

## 架构

```
┌───────────────────────────────┐
│   React + Vite 前端 (web/)    │  上传 / 报告可视化 / 规则CRUD / 历史
│   AntD · Recharts · ReactQuery │
└───────────────┬───────────────┘
                │ HTTP /api/dpi/*
┌───────────────▼───────────────┐
│      NestJS 后端 (server/)     │
│  AnalyzerModule · RulesModule  │
│       ReportsModule            │
├───────────────┬───────────────┤
│  手写 PCAP 解析  │  TypeORM 仓库  │
│  pcap-reader.ts │  rule/report  │
│  Ethernet/IP/   │   entity      │
│  TCP/UDP/TLS-SNI│               │
├───────────────┴───────────────┤
│            MySQL 8             │
│  rules · reports · blocked_flows │
└───────────────────────────────┘
```

## 核心功能

- **PCAP 文件解析**：纯 Node.js Buffer 手写，支持经典 PCAP（含大小端、纳秒精度）与 PCAP-NG（SHB / IDB / EPB / SPB），不依赖 tshark / libpcap / dpkt 等外部工具。
- **协议栈解析**：Ethernet II（含 802.1Q VLAN）→ IPv4 / IPv6 → TCP / UDP → 载荷。
- **TLS SNI 裸解析**：直接从 TLS ClientHello 字节布局定位 ServerName 扩展，不依赖 SSL 库。
- **HTTP Host 提取**：从 HTTP 请求头按行匹配 Host。
- **应用分类引擎**：基于 SNI / Host 域名关键字匹配 16+ 种应用，端口兜底 HTTP / HTTPS / DNS。
- **五元组流追踪**：按 (源IP, 源端口, 目的IP, 目的端口, 协议) 聚合，统计每条流的包数与字节。
- **规则拦截系统**：IP / 应用 / 域名关键字三类黑名单，支持持久化与一次性规则合并。
- **报告持久化**：分析结果落库 MySQL，支持历史报告列表、详情查看、删除。
- **可视化前端**：上传拖拽、统计卡片、应用分布饼图、SNI 列表、被拦截流表格、规则分卡管理。

## 项目结构

```
packet-analyzer/
├── docker-compose.yml          # 本地一键启动 mysql + server + web
├── render.yaml                 # Render 后端 + MySQL 部署蓝图
├── server/                     # NestJS 后端
│   ├── src/
│   │   ├── main.ts             # 应用入口（CORS / ValidationPipe）
│   │   ├── app.module.ts
│   │   ├── app.controller.ts   # GET /api/health
│   │   ├── pcap/               # 手写 PCAP 协议栈解析（移植自 parser.py）
│   │   │   ├── pcap-reader.ts  # readPackets + parseEthernet
│   │   │   ├── tls-sni.ts      # TLS ClientHello SNI 裸解析
│   │   │   └── http-host.ts
│   │   ├── common/             # AppType 枚举 + 数据模型
│   │   ├── analyzer/           # DPI 分析引擎（移植自 analyzer.py）
│   │   │   ├── analyzer.service.ts  # 流聚合 + 应用分类 + 报告生成
│   │   │   └── rules-snapshot.ts
│   │   ├── database/           # TypeORM MySQL 配置
│   │   ├── rules/              # 规则模块（entity / service / controller / dto）
│   │   └── reports/            # 报告模块（持久化 + 历史查询）
│   ├── Dockerfile
│   └── .env.example
└── web/                        # React + Vite 前端
    ├── src/
    │   ├── main.tsx
    │   ├── App.tsx              # 布局 + 路由
    │   ├── api/                # axios 封装 + DPI 接口
    │   ├── components/         # ReportView / AppBreakdownChart
    │   ├── pages/              # HomePage / ReportsPage / ReportDetailPage / RulesPage
    │   └── types.ts
    ├── Dockerfile              # 构建后用 nginx 托管并反代 /api
    ├── nginx.conf
    └── vercel.json
```

## 快速开始

### 方式一：Docker Compose 一键启动（推荐）

```bash
git clone <your-repo-url>
cd packet-analyzer
docker compose up --build
```

启动后访问：

- 前端：<http://localhost:8080>
- 后端健康检查：<http://localhost:4000/api/health>

### 方式二：本地开发模式

```bash
# 1. 启动 MySQL（可用 docker-compose 只起 mysql，或本地实例）
docker compose up -d mysql

# 2. 启动后端
cd server
cp .env.example .env
npm install
npm run start:dev    # http://localhost:4000

# 3. 启动前端
cd ../web
npm install
npm run dev          # http://localhost:5173，/api 自动代理到 4000
```

### 获取示例 PCAP 文件

可使用 Wireshark 自行抓包，或下载公开样本：

- Wireshark Sample Captures：<https://wiki.wireshark.org/SampleCaptures>
- 推荐带 TLS 流量的样本（如 ` tls-handshake.pcap`）以触发 SNI 识别。

## API 接口

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/health` | 健康检查 |
| POST | `/api/dpi/analyze` | 上传 PCAP 并分析（query: `blockApps` / `blockIps` / `blockDomains`，结果落库） |
| GET | `/api/dpi/reports` | 历史报告列表（`limit` / `offset` 分页） |
| GET | `/api/dpi/reports/:id` | 报告详情（含被拦截流） |
| DELETE | `/api/dpi/reports/:id` | 删除报告 |
| GET | `/api/dpi/rules` | 查询全部规则（带 id） |
| POST | `/api/dpi/rules/ip` | 添加 IP 黑名单 |
| POST | `/api/dpi/rules/app` | 添加应用黑名单 |
| POST | `/api/dpi/rules/domain` | 添加域名关键字黑名单 |
| DELETE | `/api/dpi/rules/:id` | 删除单条规则 |
| DELETE | `/api/dpi/rules` | 清空全部规则 |

### 使用示例

```bash
# 健康检查
curl http://localhost:4000/api/health

# 上传并分析（可选一次性拦截规则）
curl -X POST "http://localhost:4000/api/dpi/analyze?blockApps=YOUTUBE&blockApps=TIKTOK" \
  -F "file=@capture.pcap"

# 查看历史报告
curl http://localhost:4000/api/dpi/reports

# 添加持久化域名规则
curl -X POST http://localhost:4000/api/dpi/rules/domain \
  -H "Content-Type: application/json" \
  -d '{"value":"facebook"}'
```

## 数据库设计

- **rules**(id, rule_type ENUM, value, created_at)：拦截规则，`(rule_type, value)` 唯一。
- **reports**(id, filename, total_packets, tcp_packets, udp_packets, total_bytes, forwarded, dropped, app_breakdown JSON, detected_snis JSON, warnings JSON, created_at)：分析报告主表。
- **blocked_flows**(id, report_id FK, flow, reason, packets)：被拦截流明细，级联删除。

## 部署

### 前端 → Vercel

1. 在 Vercel 导入仓库，Root Directory 设为 `web`（或使用根目录 `vercel.json` 配置）。
2. 环境变量 `VITE_API_BASE` 设为部署后的后端地址（如 `https://packet-analyzer-server.onrender.com`）。
3. 部署后获得前端域名，回填到后端 `CORS_ORIGIN`。

### 后端 + MySQL → Render

1. 在 Render 新建 Blueprint，选择仓库与本仓库根目录的 `render.yaml`。
2. Render 会自动创建 MySQL 并部署后端，环境变量自动注入。
3. 把第 1 步获得的后端地址填入 Vercel 的 `VITE_API_BASE`，把 Vercel 前端域名填入后端 `CORS_ORIGIN`。

## 与原 Python 项目的关系

| 维度 | 原 Python 版 | 本全栈版 |
|---|---|---|
| 语言 / 框架 | Python + FastAPI | TypeScript + NestJS |
| 前端 | 无 | React + Vite + AntD |
| 数据库 | 无（内存） | MySQL（规则与报告持久化） |
| PCAP 解析 | dpkt 库 | 纯 Buffer 手写 |
| 规则 | 内存 set，每次分析清空 | MySQL 持久化 + 一次性规则合并 |
| 报告 | 仅返回不存储 | 落库 + 历史查询 + 删除 |

DPI 核心算法（流聚合、应用分类、SNI/Host 提取、规则匹配）逻辑一致，均由本人实现并跨语言移植。

## 本人贡献

本项目为**个人独立完成**：

- **前端**：React + Vite + TypeScript 全部页面与组件（上传、报告可视化、历史列表、规则 CRUD），axios + React Query 数据层，AntD / Recharts 集成。
- **Node.js 后端**：NestJS 模块化架构（Analyzer / Rules / Reports），REST 接口设计，ValidationPipe 全局校验，CORS 与文件上传中间件。
- **PCAP 协议栈解析**：用 Node.js Buffer 手写 PCAP / PCAP-NG / Ethernet / IPv4 / IPv6 / TCP / UDP / TLS-SNI 解析，零第三方抓包依赖。
- **数据库**：MySQL 三表设计，TypeORM 实体 / 关系 / 级联删除，规则唯一约束，报告 JSON 列存储。
- **部署**：Docker Compose 一键编排，Vercel 前端 + Render 后端蓝图。

## License

MIT
