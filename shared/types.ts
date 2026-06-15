export type UserRole = 'worker' | 'technician' | 'supervisor' | 'admin';

export interface User {
  id: number;
  username: string;
  realName: string;
  role: UserRole;
  avatar?: string;
  areaId?: number;
  teamId?: number;
  phone?: string;
  createdAt: string;
  districtIds?: number[];
}

export interface Team {
  id: number;
  name: string;
  supervisorId?: number;
  districtId?: number;
  memberIds?: number[];
  memberCount?: number;
}

export interface District {
  id: number;
  name: string;
  boundaryGeoJson?: any;
  greenlandCount?: number;
  totalArea?: number;
}

export interface Greenland {
  id: number;
  name: string;
  area: number;
  districtId: number;
  address: string;
  coordinates: [number, number][];
  plantIds: number[];
  standardId: number;
  managerId?: number;
  healthIndex: number;
  createdAt: string;
  districtName?: string;
  managerName?: string;
}

export type PlantCategory = 'tree' | 'shrub' | 'flower' | 'lawn';
export type WaterNeedLevel = 'low' | 'medium' | 'high';

export interface Plant {
  id: number;
  name: string;
  scientificName: string;
  category: PlantCategory;
  waterNeed: WaterNeedLevel;
  growthSeason: string;
  pestRisk: string[];
  careStandard: {
    waterFrequency: Record<string, number>;
    fertilizeMonths: number[];
    pruneMonths: number[];
  };
}

export interface CareStandard {
  id: number;
  name: string;
  description?: string;
  waterRules: {
    season: string;
    frequency: number;
    amount: string;
  }[];
  fertilizeRules: {
    months: number[];
    type: string;
    amount: string;
  }[];
  pruneRules: {
    months: number[];
    method: string;
  }[];
}

export type WorkOrderType = 'water' | 'fertilize' | 'prune' | 'pest_control';
export type WorkOrderPriority = 'low' | 'medium' | 'high';
export type WorkOrderStatus = 'pending' | 'in_progress' | 'completed' | 'escalated' | 'closed';

export interface WorkOrder {
  id: number;
  greenlandId: number;
  type: WorkOrderType;
  title: string;
  content: string;
  priority: WorkOrderPriority;
  status: WorkOrderStatus;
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
  greenlandName?: string;
  assigneeName?: string;
  teamName?: string;
}

export type PestAlertStatus =
  | 'pending_identify'
  | 'identified'
  | 'pending_approval'
  | 'in_treatment'
  | 'pending_recheck'
  | 'closed';

export type PestSeverity = 'light' | 'medium' | 'severe';
export type RecheckResult = 'effective' | 'partial' | 'ineffective';

export interface PesticideRecommendation {
  pesticide: string;
  dosage: string;
  dilution: string;
  estimatedCost: number;
}

export interface PestAIResult {
  pestName: string;
  confidence: number;
  severity: PestSeverity;
  recommended: PesticideRecommendation[];
}

export interface PestApprovalResult {
  approved: boolean;
  technicianId?: number;
  comment?: string;
  finalPlan?: any;
}

export interface PestAlert {
  id: number;
  greenlandId: number;
  reporterId: number;
  photos: string[];
  status: PestAlertStatus;
  aiResult?: PestAIResult;
  approvalResult?: PestApprovalResult;
  recheckPhotos?: string[];
  recheckResult?: RecheckResult;
  createdAt: string;
  greenlandName?: string;
  reporterName?: string;
  technicianName?: string;
}

export type DeviceType =
  | 'valve'
  | 'sprinkler'
  | 'flow_sensor'
  | 'pressure_sensor'
  | 'moisture_sensor';

export type DeviceStatus = 'online' | 'offline' | 'fault';

export interface Device {
  id: number;
  name: string;
  type: DeviceType;
  greenlandId: number;
  location: { lat: number; lng: number };
  status: DeviceStatus;
  lastMaintenance: string;
  faultRate?: number;
  greenlandName?: string;
}

export interface SensorReading {
  deviceId: number;
  timestamp: string;
  value: number;
  unit: string;
  abnormal: boolean;
  deviceName?: string;
}

export type RepairOrderStatus = 'pending' | 'assigned' | 'in_progress' | 'completed' | 'closed' | 'reassigned' | 'timeout';
export type RepairOrderPriority = 'low' | 'medium' | 'high' | 'urgent';
export type ReassignmentType = 'manual' | 'timeout';

export interface ReassignmentLog {
  id: number;
  repairOrderId: number;
  type: ReassignmentType;
  fromAssigneeId?: number;
  toAssigneeId: number;
  reason?: string;
  operatorId?: number;
  createdAt: string;
}

export interface RepairOrder {
  id: number;
  deviceId: number;
  deviceName?: string;
  faultType: string;
  description?: string;
  priority: RepairOrderPriority;
  status: RepairOrderStatus;
  assigneeId: number;
  assigneeName?: string;
  reassigned: boolean;
  reassignmentCount?: number;
  timeout?: boolean;
  createdAt: string;
  completedAt?: string;
  remark?: string;
  estimatedCost?: number;
}

export type SettlementStatus = 'draft' | 'confirmed' | 'paid';

export interface CostItem {
  id: number;
  settlementId: number;
  workOrderId?: number;
  category: string;
  amount: number;
  remark?: string;
}

export interface Settlement {
  id: number;
  month: string;
  areaId?: number;
  areaName?: string;
  totalWorkHours: number;
  laborCost: number;
  materialCost: number;
  pesticideCost: number;
  equipmentCost: number;
  policySubsidy: number;
  payableAmount: number;
  detailItems: CostItem[];
  status: SettlementStatus;
  createdAt: string;
  confirmedAt?: string;
  paidAt?: string;
}

export interface DashboardOverview {
  completionRate: number;
  avgHealthIndex: number;
  alertCount: number;
  deviceOnlineRate: number;
  totalGreenlands?: number;
  totalGreenlandArea?: number;
  totalArea?: number;
  totalPlants?: number;
  pendingWorkOrders?: number;
  todayWorkOrders?: number;
}

export interface AreaProgress {
  areaName: string;
  planned: number;
  completed: number;
  rate?: number;
}

export interface PestRankingItem {
  name: string;
  count: number;
  trend: number;
  severity?: string;
}

export interface DeviceStats {
  faultRateByType: Record<string, number>;
  abnormalList: any[];
  realtimeReadings: { time: string; flow: number; pressure: number; moisture?: number }[];
}

export interface DashboardData {
  overview: DashboardOverview;
  progressByArea: AreaProgress[];
  pestRanking: PestRankingItem[];
  deviceStats: DeviceStats;
  workOrderTrend?: { date: string; created: number; completed: number }[];
  healthDistribution?: { range: string; count: number; color: string }[];
  workOrderByType?: { name: string; value: number; color: string }[];
  lastUpdate: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface ApiResponse<T = any> {
  code: number;
  message: string;
  data?: T;
  total?: number;
}

export interface PaginatedRequest {
  page?: number;
  pageSize?: number;
  keyword?: string;
}

export interface PaginatedResponse<T> {
  list: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface HeatmapPoint {
  lat: number;
  lng: number;
  value: number;
  greenlandId?: number;
  greenlandName?: string;
}

export interface AuditLog {
  id: number;
  userId: number;
  username: string;
  action: string;
  resource: string;
  resourceId?: number;
  details?: any;
  ip?: string;
  createdAt: string;
}

export interface PermissionMatrix {
  roles: string[];
  permissions: Record<string, string[]>;
}
