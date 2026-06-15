## 1. 架构设计

本平台采用前后端分离的全栈架构，前端React负责展示与交互，后端Express提供RESTful API服务，数据存储使用SQLite（便于本地部署演示），辅以内存缓存提升实时数据查询性能。

```mermaid
graph TD
    subgraph "前端展示层 (React 18 + TypeScript)"
        A["数据大屏 Dashboard"]
        B["绿地管理模块"]
        C["养护工单模块"]
        D["病虫害防治模块"]
        E["设备运维模块"]
        F["成本结算模块"]
        G["系统权限模块"]
    end

    subgraph "接口层 (Zustand Store + Axios)"
        H["状态管理 Store"]
        I["HTTP请求拦截器"]
        J["路由守卫与权限控制"]
    end

    subgraph "后端服务层 (Express 4 + TypeScript)"
        K["认证与权限中间件"]
        L["养护计划调度引擎"]
        M["AI识别服务接口"]
        N["告警与通知服务"]
        O["成本核算引擎"]
    end

    subgraph "数据持久层"
        P["SQLite 业务数据库"]
        Q["内存缓存(实时传感器数据)"]
        R["Mock数据源(演示)"]
    end

    subgraph "外部集成服务"
        S["天气预报API"]
        T["模拟传感器WebSocket"]
        U["AI图像识别模拟"]
    end

    A --> H & I
    B --> H & I
    C --> H & I
    D --> H & I
    E --> H & I
    F --> H & I
    G --> H & I
    
    H --> I
    I --> J
    J --> K
    
    K --> L & M & N & O
    L --> P & Q & S
    M --> P & U
    N --> P & T
    O --> P & R
    P & Q --> K
```

## 2. 技术描述

- **前端框架**：React@18.2 + TypeScript@5 + Vite@5
- **状态管理**：Zustand@4（轻量级全局状态）
- **路由方案**：React Router DOM@6
- **UI样式**：TailwindCSS@3 + PostCSS（原子化CSS）
- **图表库**：ECharts@5（热力图、柱状图、折线图、饼图、仪表盘）
- **地图组件**：Leaflet@1.9（GIS地图渲染）
- **图标库**：Lucide React（线性矢量图标）
- **UI组件**：自行封装（避免过多依赖，保持轻量）
- **初始化工具**：vite-init（react-express-ts模板）
- **后端框架**：Express@4 + TypeScript
- **数据库**：SQLite3 + better-sqlite3（本地文件数据库，零配置）
- **Mock数据**：内置Mock服务，前端可独立运行演示
- **实时通信**：setInterval轮询 + SSE模拟（演示传感器数据）
- **HTTP客户端**：Axios（统一请求拦截、错误处理）

## 3. 路由定义

| 路由路径 | 页面用途 | 可访问角色 |
|----------|----------|----------|
| `/login` | 登录页，身份认证 | 公开 |
| `/dashboard` | 首页数据大屏，全局概览与实时监测 | 全部已登录 |
| `/greenland` | 绿地资源管理，地块列表与地图视图 | 技术员/主管/管理员 |
| `/greenland/:id` | 绿地详情页，地块信息与传感器数据 | 技术员/主管/管理员 |
| `/plants` | 植物品种库与养护标准配置 | 技术员/管理员 |
| `/workorders` | 养护工单看板，任务分配与进度 | 全部已登录（护工仅看自己） |
| `/workorders/:id` | 工单详情，执行打卡与照片上传 | 全部已登录 |
| `/pest-disease` | 病虫害告警看板，五状态流转 | 护工/技术员/主管 |
| `/pest-disease/:id` | 病虫害详情，识别分析与防治审批 | 技术员/主管 |
| `/equipment` | 设备台账与实时监测面板 | 技术员/主管/管理员 |
| `/equipment/repair` | 维修工单管理与转派 | 主管/管理员 |
| `/cost` | 月度成本结算单与成本分析 | 主管/管理员 |
| `/system/users` | 用户管理与班组配置 | 管理员 |
| `/system/permissions` | 角色权限矩阵配置 | 管理员 |
| `*` | 404未找到页面 | - |

## 4. API 接口定义

### 4.1 认证与用户

```typescript
// 登录请求
interface LoginRequest {
  username: string;
  password: string;
}
interface LoginResponse {
  token: string;
  user: {
    id: number;
    username: string;
    realName: string;
    role: 'worker' | 'technician' | 'supervisor' | 'admin';
    avatar?: string;
    areaId?: number;
    teamId?: number;
  };
}

// GET /api/users?role=&areaId=  用户列表
// POST /api/users                创建用户
// PUT /api/users/:id             更新用户
// DELETE /api/users/:id          删除用户
// GET /api/users/current         当前登录用户信息
```

### 4.2 绿地与植物

```typescript
interface Greenland {
  id: number;
  name: string;
  area: number;           // 面积(平方米)
  districtId: number;     // 所属区域
  address: string;
  coordinates: [number, number][];  // 多边形坐标
  plantIds: number[];
  standardId: number;     // 养护标准ID
  managerId?: number;
  healthIndex: number;    // 0-100健康指数
  createdAt: string;
}

interface Plant {
  id: number;
  name: string;
  scientificName: string;
  category: 'tree' | 'shrub' | 'flower' | 'lawn';
  waterNeed: 'low' | 'medium' | 'high';
  growthSeason: string;
  pestRisk: string[];     // 易感病虫害
  careStandard: {
    waterFrequency: Record<string, number>;  // 季节->浇水频次
    fertilizeMonths: number[];
    pruneMonths: number[];
  };
}

// GET /api/greenlands          绿地列表（支持分页筛选）
// GET /api/greenlands/:id      绿地详情
// GET /api/greenlands/heatmap  热力图数据
// GET /api/plants              植物品种库
// GET /api/standards           养护标准配置
```

### 4.3 养护工单

```typescript
interface WorkOrder {
  id: number;
  greenlandId: number;
  type: 'water' | 'fertilize' | 'prune' | 'pest_control';
  title: string;
  content: string;
  priority: 'low' | 'medium' | 'high';
  status: 'pending' | 'in_progress' | 'completed' | 'escalated' | 'closed';
  assigneeId: number;
  teamId: number;
  planTime: string;
  deadline: string;
  actualStart?: string;
  actualEnd?: string;
  workHours?: number;
  photos?: string[];
  qrCode: string;
  escalated: boolean;
  createdAt: string;
}

// GET    /api/workorders             工单列表（按用户/班组/状态筛选）
// POST   /api/workorders/generate    触发生成计划
// POST   /api/workorders/:id/assign  分配工单
// POST   /api/workorders/:id/checkin 扫码打卡
// POST   /api/workorders/:id/complete 完成工单
// POST   /api/workorders/:id/escalate 升级工单
```

### 4.4 病虫害防治

```typescript
interface PestAlert {
  id: number;
  greenlandId: number;
  reporterId: number;
  photos: string[];
  status: 'pending_identify' | 'identified' | 'pending_approval' | 'in_treatment' | 'pending_recheck' | 'closed';
  aiResult?: {
    pestName: string;
    confidence: number;
    severity: 'light' | 'medium' | 'severe';
    recommended: {
      pesticide: string;
      dosage: string;
      dilution: string;
      estimatedCost: number;
    }[];
  };
  approvalResult?: {
    approved: boolean;
    technicianId?: number;
    comment?: string;
    finalPlan?: any;
  };
  recheckPhotos?: string[];
  recheckResult?: 'effective' | 'partial' | 'ineffective';
  createdAt: string;
}

// GET    /api/pest-alerts                    病虫害告警列表
// POST   /api/pest-alerts                    上传新告警
// POST   /api/pest-alerts/:id/identify       AI识别
// POST   /api/pest-alerts/:id/approve        审批方案
// POST   /api/pest-alerts/:id/recheck        复检确认
```

### 4.5 设备与传感器

```typescript
interface Device {
  id: number;
  name: string;
  type: 'valve' | 'sprinkler' | 'flow_sensor' | 'pressure_sensor' | 'moisture_sensor';
  greenlandId: number;
  location: { lat: number; lng: number };
  status: 'online' | 'offline' | 'fault';
  lastMaintenance: string;
  faultRate?: number;
}

interface SensorReading {
  deviceId: number;
  timestamp: string;
  value: number;       // 流量L/min / 压力MPa / 湿度%
  unit: string;
  abnormal: boolean;
}

// GET /api/devices                     设备列表
// GET /api/devices/:id/readings        实时/历史读数
// GET /api/devices/faults              故障告警列表
// GET /api/devices/repair-orders       维修工单列表
// POST /api/devices/repair-orders/:id/assign  派单/转派
```

### 4.6 成本结算

```typescript
interface MonthlySettlement {
  id: number;
  month: string;          // YYYY-MM
  areaId?: number;
  totalWorkHours: number;
  laborCost: number;
  materialCost: number;
  pesticideCost: number;
  equipmentCost: number;
  policySubsidy: number;
  payableAmount: number;
  detailItems: any[];
  status: 'draft' | 'confirmed' | 'paid';
}

// GET    /api/settlements/:month        月度结算单
// GET    /api/settlements/analysis      成本分析数据
// POST   /api/settlements/:month/confirm 确认结算
// GET    /api/settlements/export        导出Excel
```

### 4.7 大屏看板数据

```typescript
interface DashboardData {
  overview: {
    completionRate: number;     // 养护完成率
    avgHealthIndex: number;     // 平均健康指数
    alertCount: number;         // 当月告警数
    deviceOnlineRate: number;   // 设备在线率
  };
  progressByArea: { areaName: string; planned: number; completed: number }[];
  pestRanking: { name: string; count: number; trend: number }[];
  deviceStats: {
    faultRateByType: Record<string, number>;
    abnormalList: any[];
    realtimeReadings: { time: string; flow: number; pressure: number }[];
  };
  lastUpdate: string;
}

// GET /api/dashboard              全量大屏数据
// GET /api/dashboard/realtime     增量实时更新数据(每10秒)
```

## 5. 后端服务架构

```mermaid
graph LR
    subgraph "Express应用层"
        A["API路由层 Routes"]
        B["中间件层 Middleware"]
    end

    subgraph "业务逻辑层 Services"
        C["AuthService 认证服务"]
        D["WorkOrderService 工单服务"]
        E["ScheduleEngine 计划调度引擎"]
        F["PestService 病虫害服务"]
        G["DeviceService 设备服务"]
        H["CostService 成本核算"]
        I["NotificationService 通知服务"]
    end

    subgraph "数据访问层 Repositories"
        J["UserRepository"]
        K["GreenlandRepository"]
        L["WorkOrderRepository"]
        M["PestRepository"]
        N["DeviceRepository"]
        O["CostRepository"]
    end

    subgraph "基础设施"
        P["SQLiteDatabase"]
        Q["CacheManager"]
        R["MockGenerator"]
    end

    A --> B
    B --> C & D & F & G & H
    D --> E & I
    C --> J
    D --> L
    E --> K & L & J
    F --> M
    G --> N
    H --> O
    J & K & L & M & N & O --> P & Q & R
```

**分层职责**：
- **路由层**：定义REST端点、请求参数校验、响应包装
- **中间件层**：JWT认证、角色权限检查、请求日志、全局异常捕获、CORS
- **服务层**：核心业务逻辑，工单调度算法、成本计算公式、状态机流转
- **数据层**：SQL封装、事务管理、缓存读写、Mock数据生成

## 6. 数据模型

### 6.1 ER关系图

```mermaid
erDiagram
    USER ||--o{ WORK_ORDER : "负责/执行"
    USER ||--o{ PEST_ALERT : "上报/处理"
    USER ||--|| TEAM : "归属"
    TEAM ||--o{ WORK_ORDER : "分配"
    DISTRICT ||--o{ GREENLAND : "包含"
    GREENLAND ||--o{ WORK_ORDER : "产生"
    GREENLAND ||--o{ PEST_ALERT : "发生"
    GREENLAND }o--o{ PLANT : "种植"
    GREENLAND ||--o{ DEVICE : "布设"
    DEVICE ||--o{ SENSOR_READING : "产生"
    DEVICE ||--o{ REPAIR_ORDER : "触发"
    PLANT }o--|| CARE_STANDARD : "遵循"
    PEST_ALERT ||--|| PEST_APPROVAL : "审批"
    SETTLEMENT ||--o{ COST_ITEM : "明细"
    WORK_ORDER ||--o{ COST_ITEM : "关联"
    SETTLEMENT }o--|| DISTRICT : "归属"

    USER {
        int id PK
        string username
        string password_hash
        string real_name
        string role
        int team_id FK
        int district_id FK
        datetime created_at
    }

    TEAM {
        int id PK
        string name
        int supervisor_id FK
        int district_id FK
    }

    DISTRICT {
        int id PK
        string name
        string boundary_geojson
    }

    GREENLAND {
        int id PK
        string name
        float area
        int district_id FK
        string polygon_coords
        int health_index
        int standard_id FK
    }

    PLANT {
        int id PK
        string name
        string category
        string water_need_level
    }

    CARE_STANDARD {
        int id PK
        string name
        json water_rules
        json fertilize_rules
        json prune_rules
    }

    WORK_ORDER {
        int id PK
        int greenland_id FK
        string type
        string title
        string status
        int assignee_id FK
        int team_id FK
        datetime plan_time
        datetime deadline
        datetime actual_start
        datetime actual_end
        float work_hours
        boolean escalated
        string qr_code
    }

    PEST_ALERT {
        int id PK
        int greenland_id FK
        int reporter_id FK
        string photos_json
        string status
        json ai_result
        datetime created_at
    }

    PEST_APPROVAL {
        int id PK
        int alert_id FK
        int technician_id FK
        boolean approved
        string comment
        json final_plan
    }

    DEVICE {
        int id PK
        string name
        string type
        int greenland_id FK
        json location
        string status
        float fault_rate
    }

    SENSOR_READING {
        int id PK
        int device_id FK
        datetime timestamp
        float value
        string unit
        boolean abnormal
    }

    REPAIR_ORDER {
        int id PK
        int device_id FK
        string fault_type
        string priority
        string status
        int assignee_id FK
        boolean reassigned
        datetime created_at
    }

    SETTLEMENT {
        int id PK
        string month
        int district_id FK
        float labor_cost
        float material_cost
        float subsidy
        float payable
        string status
    }

    COST_ITEM {
        int id PK
        int settlement_id FK
        int work_order_id FK
        string category
        float amount
        string remark
    }
```

### 6.2 初始化数据要点

- **用户表**：预置4个角色演示账号（admin/admin, supervisor/123456, technician/123456, worker/123456）
- **区域表**：5-6个城市行政区划分，含简化GeoJSON边界
- **绿地表**：20-30块示例绿地，多边形坐标模拟
- **植物表**：30+常见园林绿化品种
- **养护标准**：按植物类别配置四季养护规则
- **设备表**：50+灌溉设备分布各绿地
- **工单表**：最近30天模拟工单数据（1000+条）
- **传感器读数**：每设备最近24小时30秒间隔模拟数据
