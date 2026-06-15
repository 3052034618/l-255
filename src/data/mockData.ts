export interface User {
  id: number;
  username: string;
  realName: string;
  role: 'worker' | 'technician' | 'supervisor' | 'admin';
  avatar?: string;
  areaId?: number;
  teamId?: number;
  phone?: string;
  districtIds?: number[];
}

export interface Team {
  id: number;
  name: string;
  supervisorId: number;
  districtId: number;
  memberIds: number[];
}

export interface District {
  id: number;
  name: string;
  boundaryGeoJson: { type: string; coordinates: [number, number][][] };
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
}

export interface Plant {
  id: number;
  name: string;
  scientificName: string;
  category: 'tree' | 'shrub' | 'flower' | 'lawn';
  waterNeed: 'low' | 'medium' | 'high';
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
  level: 'basic' | 'standard' | 'premium' | 'elite';
  waterRules: { season: string; frequency: number; description: string }[];
  fertilizeRules: { months: number[]; type: string; dosage: string }[];
  pruneRules: { months: number[]; method: string; description: string }[];
}

export interface WorkOrder {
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

export interface PestAlert {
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

export interface Device {
  id: number;
  name: string;
  type: 'valve' | 'sprinkler' | 'flow_sensor' | 'pressure_sensor' | 'moisture_sensor';
  greenlandId: number;
  location: { lat: number; lng: number };
  status: 'online' | 'offline' | 'fault';
  lastMaintenance: string;
  faultRate: number;
  installDate: string;
}

export interface SensorReading {
  id: number;
  deviceId: number;
  timestamp: string;
  value: number;
  unit: string;
  abnormal: boolean;
}

export interface RepairOrder {
  id: number;
  deviceId: number;
  faultType: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'pending' | 'assigned' | 'in_progress' | 'completed' | 'closed';
  assigneeId: number;
  reassigned: boolean;
  createdAt: string;
  completedAt?: string;
  description: string;
  estimatedCost?: number;
}

export interface DashboardData {
  overview: {
    completionRate: number;
    avgHealthIndex: number;
    alertCount: number;
    deviceOnlineRate: number;
    totalGreenlandArea: number;
    totalPlants: number;
    pendingWorkOrders: number;
    todayWorkOrders: number;
  };
  progressByArea: { areaName: string; planned: number; completed: number; rate: number }[];
  pestRanking: { name: string; count: number; trend: number; severity: string }[];
  deviceStats: {
    faultRateByType: Record<string, number>;
    abnormalList: any[];
    realtimeReadings: { time: string; flow: number; pressure: number; moisture: number }[];
  };
  workOrderTrend: { date: string; created: number; completed: number }[];
  healthDistribution: { range: string; count: number; color: string }[];
  workOrderByType: { name: string; value: number; color: string }[];
  lastUpdate: string;
}

export type PestAlertStatus = PestAlert['status'];
export type PestSeverity = 'light' | 'medium' | 'severe';
export type RecheckResult = 'effective' | 'partial' | 'ineffective';
export type DeviceType = Device['type'];
export type DeviceStatus = Device['status'];
export type RepairOrderStatus = RepairOrder['status'];
export type WorkOrderStatus = WorkOrder['status'];
export type WorkOrderType = WorkOrder['type'];
export type PlantCategory = Plant['category'];
export type WaterNeedLevel = Plant['waterNeed'];

const now = new Date('2026-06-16T10:00:00');
const formatDate = (d: Date) => d.toISOString().replace('Z', '');
const addDays = (d: Date, days: number) => { const nd = new Date(d); nd.setDate(nd.getDate() + days); return nd; };
const addHours = (d: Date, hours: number) => { const nd = new Date(d); nd.setHours(nd.getHours() + hours); return nd; };
const randomInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const randomFloat = (min: number, max: number, decimals = 2) => parseFloat((Math.random() * (max - min) + min).toFixed(decimals));
const pick = <T>(arr: T[]): T => arr[randomInt(0, arr.length - 1)];
const seedRandom = (seed: number) => {
  let x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
};

export const users: User[] = [
  { id: 1, username: 'admin', realName: '系统管理员', role: 'admin', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=admin', phone: '13800138001', districtIds: [1, 2, 3, 4, 5, 6] },
  { id: 2, username: 'supervisor', realName: '李明主管', role: 'supervisor', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=supervisor', areaId: 1, teamId: 1, phone: '13800138002', districtIds: [1, 2, 3] },
  { id: 3, username: 'technician', realName: '王技术员', role: 'technician', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=technician', areaId: 2, teamId: 2, phone: '13800138003', districtIds: [2, 4] },
  { id: 4, username: 'worker', realName: '张护工', role: 'worker', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=worker', areaId: 3, teamId: 3, phone: '13800138004', districtIds: [3] },
  { id: 5, username: 'worker2', realName: '刘护工', role: 'worker', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=worker2', areaId: 1, teamId: 1, phone: '13800138005', districtIds: [1] },
  { id: 6, username: 'worker3', realName: '陈护工', role: 'worker', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=worker3', areaId: 2, teamId: 2, phone: '13800138006', districtIds: [2] },
  { id: 7, username: 'worker4', realName: '赵护工', role: 'worker', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=worker4', areaId: 4, teamId: 3, phone: '13800138007', districtIds: [4] },
  { id: 8, username: 'technician2', realName: '孙技术员', role: 'technician', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=technician2', areaId: 3, teamId: 2, phone: '13800138008', districtIds: [3, 5] },
];

export const teams: Team[] = [
  { id: 1, name: '东城区养护一班', supervisorId: 2, districtId: 1, memberIds: [4, 5, 6] },
  { id: 2, name: '西城区养护二班', supervisorId: 2, districtId: 2, memberIds: [6, 7, 8] },
  { id: 3, name: '南区应急养护组', supervisorId: 2, districtId: 3, memberIds: [4, 7] },
];

export const districts: District[] = [
  {
    id: 1, name: '东城区',
    boundaryGeoJson: {
      type: 'Polygon',
      coordinates: [[[116.407, 39.904], [116.457, 39.904], [116.457, 39.954], [116.407, 39.954], [116.407, 39.904]]]
    }
  },
  {
    id: 2, name: '西城区',
    boundaryGeoJson: {
      type: 'Polygon',
      coordinates: [[[116.357, 39.904], [116.407, 39.904], [116.407, 39.954], [116.357, 39.954], [116.357, 39.904]]]
    }
  },
  {
    id: 3, name: '朝阳区',
    boundaryGeoJson: {
      type: 'Polygon',
      coordinates: [[[116.457, 39.854], [116.557, 39.854], [116.557, 39.954], [116.457, 39.954], [116.457, 39.854]]]
    }
  },
  {
    id: 4, name: '海淀区',
    boundaryGeoJson: {
      type: 'Polygon',
      coordinates: [[[116.257, 39.904], [116.357, 39.904], [116.357, 40.004], [116.257, 40.004], [116.257, 39.904]]]
    }
  },
  {
    id: 5, name: '丰台区',
    boundaryGeoJson: {
      type: 'Polygon',
      coordinates: [[[116.307, 39.804], [116.407, 39.804], [116.407, 39.904], [116.307, 39.904], [116.307, 39.804]]]
    }
  },
  {
    id: 6, name: '石景山区',
    boundaryGeoJson: {
      type: 'Polygon',
      coordinates: [[[116.157, 39.854], [116.257, 39.854], [116.257, 39.954], [116.157, 39.954], [116.157, 39.854]]]
    }
  },
];

const greenlandNames = [
  '天安门广场绿地', '王府井中心公园', '朝阳公园南广场', '海淀公园东门', '奥林匹克森林公园',
  '颐和园昆明湖畔', '玉渊潭樱花园', '紫竹院公园', '天坛祈年殿周边', '龙潭公园',
  '北海公园静心斋', '景山公园万春亭', '什刹海后海绿地', '西单文化广场', '三里屯太古里绿地',
  '国贸CBD中央公园', '望京SOHO景观带', '中关村创业大街', '五道口校园绿地', '学院路绿化带',
  '丽泽金融商务区公园', '亦庄经济开发区广场', '通州运河公园', '大兴新城公园', '昌平回龙观社区公园'
];
const addresses = [
  '东城区东长安街', '东城区王府井大街', '朝阳区朝阳公园南路', '海淀区新建宫门路', '朝阳区科荟路',
  '海淀区新建宫门路19号', '海淀区西三环中路10号', '海淀区中关村南大街', '东城区天坛东里', '东城区龙潭路',
  '西城区文津街1号', '西城区景山西街', '西城区地安门西大街', '西城区西单北大街', '朝阳区三里屯路',
  '朝阳区建国门外大街', '朝阳区望京街', '海淀区海淀大街', '海淀区成府路', '海淀区学院路',
  '丰台区丽泽路', '大兴区荣华中路', '通州区通胡大街', '大兴区兴丰大街', '昌平区回龙观东大街'
];

export const greenlands: Greenland[] = greenlandNames.map((name, i) => {
  const districtId = (i % 6) + 1;
  const baseLng = 116.35 + (districtId % 3) * 0.08;
  const baseLat = 39.88 + Math.floor((districtId - 1) / 3) * 0.07;
  const offsetX = seedRandom(i + 1) * 0.04 - 0.02;
  const offsetY = seedRandom(i + 100) * 0.04 - 0.02;
  const centerLng = baseLng + offsetX;
  const centerLat = baseLat + offsetY;
  const size = 0.003 + seedRandom(i + 200) * 0.005;

  return {
    id: i + 1,
    name,
    area: randomInt(2000, 25000),
    districtId,
    address: addresses[i],
    coordinates: [
      [centerLng - size, centerLat - size],
      [centerLng + size, centerLat - size],
      [centerLng + size * 0.8, centerLat + size],
      [centerLng - size * 0.8, centerLat + size * 1.1],
    ] as [number, number][],
    plantIds: Array.from({ length: randomInt(3, 8) }, () => randomInt(1, 35)),
    standardId: (i % 4) + 1,
    managerId: [2, 3, 8][i % 3],
    healthIndex: randomInt(65, 98),
    createdAt: formatDate(addDays(now, -randomInt(100, 800))),
  };
});

export const plants: Plant[] = [
  { id: 1, name: '国槐', scientificName: 'Sophora japonica', category: 'tree', waterNeed: 'medium', growthSeason: '4-10月', pestRisk: ['蚜虫', '红蜘蛛', '天牛'], careStandard: { waterFrequency: { '春季': 7, '夏季': 3, '秋季': 10, '冬季': 20 }, fertilizeMonths: [3, 6, 9], pruneMonths: [12, 1] } },
  { id: 2, name: '白蜡', scientificName: 'Fraxinus chinensis', category: 'tree', waterNeed: 'medium', growthSeason: '4-10月', pestRisk: ['蚜虫', '介壳虫'], careStandard: { waterFrequency: { '春季': 7, '夏季': 4, '秋季': 10, '冬季': 25 }, fertilizeMonths: [3, 8], pruneMonths: [11, 2] } },
  { id: 3, name: '法桐', scientificName: 'Platanus orientalis', category: 'tree', waterNeed: 'high', growthSeason: '4-10月', pestRisk: ['方翅网蝽', '天牛', '叶斑病'], careStandard: { waterFrequency: { '春季': 5, '夏季': 2, '秋季': 7, '冬季': 15 }, fertilizeMonths: [3, 6, 9], pruneMonths: [12, 1] } },
  { id: 4, name: '银杏', scientificName: 'Ginkgo biloba', category: 'tree', waterNeed: 'low', growthSeason: '4-10月', pestRisk: ['超小卷叶蛾', '金龟子'], careStandard: { waterFrequency: { '春季': 10, '夏季': 5, '秋季': 10, '冬季': 30 }, fertilizeMonths: [3, 10], pruneMonths: [1, 2] } },
  { id: 5, name: '毛白杨', scientificName: 'Populus tomentosa', category: 'tree', waterNeed: 'medium', growthSeason: '3-10月', pestRisk: ['杨扇舟蛾', '天牛', '叶锈病'], careStandard: { waterFrequency: { '春季': 7, '夏季': 4, '秋季': 10, '冬季': 20 }, fertilizeMonths: [3, 7], pruneMonths: [11, 12] } },
  { id: 6, name: '柳树', scientificName: 'Salix babylonica', category: 'tree', waterNeed: 'high', growthSeason: '3-10月', pestRisk: ['柳毒蛾', '蚜虫', '天牛'], careStandard: { waterFrequency: { '春季': 4, '夏季': 2, '秋季': 5, '冬季': 15 }, fertilizeMonths: [3, 6, 9], pruneMonths: [12, 1] } },
  { id: 7, name: '侧柏', scientificName: 'Platycladus orientalis', category: 'tree', waterNeed: 'low', growthSeason: '4-9月', pestRisk: ['双条杉天牛', '柏毒蛾'], careStandard: { waterFrequency: { '春季': 15, '夏季': 7, '秋季': 15, '冬季': 30 }, fertilizeMonths: [3, 9], pruneMonths: [2, 3] } },
  { id: 8, name: '油松', scientificName: 'Pinus tabuliformis', category: 'tree', waterNeed: 'low', growthSeason: '4-10月', pestRisk: ['松毛虫', '红蜘蛛'], careStandard: { waterFrequency: { '春季': 15, '夏季': 7, '秋季': 15, '冬季': 30 }, fertilizeMonths: [4, 9], pruneMonths: [2, 3] } },
  { id: 9, name: '白皮松', scientificName: 'Pinus bungeana', category: 'tree', waterNeed: 'low', growthSeason: '4-10月', pestRisk: ['松大蚜', '落针病'], careStandard: { waterFrequency: { '春季': 12, '夏季': 7, '秋季': 12, '冬季': 30 }, fertilizeMonths: [3, 9], pruneMonths: [2, 3] } },
  { id: 10, name: '合欢', scientificName: 'Albizia julibrissin', category: 'tree', waterNeed: 'medium', growthSeason: '5-9月', pestRisk: ['合欢锈病', '吉丁虫'], careStandard: { waterFrequency: { '春季': 7, '夏季': 4, '秋季': 10, '冬季': 20 }, fertilizeMonths: [4, 8], pruneMonths: [1, 2] } },
  { id: 11, name: '紫薇', scientificName: 'Lagerstroemia indica', category: 'shrub', waterNeed: 'medium', growthSeason: '6-9月', pestRisk: ['白粉病', '长斑蚜'], careStandard: { waterFrequency: { '春季': 7, '夏季': 3, '秋季': 7, '冬季': 20 }, fertilizeMonths: [3, 6, 9], pruneMonths: [12, 2] } },
  { id: 12, name: '紫叶李', scientificName: 'Prunus cerasifera', category: 'shrub', waterNeed: 'medium', growthSeason: '3-10月', pestRisk: ['红蜘蛛', '蚜虫', '流胶病'], careStandard: { waterFrequency: { '春季': 7, '夏季': 4, '秋季': 10, '冬季': 20 }, fertilizeMonths: [3, 8], pruneMonths: [1, 2] } },
  { id: 13, name: '碧桃', scientificName: 'Prunus persica', category: 'shrub', waterNeed: 'medium', growthSeason: '3-9月', pestRisk: ['蚜虫', '红蜘蛛', '天牛'], careStandard: { waterFrequency: { '春季': 7, '夏季': 4, '秋季': 10, '冬季': 20 }, fertilizeMonths: [3, 7, 10], pruneMonths: [1, 2] } },
  { id: 14, name: '连翘', scientificName: 'Forsythia suspensa', category: 'shrub', waterNeed: 'low', growthSeason: '3-4月', pestRisk: ['叶斑病', '钻心虫'], careStandard: { waterFrequency: { '春季': 10, '夏季': 7, '秋季': 10, '冬季': 25 }, fertilizeMonths: [3, 9], pruneMonths: [4, 5] } },
  { id: 15, name: '丁香', scientificName: 'Syringa oblata', category: 'shrub', waterNeed: 'low', growthSeason: '4-5月', pestRisk: ['黑斑病', '蚜虫'], careStandard: { waterFrequency: { '春季': 10, '夏季': 7, '秋季': 10, '冬季': 25 }, fertilizeMonths: [3, 8], pruneMonths: [5, 6] } },
  { id: 16, name: '月季', scientificName: 'Rosa chinensis', category: 'shrub', waterNeed: 'high', growthSeason: '5-10月', pestRisk: ['黑斑病', '白粉病', '蚜虫', '红蜘蛛'], careStandard: { waterFrequency: { '春季': 5, '夏季': 2, '秋季': 5, '冬季': 15 }, fertilizeMonths: [3, 5, 7, 9, 10], pruneMonths: [12, 1] } },
  { id: 17, name: '黄杨', scientificName: 'Buxus sinica', category: 'shrub', waterNeed: 'low', growthSeason: '4-9月', pestRisk: ['黄杨绢野螟', '介壳虫'], careStandard: { waterFrequency: { '春季': 10, '夏季': 5, '秋季': 10, '冬季': 25 }, fertilizeMonths: [3, 9], pruneMonths: [5, 9] } },
  { id: 18, name: '金叶女贞', scientificName: 'Ligustrum × vicaryi', category: 'shrub', waterNeed: 'low', growthSeason: '4-10月', pestRisk: ['叶斑病', '介壳虫'], careStandard: { waterFrequency: { '春季': 10, '夏季': 5, '秋季': 10, '冬季': 25 }, fertilizeMonths: [3, 9], pruneMonths: [5, 9] } },
  { id: 19, name: '红叶石楠', scientificName: 'Photinia × fraseri', category: 'shrub', waterNeed: 'medium', growthSeason: '4-10月', pestRisk: ['炭疽病', '蚜虫'], careStandard: { waterFrequency: { '春季': 7, '夏季': 4, '秋季': 7, '冬季': 20 }, fertilizeMonths: [3, 9], pruneMonths: [3, 9] } },
  { id: 20, name: '迎春', scientificName: 'Jasminum nudiflorum', category: 'shrub', waterNeed: 'low', growthSeason: '2-4月', pestRisk: ['叶斑病', '蚜虫'], careStandard: { waterFrequency: { '春季': 10, '夏季': 7, '秋季': 10, '冬季': 25 }, fertilizeMonths: [3, 9], pruneMonths: [4, 5] } },
  { id: 21, name: '菊花', scientificName: 'Chrysanthemum morifolium', category: 'flower', waterNeed: 'medium', growthSeason: '9-11月', pestRisk: ['蚜虫', '红蜘蛛', '根腐病'], careStandard: { waterFrequency: { '春季': 7, '夏季': 3, '秋季': 5, '冬季': 15 }, fertilizeMonths: [5, 8, 9], pruneMonths: [5, 6] } },
  { id: 22, name: '牡丹', scientificName: 'Paeonia suffruticosa', category: 'flower', waterNeed: 'medium', growthSeason: '4-5月', pestRisk: ['灰霉病', '根腐病'], careStandard: { waterFrequency: { '春季': 5, '夏季': 3, '秋季': 7, '冬季': 15 }, fertilizeMonths: [3, 4, 9, 10], pruneMonths: [10, 3] } },
  { id: 23, name: '芍药', scientificName: 'Paeonia lactiflora', category: 'flower', waterNeed: 'medium', growthSeason: '5-6月', pestRisk: ['黑斑病', '灰霉病'], careStandard: { waterFrequency: { '春季': 5, '夏季': 3, '秋季': 7, '冬季': 15 }, fertilizeMonths: [3, 5, 9], pruneMonths: [10, 3] } },
  { id: 24, name: '郁金香', scientificName: 'Tulipa gesneriana', category: 'flower', waterNeed: 'medium', growthSeason: '3-5月', pestRisk: ['蚜虫', '球茎腐烂病'], careStandard: { waterFrequency: { '春季': 5, '夏季': 7, '秋季': 10, '冬季': 20 }, fertilizeMonths: [3, 4, 10], pruneMonths: [6, 7] } },
  { id: 25, name: '鸢尾', scientificName: 'Iris tectorum', category: 'flower', waterNeed: 'medium', growthSeason: '4-5月', pestRisk: ['叶斑病', '根腐病'], careStandard: { waterFrequency: { '春季': 7, '夏季': 4, '秋季': 10, '冬季': 20 }, fertilizeMonths: [3, 4, 9], pruneMonths: [8, 9] } },
  { id: 26, name: '玉簪', scientificName: 'Hosta plantaginea', category: 'flower', waterNeed: 'high', growthSeason: '7-8月', pestRisk: ['蜗牛', '叶斑病'], careStandard: { waterFrequency: { '春季': 5, '夏季': 2, '秋季': 5, '冬季': 15 }, fertilizeMonths: [4, 5, 9], pruneMonths: [11, 3] } },
  { id: 27, name: '萱草', scientificName: 'Hemerocallis fulva', category: 'flower', waterNeed: 'medium', growthSeason: '6-7月', pestRisk: ['蚜虫', '叶斑病'], careStandard: { waterFrequency: { '春季': 7, '夏季': 4, '秋季': 10, '冬季': 20 }, fertilizeMonths: [3, 5, 9], pruneMonths: [11, 3] } },
  { id: 28, name: '麦冬草', scientificName: 'Ophiopogon japonicus', category: 'lawn', waterNeed: 'low', growthSeason: '3-10月', pestRisk: ['叶枯病', '蚜虫'], careStandard: { waterFrequency: { '春季': 10, '夏季': 5, '秋季': 10, '冬季': 20 }, fertilizeMonths: [3, 6, 9], pruneMonths: [3, 6, 9, 11] } },
  { id: 29, name: '早熟禾', scientificName: 'Poa pratensis', category: 'lawn', waterNeed: 'high', growthSeason: '3-10月', pestRisk: ['锈病', '褐斑病', '地老虎'], careStandard: { waterFrequency: { '春季': 5, '夏季': 2, '秋季': 5, '冬季': 15 }, fertilizeMonths: [3, 5, 7, 9], pruneMonths: [4, 5, 6, 7, 8, 9, 10] } },
  { id: 30, name: '高羊茅', scientificName: 'Festuca elata', category: 'lawn', waterNeed: 'medium', growthSeason: '3-11月', pestRisk: ['褐斑病', '腐霉枯萎病'], careStandard: { waterFrequency: { '春季': 7, '夏季': 3, '秋季': 7, '冬季': 20 }, fertilizeMonths: [3, 5, 9], pruneMonths: [4, 5, 6, 7, 8, 9, 10] } },
  { id: 31, name: '结缕草', scientificName: 'Zoysia japonica', category: 'lawn', waterNeed: 'low', growthSeason: '4-10月', pestRisk: ['锈病', '蝼蛄'], careStandard: { waterFrequency: { '春季': 10, '夏季': 5, '秋季': 10, '冬季': 25 }, fertilizeMonths: [4, 6, 8], pruneMonths: [5, 6, 7, 8, 9] } },
  { id: 32, name: '野牛草', scientificName: 'Buchloe dactyloides', category: 'lawn', waterNeed: 'low', growthSeason: '4-10月', pestRisk: ['叶斑病', '草地螟'], careStandard: { waterFrequency: { '春季': 15, '夏季': 7, '秋季': 15, '冬季': 30 }, fertilizeMonths: [4, 9], pruneMonths: [5, 7, 9] } },
  { id: 33, name: '二月兰', scientificName: 'Orychophragmus violaceus', category: 'flower', waterNeed: 'low', growthSeason: '3-5月', pestRisk: ['蚜虫', '霜霉病'], careStandard: { waterFrequency: { '春季': 10, '夏季': 10, '秋季': 15, '冬季': 25 }, fertilizeMonths: [3, 9], pruneMonths: [6, 7] } },
  { id: 34, name: '马蔺', scientificName: 'Iris lactea', category: 'flower', waterNeed: 'low', growthSeason: '4-6月', pestRisk: ['叶斑病'], careStandard: { waterFrequency: { '春季': 10, '夏季': 7, '秋季': 10, '冬季': 25 }, fertilizeMonths: [3, 9], pruneMonths: [9, 10] } },
  { id: 35, name: '沙地柏', scientificName: 'Sabina vulgaris', category: 'shrub', waterNeed: 'low', growthSeason: '4-10月', pestRisk: ['红蜘蛛', '叶枯病'], careStandard: { waterFrequency: { '春季': 15, '夏季': 7, '秋季': 15, '冬季': 30 }, fertilizeMonths: [3, 9], pruneMonths: [2, 3] } },
];

export const careStandards: CareStandard[] = [
  {
    id: 1, name: '一级养护标准（特级）', level: 'elite',
    waterRules: [
      { season: '春季', frequency: 3, description: '每周浇水3次，每次确保土层湿透30cm' },
      { season: '夏季', frequency: 1, description: '每日早晨或傍晚浇水，高温时增加叶面喷水' },
      { season: '秋季', frequency: 4, description: '每周浇水2-3次，配合施肥进行' },
      { season: '冬季', frequency: 10, description: '每10天浇一次防冻水，中午时段进行' }
    ],
    fertilizeRules: [
      { months: [3, 4], type: '氮肥', dosage: '每平方米20-30g' },
      { months: [6, 7], type: '复合肥', dosage: '每平方米15-25g' },
      { months: [9, 10], type: '磷钾肥', dosage: '每平方米25-35g' }
    ],
    pruneRules: [
      { months: [12, 1], method: '冬季修剪', description: '全面整形修剪，去除病虫枝、交叉枝' },
      { months: [5, 6], method: '夏季修剪', description: '摘心、抹芽、修剪徒长枝' },
      { months: [8, 9], method: '秋季修剪', description: '花后修剪，调整树形' }
    ]
  },
  {
    id: 2, name: '二级养护标准（甲级）', level: 'premium',
    waterRules: [
      { season: '春季', frequency: 5, description: '每周浇水2次，保持土壤湿润' },
      { season: '夏季', frequency: 2, description: '每2天浇水一次，避开正午高温' },
      { season: '秋季', frequency: 7, description: '每周浇水1-2次' },
      { season: '冬季', frequency: 15, description: '半月浇一次防冻水' }
    ],
    fertilizeRules: [
      { months: [3, 4], type: '氮肥', dosage: '每平方米15-25g' },
      { months: [7, 8], type: '复合肥', dosage: '每平方米15-20g' },
      { months: [9, 10], type: '磷钾肥', dosage: '每平方米20-30g' }
    ],
    pruneRules: [
      { months: [1, 2], method: '冬季修剪', description: '整形修剪，保持冠形' },
      { months: [6, 7], method: '夏季修剪', description: '修剪过密枝、徒长枝' }
    ]
  },
  {
    id: 3, name: '三级养护标准（乙级）', level: 'standard',
    waterRules: [
      { season: '春季', frequency: 7, description: '每周浇水1次' },
      { season: '夏季', frequency: 3, description: '每3天浇水一次' },
      { season: '秋季', frequency: 10, description: '10天浇水一次' },
      { season: '冬季', frequency: 20, description: '每月浇1-2次防冻水' }
    ],
    fertilizeRules: [
      { months: [3, 4], type: '氮肥', dosage: '每平方米15-20g' },
      { months: [9, 10], type: '复合肥', dosage: '每平方米15-25g' }
    ],
    pruneRules: [
      { months: [12, 1], method: '冬季修剪', description: '修剪枯枝、病虫枝，基本保持树形' }
    ]
  },
  {
    id: 4, name: '四级养护标准（普通）', level: 'basic',
    waterRules: [
      { season: '春季', frequency: 10, description: '10天浇水一次' },
      { season: '夏季', frequency: 5, description: '每周浇水1-2次' },
      { season: '秋季', frequency: 15, description: '半月浇水一次' },
      { season: '冬季', frequency: 30, description: '每月浇一次防冻水' }
    ],
    fertilizeRules: [
      { months: [3, 4], type: '基肥', dosage: '每平方米15-20g' },
      { months: [9, 10], type: '追肥', dosage: '每平方米15-20g' }
    ],
    pruneRules: [
      { months: [1, 2], method: '常规修剪', description: '剪除枯枝、影响通行的枝条' }
    ]
  }
];

const workOrderTypes: WorkOrder['type'][] = ['water', 'fertilize', 'prune', 'pest_control'];
const workOrderTypeNames: Record<string, string> = {
  water: '浇水灌溉', fertilize: '施肥作业', prune: '修剪整形', pest_control: '病虫害防治'
};
const workOrderContents = [
  '按照养护标准进行作业，注意观察植物生长状况，发现异常及时上报。',
  '请按时完成作业，工作完成后扫码提交并上传现场照片。',
  '作业前请检查工具设备，确保安全作业。注意避让行人。',
  '本次作业需重点关注健康指数较低的区域，加强作业强度。',
  '根据最近的天气预报调整作业时间，避免在极端天气下作业。'
];

export const workOrders: WorkOrder[] = Array.from({ length: 80 }, (_, i) => {
  const statusList: WorkOrder['status'][] = ['pending', 'pending', 'in_progress', 'completed', 'completed', 'completed', 'escalated', 'closed'];
  const status = statusList[i % statusList.length];
  const daysAgo = randomInt(0, 29);
  const createdAt = addDays(now, -daysAgo);
  const planTime = addHours(createdAt, randomInt(1, 48));
  const deadline = addHours(planTime, randomInt(24, 72));
  const type = workOrderTypes[i % 4];
  const greenlandId = (i % 25) + 1;
  const priorityList: WorkOrder['priority'][] = ['low', 'medium', 'medium', 'high'];
  const priority = priorityList[i % 4];
  const workerIds = [4, 5, 6, 7];
  const assigneeId = workerIds[i % 4];
  const teamId = (i % 3) + 1;

  let actualStart: string | undefined;
  let actualEnd: string | undefined;
  let workHours: number | undefined;
  let photos: string[] | undefined;

  if (status === 'in_progress' || status === 'completed' || status === 'closed') {
    actualStart = formatDate(addHours(planTime, randomInt(0, 2)));
  }
  if (status === 'completed' || status === 'closed') {
    actualEnd = formatDate(addHours(new Date(actualStart!), randomInt(1, 8)));
    workHours = randomFloat(1, 8, 1);
    photos = [
      `https://picsum.photos/seed/workorder${i}a/400/300`,
      `https://picsum.photos/seed/workorder${i}b/400/300`
    ];
  }

  return {
    id: i + 1,
    greenlandId,
    type,
    title: `${greenlands[greenlandId - 1].name}-${workOrderTypeNames[type]}`,
    content: workOrderContents[i % workOrderContents.length],
    priority,
    status,
    assigneeId,
    teamId,
    planTime: formatDate(planTime),
    deadline: formatDate(deadline),
    actualStart,
    actualEnd,
    workHours,
    photos,
    qrCode: `WO${String(i + 1).padStart(6, '0')}`,
    escalated: status === 'escalated',
    createdAt: formatDate(createdAt),
  };
});

const pestStatuses: PestAlert['status'][] = ['pending_identify', 'identified', 'pending_approval', 'in_treatment', 'pending_recheck', 'closed'];
const pestNames = ['蚜虫', '红蜘蛛', '天牛', '介壳虫', '白粉病', '黑斑病', '叶锈病', '灰霉病', '根腐病', '叶斑病'];
const pesticides = [
  { pesticide: '吡虫啉', dosage: '2000倍液', dilution: '1:2000', estimatedCost: 120 },
  { pesticide: '多菌灵', dosage: '800倍液', dilution: '1:800', estimatedCost: 80 },
  { pesticide: '代森锰锌', dosage: '600倍液', dilution: '1:600', estimatedCost: 150 },
  { pesticide: '阿维菌素', dosage: '3000倍液', dilution: '1:3000', estimatedCost: 200 },
  { pesticide: '百菌清', dosage: '750倍液', dilution: '1:750', estimatedCost: 100 }
];

export const pestAlerts: PestAlert[] = Array.from({ length: 20 }, (_, i) => {
  const status = pestStatuses[i % pestStatuses.length];
  const daysAgo = randomInt(1, 25);
  const createdAt = addDays(now, -daysAgo);
  const pest = pick(pestNames);
  const greenlandId = (i % 25) + 1;
  const reporterIds = [4, 5, 6, 7];

  const alert: PestAlert = {
    id: i + 1,
    greenlandId,
    reporterId: reporterIds[i % 4],
    photos: [
      `https://picsum.photos/seed/pest${i}a/400/300`,
      `https://picsum.photos/seed/pest${i}b/400/300`,
    ],
    status,
    createdAt: formatDate(createdAt),
  };

  if (status !== 'pending_identify') {
    const severities: ('light' | 'medium' | 'severe')[] = ['light', 'medium', 'severe'];
    alert.aiResult = {
      pestName: pest,
      confidence: randomFloat(0.78, 0.99),
      severity: severities[i % 3],
      recommended: [
        pesticides[i % pesticides.length],
        pesticides[(i + 1) % pesticides.length],
      ],
    };
  }

  if (status === 'pending_approval' || status === 'in_treatment' || status === 'pending_recheck' || status === 'closed') {
    alert.approvalResult = {
      approved: true,
      technicianId: i % 2 === 0 ? 3 : 8,
      comment: '同意方案，请按标准执行，注意防护措施。',
      finalPlan: alert.aiResult?.recommended[0],
    };
  }

  if (status === 'pending_recheck' || status === 'closed') {
    alert.recheckPhotos = [
      `https://picsum.photos/seed/recheck${i}a/400/300`,
    ];
    const results: ('effective' | 'partial' | 'ineffective')[] = ['effective', 'effective', 'partial', 'ineffective'];
    alert.recheckResult = results[i % results.length];
  }

  return alert;
});

const deviceTypes: Device['type'][] = ['valve', 'sprinkler', 'flow_sensor', 'pressure_sensor', 'moisture_sensor'];
const deviceTypeNames: Record<string, string> = {
  valve: '电磁阀', sprinkler: '喷灌喷头', flow_sensor: '流量传感器', pressure_sensor: '压力传感器', moisture_sensor: '土壤湿度传感器'
};

export const devices: Device[] = Array.from({ length: 60 }, (_, i) => {
  const type = deviceTypes[i % 5];
  const greenlandId = (i % 25) + 1;
  const greenland = greenlands[greenlandId - 1];
  const lngs = greenland.coordinates.map(c => c[0]);
  const lats = greenland.coordinates.map(c => c[1]);
  const centerLng = (Math.min(...lngs) + Math.max(...lngs)) / 2;
  const centerLat = (Math.min(...lats) + Math.max(...lats)) / 2;
  const deviceStatuses: Device['status'][] = ['online', 'online', 'online', 'online', 'offline', 'fault'];

  return {
    id: i + 1,
    name: `${deviceTypeNames[type]}-${String(i + 1).padStart(3, '0')}`,
    type,
    greenlandId,
    location: {
      lat: centerLat + (seedRandom(i + 500) - 0.5) * 0.004,
      lng: centerLng + (seedRandom(i + 600) - 0.5) * 0.004,
    },
    status: deviceStatuses[i % deviceStatuses.length],
    lastMaintenance: formatDate(addDays(now, -randomInt(1, 90))),
    faultRate: randomFloat(0.01, 0.08),
    installDate: formatDate(addDays(now, -randomInt(100, 1000))),
  };
});

const sensorUnitMap: Record<string, string> = {
  flow_sensor: 'L/min',
  pressure_sensor: 'MPa',
  moisture_sensor: '%',
};

export const sensorReadings: SensorReading[] = (() => {
  const readings: SensorReading[] = [];
  let readingId = 1;

  devices.forEach((device) => {
    if (!['flow_sensor', 'pressure_sensor', 'moisture_sensor'].includes(device.type)) return;

    const unit = sensorUnitMap[device.type];
    const baseValues: Record<string, number> = {
      flow_sensor: 15,
      pressure_sensor: 0.35,
      moisture_sensor: 45,
    };
    const baseVal = baseValues[device.type];
    const range: Record<string, [number, number]> = {
      flow_sensor: [8, 30],
      pressure_sensor: [0.2, 0.6],
      moisture_sensor: [20, 75],
    };
    const [minR, maxR] = range[device.type];

    for (let h = 23; h >= 0; h--) {
      for (let m = 0; m < 60; m += 30) {
        const ts = addHours(addDays(now, 0), -h);
        ts.setMinutes(m, 0, 0);
        let value: number;
        if (device.type === 'flow_sensor') {
          value = baseVal + Math.sin((h + m / 60) / 24 * Math.PI * 2) * 8 + (seedRandom(device.id * 1000 + h * 60 + m) - 0.5) * 6;
        } else if (device.type === 'pressure_sensor') {
          value = baseVal + Math.sin((h + m / 60) / 24 * Math.PI * 2 + 1) * 0.1 + (seedRandom(device.id * 1000 + h * 60 + m) - 0.5) * 0.05;
        } else {
          value = baseVal + Math.cos((h + m / 60) / 24 * Math.PI * 2) * 15 + (seedRandom(device.id * 1000 + h * 60 + m) - 0.5) * 10;
        }
        value = Math.max(minR, Math.min(maxR, parseFloat(value.toFixed(device.type === 'pressure_sensor' ? 3 : 2))));
        const normalRange: Record<string, [number, number]> = {
          flow_sensor: [5, 35],
          pressure_sensor: [0.15, 0.65],
          moisture_sensor: [15, 80],
        };
        const [minN, maxN] = normalRange[device.type];
        const abnormal = value < minN || value > maxN || (seedRandom(device.id + h) < 0.02);

        readings.push({
          id: readingId++,
          deviceId: device.id,
          timestamp: formatDate(ts),
          value,
          unit,
          abnormal,
        });
      }
    }
  });

  return readings;
})();

const faultTypes = ['电磁阀不开启', '喷头堵塞', '流量传感器异常', '压力传感器故障', '湿度传感器无读数', '管道漏水', '电源故障', '通信中断', '阀门关闭不严', '传感器校准异常'];

export const repairOrders: RepairOrder[] = Array.from({ length: 15 }, (_, i) => {
  const repairStatuses: RepairOrder['status'][] = ['pending', 'assigned', 'in_progress', 'completed', 'completed', 'closed'];
  const status = repairStatuses[i % repairStatuses.length];
  const priorities: RepairOrder['priority'][] = ['low', 'medium', 'high', 'urgent'];
  const daysAgo = randomInt(1, 20);
  const createdAt = addDays(now, -daysAgo);
  const deviceId = (i % 60) + 1;

  return {
    id: i + 1,
    deviceId,
    faultType: faultTypes[i % faultTypes.length],
    priority: priorities[i % 4],
    status,
    assigneeId: i % 2 === 0 ? 3 : 8,
    reassigned: i % 5 === 0,
    createdAt: formatDate(createdAt),
    completedAt: (status === 'completed' || status === 'closed') ? formatDate(addHours(createdAt, randomInt(4, 72))) : undefined,
    description: `设备巡检时发现${faultTypes[i % faultTypes.length]}，需尽快安排维修人员处理，避免影响正常养护作业。`,
    estimatedCost: randomFloat(80, 2500),
  };
});

const completionRate = workOrders.filter(w => w.status === 'completed' || w.status === 'closed').length / workOrders.length * 100;
const avgHealthIndex = greenlands.reduce((s, g) => s + g.healthIndex, 0) / greenlands.length;
const alertCount = pestAlerts.filter(p => {
  const d = new Date(p.createdAt);
  return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
}).length;
const onlineDevices = devices.filter(d => d.status === 'online').length;
const totalGreenlandArea = greenlands.reduce((s, g) => s + g.area, 0);
const pendingWorkOrders = workOrders.filter(w => w.status === 'pending' || w.status === 'in_progress').length;
const todayWorkOrders = workOrders.filter(w => {
  const d = new Date(w.planTime);
  return d.toDateString() === now.toDateString();
}).length;

const workOrderTrend = Array.from({ length: 14 }, (_, i) => {
  const date = addDays(now, -(13 - i));
  const dateStr = `${date.getMonth() + 1}/${date.getDate()}`;
  return {
    date: dateStr,
    created: randomInt(2, 8),
    completed: randomInt(2, 7),
  };
});

const healthDistribution = [
  { range: '优秀(90-100)', count: greenlands.filter(g => g.healthIndex >= 90).length, color: '#10b981' },
  { range: '良好(75-89)', count: greenlands.filter(g => g.healthIndex >= 75 && g.healthIndex < 90).length, color: '#3b82f6' },
  { range: '一般(60-74)', count: greenlands.filter(g => g.healthIndex >= 60 && g.healthIndex < 75).length, color: '#f59e0b' },
  { range: '较差(<60)', count: greenlands.filter(g => g.healthIndex < 60).length, color: '#ef4444' },
];

const workOrderByType = [
  { name: '浇水灌溉', value: workOrders.filter(w => w.type === 'water').length, color: '#3b82f6' },
  { name: '施肥作业', value: workOrders.filter(w => w.type === 'fertilize').length, color: '#10b981' },
  { name: '修剪整形', value: workOrders.filter(w => w.type === 'prune').length, color: '#8b5cf6' },
  { name: '病虫害防治', value: workOrders.filter(w => w.type === 'pest_control').length, color: '#f59e0b' },
];

const progressByArea = districts.map(d => {
  const areaGreenlands = greenlands.filter(g => g.districtId === d.id);
  const ids = areaGreenlands.map(g => g.id);
  const areaWorkOrders = workOrders.filter(w => ids.includes(w.greenlandId));
  const planned = areaWorkOrders.length;
  const completed = areaWorkOrders.filter(w => w.status === 'completed' || w.status === 'closed').length;
  return {
    areaName: d.name,
    planned: Math.max(planned, 5),
    completed: Math.max(completed, 2),
    rate: planned > 0 ? Math.round(completed / planned * 100) : 0,
  };
});

const pestRanking = pestNames.slice(0, 6).map((name, i) => ({
  name,
  count: pestAlerts.filter(p => p.aiResult?.pestName === name).length + randomInt(1, 8),
  trend: randomInt(-3, 5),
  severity: ['light', 'medium', 'severe'][i % 3],
}));

const realtimeReadings = Array.from({ length: 24 }, (_, i) => {
  const ts = addHours(now, -(23 - i));
  return {
    time: `${String(ts.getHours()).padStart(2, '0')}:00`,
    flow: parseFloat((12 + Math.sin(i / 24 * Math.PI * 2) * 6 + (seedRandom(i + 999) - 0.5) * 3).toFixed(2)),
    pressure: parseFloat((0.32 + Math.cos(i / 24 * Math.PI * 2) * 0.08 + (seedRandom(i + 998) - 0.5) * 0.02).toFixed(3)),
    moisture: parseFloat((42 + Math.sin(i / 24 * Math.PI * 2 + 0.5) * 12 + (seedRandom(i + 997) - 0.5) * 4).toFixed(1)),
  };
});

const faultRateByType: Record<string, number> = {
  '电磁阀': devices.filter(d => d.type === 'valve').reduce((s, d) => s + d.faultRate, 0) / devices.filter(d => d.type === 'valve').length * 100,
  '喷灌喷头': devices.filter(d => d.type === 'sprinkler').reduce((s, d) => s + d.faultRate, 0) / devices.filter(d => d.type === 'sprinkler').length * 100,
  '流量传感器': devices.filter(d => d.type === 'flow_sensor').reduce((s, d) => s + d.faultRate, 0) / devices.filter(d => d.type === 'flow_sensor').length * 100,
  '压力传感器': devices.filter(d => d.type === 'pressure_sensor').reduce((s, d) => s + d.faultRate, 0) / devices.filter(d => d.type === 'pressure_sensor').length * 100,
  '土壤湿度传感器': devices.filter(d => d.type === 'moisture_sensor').reduce((s, d) => s + d.faultRate, 0) / devices.filter(d => d.type === 'moisture_sensor').length * 100,
};

const abnormalList = devices.filter(d => d.status === 'fault' || d.status === 'offline').slice(0, 8).map(d => ({
  deviceId: d.id,
  deviceName: d.name,
  type: d.type,
  status: d.status,
  greenlandName: greenlands[d.greenlandId - 1].name,
  lastMaintenance: d.lastMaintenance,
}));

export const dashboardData: DashboardData = {
  overview: {
    completionRate: parseFloat(completionRate.toFixed(1)),
    avgHealthIndex: parseFloat(avgHealthIndex.toFixed(1)),
    alertCount,
    deviceOnlineRate: parseFloat((onlineDevices / devices.length * 100).toFixed(1)),
    totalGreenlandArea,
    totalPlants: plants.length,
    pendingWorkOrders,
    todayWorkOrders,
  },
  progressByArea,
  pestRanking,
  deviceStats: {
    faultRateByType: Object.fromEntries(Object.entries(faultRateByType).map(([k, v]) => [k, parseFloat(v.toFixed(2))])),
    abnormalList,
    realtimeReadings,
  },
  workOrderTrend,
  healthDistribution,
  workOrderByType,
  lastUpdate: formatDate(now),
};

export const mockApi = {
  login: (username: string, password: string) => {
    const passwordMap: Record<string, string> = {
      admin: 'admin',
      supervisor: '123456',
      technician: '123456',
      worker: '123456',
    };
    const user = users.find(u => u.username === username);
    if (user && passwordMap[username] === password) {
      return {
        token: `mock-token-${Date.now()}-${username}`,
        user: { ...user },
      };
    }
    return null;
  },
  getWorkOrdersByStatus: (status?: WorkOrder['status']) => {
    if (!status) return workOrders;
    return workOrders.filter(w => w.status === status);
  },
  getPestAlertsByStatus: (status?: PestAlert['status']) => {
    if (!status) return pestAlerts;
    return pestAlerts.filter(p => p.status === status);
  },
  getDevicesByGreenland: (greenlandId: number) => devices.filter(d => d.greenlandId === greenlandId),
  getReadingsByDevice: (deviceId: number) => sensorReadings.filter(r => r.deviceId === deviceId),
  getGreenlandsByDistrict: (districtId: number) => greenlands.filter(g => g.districtId === districtId),
};
