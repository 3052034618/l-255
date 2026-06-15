import {
  users as mockUsers,
  teams as mockTeams,
  districts as mockDistricts,
  greenlands as mockGreenlands,
  plants as mockPlants,
  careStandards as mockCareStandards,
  workOrders as mockWorkOrders,
  pestAlerts as mockPestAlerts,
  devices as mockDevices,
  sensorReadings as mockSensorReadings,
  repairOrders as mockRepairOrders,
  dashboardData as mockDashboardData,
} from '../../src/data/mockData.js';
import type {
  User,
  Team,
  District,
  Greenland,
  Plant,
  CareStandard,
  WorkOrder,
  PestAlert,
  Device,
  SensorReading,
  RepairOrder,
  DashboardData,
  Settlement,
  AuditLog,
  PermissionMatrix,
} from '../../shared/types.js';

const now = new Date('2026-06-16T10:00:00');
const formatDate = (d: Date) => d.toISOString().replace('Z', '');
const addDays = (d: Date, days: number) => { const nd = new Date(d); nd.setDate(nd.getDate() + days); return nd; };
const addHours = (d: Date, hours: number) => { const nd = new Date(d); nd.setHours(nd.getHours() + hours); return nd; };
const randomInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const randomFloat = (min: number, max: number, decimals = 2) => parseFloat((Math.random() * (max - min) + min).toFixed(decimals));

export interface DatabaseCollections {
  users: User[];
  teams: Team[];
  districts: District[];
  greenlands: Greenland[];
  plants: Plant[];
  careStandards: CareStandard[];
  workOrders: WorkOrder[];
  pestAlerts: PestAlert[];
  devices: Device[];
  sensorReadings: SensorReading[];
  repairOrders: RepairOrder[];
  settlements: Settlement[];
  auditLogs: AuditLog[];
  permissions: PermissionMatrix;
}

const generateSettlements = (): Settlement[] => {
  const months = ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06'];
  const statuses: Settlement['status'][] = ['paid', 'paid', 'confirmed', 'confirmed', 'draft', 'draft'];
  const settlements: Settlement[] = [];
  let id = 1;
  let itemId = 1;

  months.forEach((month, mi) => {
    mockDistricts.forEach((district, di) => {
      const workHours = randomFloat(800, 2500, 1);
      const laborCost = workHours * 45;
      const materialCost = randomFloat(5000, 25000);
      const pesticideCost = randomFloat(2000, 12000);
      const equipmentCost = randomFloat(1000, 8000);
      const policySubsidy = randomFloat(2000, 10000);
      const payable = laborCost + materialCost + pesticideCost + equipmentCost - policySubsidy;

      const items: Settlement['detailItems'] = [
        { id: itemId++, settlementId: id, category: '人工成本', amount: laborCost, remark: `${workHours.toFixed(1)}工时 × 45元/工时` },
        { id: itemId++, settlementId: id, category: '物资材料', amount: materialCost, remark: '苗木、肥料、耗材等' },
        { id: itemId++, settlementId: id, category: '农药化肥', amount: pesticideCost, remark: '病虫害防治药剂' },
        { id: itemId++, settlementId: id, category: '设备使用', amount: equipmentCost, remark: '机械、车辆、灌溉设备' },
      ];

      settlements.push({
        id: id++,
        month,
        areaId: district.id,
        areaName: district.name,
        totalWorkHours: workHours,
        laborCost,
        materialCost,
        pesticideCost,
        equipmentCost,
        policySubsidy,
        payableAmount: parseFloat(payable.toFixed(2)),
        detailItems: items,
        status: statuses[mi],
        createdAt: formatDate(addDays(now, -randomInt(1, 30))),
        confirmedAt: statuses[mi] !== 'draft' ? formatDate(addDays(now, -randomInt(1, 10))) : undefined,
        paidAt: statuses[mi] === 'paid' ? formatDate(addDays(now, -randomInt(1, 5))) : undefined,
      });
    });
  });

  return settlements;
};

const generateAuditLogs = (): AuditLog[] => {
  const actions = ['login', 'logout', 'create', 'update', 'delete', 'assign', 'complete', 'approve', 'export'];
  const resources = ['user', 'greenland', 'work_order', 'pest_alert', 'device', 'settlement', 'permission'];
  const logs: AuditLog[] = [];

  for (let i = 0; i < 100; i++) {
    const user = mockUsers[i % mockUsers.length];
    const action = actions[i % actions.length];
    const resource = resources[i % resources.length];
    logs.push({
      id: i + 1,
      userId: user.id,
      username: user.username,
      action,
      resource,
      resourceId: randomInt(1, 50),
      details: { note: `执行了${action}操作` },
      ip: `192.168.${randomInt(1, 10)}.${randomInt(1, 255)}`,
      createdAt: formatDate(addDays(now, -randomInt(0, 30))),
    });
  }

  return logs;
};

const defaultPermissions: PermissionMatrix = {
  roles: ['worker', 'technician', 'supervisor', 'admin'],
  permissions: {
    dashboard: ['worker', 'technician', 'supervisor', 'admin'],
    greenland_view: ['worker', 'technician', 'supervisor', 'admin'],
    greenland_edit: ['supervisor', 'admin'],
    greenland_delete: ['admin'],
    plant_view: ['worker', 'technician', 'supervisor', 'admin'],
    plant_edit: ['technician', 'supervisor', 'admin'],
    workorder_view: ['worker', 'technician', 'supervisor', 'admin'],
    workorder_create: ['supervisor', 'admin'],
    workorder_assign: ['supervisor', 'admin'],
    workorder_checkin: ['worker', 'technician'],
    workorder_complete: ['worker', 'technician'],
    workorder_escalate: ['technician', 'supervisor', 'admin'],
    pest_view: ['worker', 'technician', 'supervisor', 'admin'],
    pest_report: ['worker', 'technician', 'supervisor', 'admin'],
    pest_identify: ['technician', 'supervisor', 'admin'],
    pest_approve: ['supervisor', 'admin'],
    pest_recheck: ['technician', 'supervisor', 'admin'],
    device_view: ['worker', 'technician', 'supervisor', 'admin'],
    device_control: ['technician', 'supervisor', 'admin'],
    device_repair: ['technician', 'supervisor', 'admin'],
    cost_view: ['supervisor', 'admin'],
    cost_confirm: ['admin'],
    cost_export: ['admin'],
    user_view: ['supervisor', 'admin'],
    user_edit: ['admin'],
    team_view: ['supervisor', 'admin'],
    team_edit: ['admin'],
    permission_view: ['admin'],
    permission_edit: ['admin'],
    audit_view: ['admin'],
  },
};

export const db: DatabaseCollections = {
  users: JSON.parse(JSON.stringify(mockUsers)),
  teams: JSON.parse(JSON.stringify(mockTeams)),
  districts: JSON.parse(JSON.stringify(mockDistricts)),
  greenlands: JSON.parse(JSON.stringify(mockGreenlands)),
  plants: JSON.parse(JSON.stringify(mockPlants)),
  careStandards: JSON.parse(JSON.stringify(mockCareStandards)),
  workOrders: JSON.parse(JSON.stringify(mockWorkOrders)),
  pestAlerts: JSON.parse(JSON.stringify(mockPestAlerts)),
  devices: JSON.parse(JSON.stringify(mockDevices)),
  sensorReadings: JSON.parse(JSON.stringify(mockSensorReadings)),
  repairOrders: JSON.parse(JSON.stringify(mockRepairOrders)),
  settlements: generateSettlements(),
  auditLogs: generateAuditLogs(),
  permissions: JSON.parse(JSON.stringify(defaultPermissions)),
};

export const dashboardState: { data: DashboardData; lastUpdate: string } = {
  data: JSON.parse(JSON.stringify(mockDashboardData)),
  lastUpdate: new Date().toISOString(),
};

export const getNextId = <T extends { id: number }>(collection: T[]): number => {
  if (collection.length === 0) return 1;
  return Math.max(...collection.map(item => item.id)) + 1;
};

export const findById = <T extends { id: number }>(collection: T[], id: number): T | undefined => {
  return collection.find(item => item.id === id);
};

export const insert = <T extends { id: number }>(collection: T[], item: Omit<T, 'id'> & Partial<Pick<T, 'id'>>): T => {
  const newItem = {
    ...item,
    id: item.id || getNextId(collection),
  } as T;
  collection.push(newItem);
  return newItem;
};

export const update = <T extends { id: number }>(collection: T[], id: number, updates: Partial<T>): T | undefined => {
  const index = collection.findIndex(item => item.id === id);
  if (index === -1) return undefined;
  collection[index] = { ...collection[index], ...updates };
  return collection[index];
};

export const remove = <T extends { id: number }>(collection: T[], id: number): boolean => {
  const index = collection.findIndex(item => item.id === id);
  if (index === -1) return false;
  collection.splice(index, 1);
  return true;
};

export const paginate = <T>(list: T[], page: number = 1, pageSize: number = 10) => {
  const total = list.length;
  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  return {
    list: list.slice(start, end),
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
};

export const addAuditLog = (log: Omit<AuditLog, 'id' | 'createdAt'>) => {
  db.auditLogs.unshift({
    ...log,
    id: getNextId(db.auditLogs),
    createdAt: new Date().toISOString(),
  });
};

export const simulateDelay = (minMs: number = 100, maxMs: number = 300): Promise<void> => {
  const delay = Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
  return new Promise(resolve => setTimeout(resolve, delay));
};

export { formatDate, addDays, addHours, randomInt, randomFloat };
