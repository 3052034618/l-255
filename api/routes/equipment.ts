import { Router, type Request, type Response } from 'express';
import { db, simulateDelay, getNextId, update, findById, paginate, addAuditLog, formatDate, randomFloat, randomInt } from '../db/database.js';
import { authMiddleware, requireRole, successResponse, errorResponse } from '../middleware/auth.js';
import type { Device, SensorReading, RepairOrder, PaginatedResponse } from '../../shared/types.js';

const router = Router();

const deviceTypeNames: Record<string, string> = {
  valve: '电磁阀',
  sprinkler: '喷灌喷头',
  flow_sensor: '流量传感器',
  pressure_sensor: '压力传感器',
  moisture_sensor: '土壤湿度传感器',
};

const enrichDevice = (device: Device) => {
  const greenland = db.greenlands.find(g => g.id === device.greenlandId);
  return {
    ...device,
    typeName: deviceTypeNames[device.type] || device.type,
    greenlandName: greenland?.name,
  };
};

const enrichRepairOrder = (ro: RepairOrder) => {
  const device = db.devices.find(d => d.id === ro.deviceId);
  const assignee = db.users.find(u => u.id === ro.assigneeId);
  return {
    ...ro,
    deviceName: device?.name,
    deviceTypeName: device ? deviceTypeNames[device.type] : undefined,
    assigneeName: assignee?.realName,
  };
};

router.get('/', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(150, 300);

  try {
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 20;
    const keyword = (req.query.keyword as string) || '';
    const type = req.query.type as string | undefined;
    const status = req.query.status as string | undefined;
    const greenlandId = req.query.greenlandId ? parseInt(req.query.greenlandId as string) : undefined;
    const districtId = req.query.districtId ? parseInt(req.query.districtId as string) : undefined;

    let filtered = db.devices.slice();

    if (keyword) {
      const kw = keyword.toLowerCase();
      filtered = filtered.filter(d =>
        d.name.toLowerCase().includes(kw)
      );
    }

    if (type) {
      filtered = filtered.filter(d => d.type === type);
    }

    if (status) {
      filtered = filtered.filter(d => d.status === status);
    }

    if (greenlandId) {
      filtered = filtered.filter(d => d.greenlandId === greenlandId);
    }

    if (districtId) {
      const greenlandIds = db.greenlands.filter(g => g.districtId === districtId).map(g => g.id);
      filtered = filtered.filter(d => greenlandIds.includes(d.greenlandId));
    }

    const paginated = paginate(filtered, page, pageSize);
    const list = paginated.list.map(enrichDevice);

    const stats = {
      total: filtered.length,
      online: filtered.filter(d => d.status === 'online').length,
      offline: filtered.filter(d => d.status === 'offline').length,
      fault: filtered.filter(d => d.status === 'fault').length,
      byType: {
        valve: filtered.filter(d => d.type === 'valve').length,
        sprinkler: filtered.filter(d => d.type === 'sprinkler').length,
        flow_sensor: filtered.filter(d => d.type === 'flow_sensor').length,
        pressure_sensor: filtered.filter(d => d.type === 'pressure_sensor').length,
        moisture_sensor: filtered.filter(d => d.type === 'moisture_sensor').length,
      },
      onlineRate: parseFloat(
        (filtered.filter(d => d.status === 'online').length / Math.max(filtered.length, 1) * 100).toFixed(1)
      ),
    };

    successResponse(res, {
      total: paginated.total,
      page: paginated.page,
      pageSize: paginated.pageSize,
      totalPages: paginated.totalPages,
      stats,
    } as any, '获取设备列表成功');
  } catch (err) {
    errorResponse(res, 500, '获取设备列表失败', err);
      return;
  }
});

router.get('/stats', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(100, 200);

  try {
    const all = db.devices;

    const faultRateByType: Record<string, number> = {};
    Object.entries(deviceTypeNames).forEach(([key, name]) => {
      const typed = all.filter(d => d.type === key);
      const rate = typed.length > 0 ? typed.reduce((s, d) => s + (d.faultRate || 0), 0) / typed.length * 100 : 0;
      faultRateByType[name] = parseFloat(rate.toFixed(2));
    });

    const recentFaults = db.repairOrders
      .slice()
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5)
      .map(enrichRepairOrder);

    const abnormalList = all
      .filter(d => d.status === 'fault' || d.status === 'offline')
      .slice(0, 10)
      .map(enrichDevice);

    successResponse(res, {
      online: all.filter(d => d.status === 'online').length,
      offline: all.filter(d => d.status === 'offline').length,
      fault: all.filter(d => d.status === 'fault').length,
      onlineRate: parseFloat(
        (all.filter(d => d.status === 'online').length / Math.max(all.length, 1) * 100).toFixed(1)
      ),
      faultRateByType,
      recentFaults,
      abnormalList,
    }, '获取设备统计成功');
  } catch (err) {
    errorResponse(res, 500, '获取设备统计失败', err);
      return;
  }
});

router.get('/:id', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(100, 200);

  try {
    const id = parseInt(req.params.id);
    const device = findById(db.devices, id);

    if (!device) {
      errorResponse(res, 404, '设备不存在');
      return;
    }

    const enriched = enrichDevice(device);
    const greenland = db.greenlands.find(g => g.id === device.greenlandId);
    const readings = db.sensorReadings
      .filter(r => r.deviceId === id)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 96);

    const recentRepairs = db.repairOrders
      .filter(r => r.deviceId === id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5)
      .map(enrichRepairOrder);

    successResponse(res, {
      greenland,
      readings,
      recentRepairs,
    }, '获取设备详情成功');
  } catch (err) {
    errorResponse(res, 500, '获取设备详情失败', err);
      return;
  }
});

router.get('/:id/readings', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(100, 250);

  try {
    const deviceId = parseInt(req.params.id);
    const device = findById(db.devices, deviceId);

    if (!device) {
      errorResponse(res, 404, '设备不存在');
      return;
    }

    const hours = parseInt(req.query.hours as string) || 24;
    const limit = parseInt(req.query.limit as string) || (hours * 2);

    let readings = db.sensorReadings
      .filter(r => r.deviceId === deviceId)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    if (limit > 0) {
      readings = readings.slice(0, limit);
    }

    readings.reverse();

    const abnormalCount = readings.filter(r => r.abnormal).length;
    const avgValue = readings.length > 0
      ? parseFloat((readings.reduce((s, r) => s + r.value, 0) / readings.length).toFixed(2))
      : 0;
    const maxValue = readings.length > 0 ? Math.max(...readings.map(r => r.value)) : 0;
    const minValue = readings.length > 0 ? Math.min(...readings.map(r => r.value)) : 0;

    successResponse(res, {
      readings,
      stats: {
        count: readings.length,
        abnormalCount,
        avgValue,
        maxValue,
        minValue,
        unit: readings[0]?.unit || '',
      },
    }, '获取传感器读数成功');
  } catch (err) {
    errorResponse(res, 500, '获取传感器读数失败', err);
      return;
  }
});

router.post('/:id/control', authMiddleware, requireRole('technician', 'supervisor', 'admin'), async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(300, 500);

  try {
    const id = parseInt(req.params.id);
    const device = findById(db.devices, id);

    if (!device) {
      errorResponse(res, 404, '设备不存在');
      return;
    }

    if (!['valve', 'sprinkler'].includes(device.type)) {
      errorResponse(res, 400, '该设备类型不支持控制');
      return;
    }

    const { action } = req.body;

    if (!['open', 'close'].includes(action)) {
      errorResponse(res, 400, '无效的控制指令');
      return;
    }

    if (req.user) {
      addAuditLog({
        userId: req.user.id,
        username: req.user.username,
        action: 'control',
        resource: 'device',
        resourceId: id,
        details: { action, deviceName: device.name },
      });
    }

    successResponse(res, {
      action,
      success: true,
      timestamp: new Date().toISOString(),
    }, `设备${action === 'open' ? '开启' : '关闭'}成功`);
  } catch (err) {
    errorResponse(res, 500, '设备控制失败', err);
      return;
  }
});

router.get('/repair-orders', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(150, 300);

  try {
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 15;
    const keyword = (req.query.keyword as string) || '';
    const status = req.query.status as string | undefined;
    const priority = req.query.priority as string | undefined;
    const assigneeId = req.query.assigneeId ? parseInt(req.query.assigneeId as string) : undefined;
    const deviceId = req.query.deviceId ? parseInt(req.query.deviceId as string) : undefined;
    const dateFrom = req.query.dateFrom as string | undefined;
    const dateTo = req.query.dateTo as string | undefined;

    let filtered = db.repairOrders.slice();

    if (keyword) {
      const kw = keyword.toLowerCase();
      filtered = filtered.filter(r =>
        r.faultType.toLowerCase().includes(kw) ||
        r.description?.toLowerCase().includes(kw)
      );
    }

    if (status) {
      filtered = filtered.filter(r => r.status === status);
    }

    if (priority) {
      filtered = filtered.filter(r => r.priority === priority);
    }

    if (assigneeId) {
      filtered = filtered.filter(r => r.assigneeId === assigneeId);
    }

    if (deviceId) {
      filtered = filtered.filter(r => r.deviceId === deviceId);
    }

    if (dateFrom) {
      filtered = filtered.filter(r => new Date(r.createdAt) >= new Date(dateFrom));
    }

    if (dateTo) {
      filtered = filtered.filter(r => new Date(r.createdAt) <= new Date(dateTo + 'T23:59:59'));
    }

    filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const paginated = paginate(filtered, page, pageSize);
    const list = paginated.list.map(enrichRepairOrder);

    successResponse(res, {
      total: paginated.total,
      page: paginated.page,
      pageSize: paginated.pageSize,
      totalPages: paginated.totalPages,
    }, '获取维修工单成功');
  } catch (err) {
    errorResponse(res, 500, '获取维修工单失败', err);
      return;
  }
});

router.post('/repair-orders/:id/assign', authMiddleware, requireRole('supervisor', 'admin'), async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(200, 400);

  try {
    const id = parseInt(req.params.id);
    const ro = findById(db.repairOrders, id);

    if (!ro) {
      errorResponse(res, 404, '维修工单不存在');
      return;
    }

    const { assigneeId } = req.body;

    if (!assigneeId) {
      errorResponse(res, 400, '请指定维修人员');
      return;
    }

    const wasReassigned = ro.assigneeId && ro.assigneeId !== parseInt(assigneeId);

    const updated = update(db.repairOrders, id, {
      assigneeId: parseInt(assigneeId),
      status: ro.status === 'pending' ? 'assigned' : ro.status,
      reassigned: ro.reassigned || !!wasReassigned,
    });

    if (req.user && updated) {
      addAuditLog({
        userId: req.user.id,
        username: req.user.username,
        action: 'assign',
        resource: 'repair_order',
        resourceId: id,
        details: { assigneeId: parseInt(assigneeId) },
      });
    }

    successResponse(res, updated ? enrichRepairOrder(updated) : null, '维修工单分配成功');
      return;
  } catch (err) {
    errorResponse(res, 500, '维修工单分配失败', err);
      return;
  }
});

router.post('/repair-orders/:id/complete', authMiddleware, requireRole('technician', 'supervisor', 'admin'), async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(200, 400);

  try {
    const id = parseInt(req.params.id);
    const ro = findById(db.repairOrders, id);

    if (!ro) {
      errorResponse(res, 404, '维修工单不存在');
      return;
    }

    if (['completed', 'closed'].includes(ro.status)) {
      errorResponse(res, 400, '该维修工单已完成');
      return;
    }

    const { remark, actualCost } = req.body;
    const now = new Date();

    const updated = update(db.repairOrders, id, {
      status: 'completed',
      completedAt: formatDate(now),
      remark: remark || ro.remark,
      estimatedCost: actualCost !== undefined ? parseFloat(actualCost) : ro.estimatedCost,
    });

    if (req.user && updated) {
      addAuditLog({
        userId: req.user.id,
        username: req.user.username,
        action: 'complete',
        resource: 'repair_order',
        resourceId: id,
        details: { remark, actualCost },
      });

      const device = db.devices.find(d => d.id === ro.deviceId);
      if (device) {
        update(db.devices, device.id, {
          status: 'online',
          lastMaintenance: formatDate(now),
        });
      }
    }

    successResponse(res, updated ? enrichRepairOrder(updated) : null, '维修工单完成成功');
      return;
  } catch (err) {
    errorResponse(res, 500, '维修工单完成失败', err);
      return;
  }
});

export default router;



