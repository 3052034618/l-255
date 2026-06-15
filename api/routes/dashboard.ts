import { Router, type Request, type Response } from 'express';
import { db, dashboardState, simulateDelay, randomFloat, randomInt, addDays } from '../db/database.js';
import { authMiddleware, successResponse, errorResponse } from '../middleware/auth.js';
import type { DashboardData } from '../../shared/types.js';

const router = Router();

const computeDashboardData = (): DashboardData => {
  const workOrders = db.workOrders;
  const greenlands = db.greenlands;
  const pestAlerts = db.pestAlerts;
  const devices = db.devices;
  const districts = db.districts;
  const plants = db.plants;
  const sensorReadings = db.sensorReadings;

  const now = new Date();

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

  const pestNames = ['蚜虫', '红蜘蛛', '天牛', '介壳虫', '白粉病', '黑斑病'];
  const pestRanking = pestNames.map((name, i) => ({
    name,
    count: pestAlerts.filter(p => p.aiResult?.pestName === name).length + randomInt(1, 8),
    trend: randomInt(-3, 5),
    severity: ['light', 'medium', 'severe'][i % 3],
  }));

  const realtimeReadings = Array.from({ length: 24 }, (_, i) => {
    const ts = addDays(now, 0);
    ts.setHours(ts.getHours() - (23 - i));
    return {
      time: `${String(ts.getHours()).padStart(2, '0')}:00`,
      flow: parseFloat((12 + Math.sin(i / 24 * Math.PI * 2) * 6 + (Math.random() - 0.5) * 3).toFixed(2)),
      pressure: parseFloat((0.32 + Math.cos(i / 24 * Math.PI * 2) * 0.08 + (Math.random() - 0.5) * 0.02).toFixed(3)),
      moisture: parseFloat((42 + Math.sin(i / 24 * Math.PI * 2 + 0.5) * 12 + (Math.random() - 0.5) * 4).toFixed(1)),
    };
  });

  const deviceTypeNames: Record<string, string> = {
    valve: '电磁阀',
    sprinkler: '喷灌喷头',
    flow_sensor: '流量传感器',
    pressure_sensor: '压力传感器',
    moisture_sensor: '土壤湿度传感器',
  };
  const faultRateByType: Record<string, number> = {};
  Object.entries(deviceTypeNames).forEach(([key, name]) => {
    const typed = devices.filter(d => d.type === key);
    const rate = typed.length > 0 ? typed.reduce((s, d) => s + (d.faultRate || 0), 0) / typed.length * 100 : 0;
    faultRateByType[name] = parseFloat(rate.toFixed(2));
  });

  const abnormalList = devices.filter(d => d.status === 'fault' || d.status === 'offline').slice(0, 8).map(d => ({
    deviceId: d.id,
    deviceName: d.name,
    type: d.type,
    status: d.status,
    greenlandName: greenlands[d.greenlandId - 1]?.name || '未知',
    lastMaintenance: d.lastMaintenance,
  }));

  return {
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
      faultRateByType,
      abnormalList,
      realtimeReadings,
    },
    workOrderTrend,
    healthDistribution,
    workOrderByType,
    lastUpdate: now.toISOString(),
  };
};

router.get('/', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(150, 300);

  try {
    const data = computeDashboardData();
    dashboardState.data = data;
    dashboardState.lastUpdate = new Date().toISOString();
    successResponse(res, data, '获取仪表盘数据成功');
      return;
  } catch (err) {
    errorResponse(res, 500, '获取仪表盘数据失败', err);
      return;
  }
});

router.get('/realtime', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(100, 200);

  try {
    const now = new Date();

    const updates = {
      overview: {
        completionRate: parseFloat((dashboardState.data.overview.completionRate + (Math.random() - 0.5) * 0.5).toFixed(1)),
        avgHealthIndex: parseFloat((dashboardState.data.overview.avgHealthIndex + (Math.random() - 0.5) * 0.3).toFixed(1)),
        alertCount: dashboardState.data.overview.alertCount + (Math.random() > 0.9 ? 1 : 0),
        deviceOnlineRate: parseFloat((dashboardState.data.overview.deviceOnlineRate + (Math.random() - 0.5) * 0.3).toFixed(1)),
      },
      latestReading: {
        time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
        flow: randomFloat(10, 25, 2),
        pressure: randomFloat(0.25, 0.45, 3),
        moisture: randomFloat(35, 60, 1),
      },
      pendingWorkOrders: dashboardState.data.overview.pendingWorkOrders + (Math.random() > 0.8 ? randomInt(-1, 2) : 0),
      todayWorkOrders: dashboardState.data.overview.todayWorkOrders + (Math.random() > 0.7 ? 1 : 0),
      timestamp: now.toISOString(),
    };

    successResponse(res, updates, '获取实时数据成功');
      return;
  } catch (err) {
    errorResponse(res, 500, '获取实时数据失败', err);
      return;
  }
});

export default router;


