import { Router, type Request, type Response } from 'express';
import {
  db,
  simulateDelay,
  getNextId,
  update,
  findById,
  paginate,
  addAuditLog,
  formatDate,
  runTimeoutCheck,
} from '../db/database.js';
import { authMiddleware, requireRole, successResponse, errorResponse } from '../middleware/auth.js';
import type { Device, RepairOrder, PaginatedResponse, User } from '../../shared/types.js';
import type { RepairReassignmentLog } from '../db/database.js';

const router = Router();

const deviceTypeNames: Record<string, string> = {
  valve: '电磁阀',
  sprinkler: '喷灌喷头',
  flow_sensor: '流量传感器',
  pressure_sensor: '压力传感器',
  moisture_sensor: '土壤湿度传感器',
};

const getDistrictIdsByUser = (user: User): number[] => {
  if (user.role === 'admin') {
    return db.districts.map(d => d.id);
  }
  if (user.areaId) {
    return [user.areaId];
  }
  const teams = db.teams.filter(t => t.memberIds?.includes(user.id));
  return teams.map(t => t.districtId).filter((id): id is number => id !== undefined);
};

const enrichDevice = (device: Device) => {
  const greenland = db.greenlands.find(g => g.id === device.greenlandId);
  const district = greenland ? db.districts.find(d => d.id === greenland.districtId) : undefined;
  const readings = db.sensorReadings.filter(r => r.deviceId === device.id);
  const lastReading = readings.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];

  return {
    ...device,
    typeName: deviceTypeNames[device.type] || device.type,
    greenlandName: greenland?.name,
    districtName: district?.name,
    districtId: greenland?.districtId,
    readingCount: readings.length,
    abnormalCount: readings.filter(r => r.abnormal).length,
    lastReadingTime: lastReading?.timestamp,
  };
};

const enrichRepairOrder = (ro: RepairOrder) => {
  const device = db.devices.find(d => d.id === ro.deviceId);
  const greenland = device ? db.greenlands.find(g => g.id === device.greenlandId) : undefined;
  const district = greenland ? db.districts.find(d => d.id === greenland.districtId) : undefined;
  const assignee = db.users.find(u => u.id === ro.assigneeId);

  return {
    ...ro,
    deviceName: device?.name,
    deviceType: device?.type,
    deviceTypeName: device ? deviceTypeNames[device.type] : undefined,
    greenlandName: greenland?.name,
    districtName: district?.name,
    districtId: greenland?.districtId,
    assigneeName: assignee?.realName,
  };
};

router.get('/repair-orders', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(150, 300);

  try {
    runTimeoutCheck();

    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 15;
    const keyword = (req.query.keyword as string) || '';
    const status = req.query.status as string | undefined;
    const priority = req.query.priority as string | undefined;
    const deviceType = req.query.deviceType as string | undefined;
    const assigneeId = req.query.assigneeId ? parseInt(req.query.assigneeId as string) : undefined;
    const districtId = req.query.districtId ? parseInt(req.query.districtId as string) : undefined;
    const reassigned = req.query.reassigned as string | undefined;

    let filtered = db.repairOrders.slice();

    if (req.user) {
      const userDistrictIds = getDistrictIdsByUser(req.user);
      if (req.user.role === 'worker') {
        filtered = filtered.filter(r => r.assigneeId === req.user!.id);
      } else if (req.user.role === 'supervisor' || req.user.role === 'technician') {
        filtered = filtered.filter(r => {
          const device = db.devices.find(d => d.id === r.deviceId);
          if (!device) return false;
          const greenland = db.greenlands.find(g => g.id === device.greenlandId);
          return greenland ? userDistrictIds.includes(greenland.districtId) : false;
        });
      }
    }

    if (keyword) {
      const kw = keyword.toLowerCase();
      filtered = filtered.filter(r => {
        const device = db.devices.find(d => d.id === r.deviceId);
        return (
          r.faultType.toLowerCase().includes(kw) ||
          r.description?.toLowerCase().includes(kw) ||
          device?.name.toLowerCase().includes(kw)
        );
      });
    }

    if (status) {
      filtered = filtered.filter(r => r.status === status);
    }

    if (priority) {
      filtered = filtered.filter(r => r.priority === priority);
    }

    if (deviceType) {
      filtered = filtered.filter(r => {
        const device = db.devices.find(d => d.id === r.deviceId);
        return device?.type === deviceType;
      });
    }

    if (assigneeId) {
      filtered = filtered.filter(r => r.assigneeId === assigneeId);
    }

    if (districtId) {
      filtered = filtered.filter(r => {
        const device = db.devices.find(d => d.id === r.deviceId);
        if (!device) return false;
        const greenland = db.greenlands.find(g => g.id === device.greenlandId);
        return greenland?.districtId === districtId;
      });
    }

    if (reassigned !== undefined) {
      const isReassigned = reassigned === 'true' || reassigned === '1';
      filtered = filtered.filter(r => r.reassigned === isReassigned);
    }

    filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const paginated = paginate(filtered, page, pageSize);
    const list = paginated.list.map(enrichRepairOrder);

    const byStatus: Record<string, number> = {};
    filtered.forEach(r => {
      byStatus[r.status] = (byStatus[r.status] || 0) + 1;
    });

    const timeoutPendingCount = filtered.filter(r => {
      if (r.status !== 'pending' && r.status !== 'assigned') return false;
      const hoursSinceCreated = (Date.now() - new Date(r.createdAt).getTime()) / (1000 * 60 * 60);
      return hoursSinceCreated >= 2;
    }).length;

    const reassignedCount = filtered.filter(r => r.reassigned).length;

    const stats = {
      byStatus,
      timeoutPendingCount,
      reassignedCount,
    };

    successResponse(res, {
      records: list,
      list,
      total: paginated.total,
      page: paginated.page,
      totalPages: paginated.totalPages,
      stats,
    }, '获取维修工单列表成功');
  } catch (err) {
    errorResponse(res, 500, '获取维修工单列表失败', err);
    return;
  }
});

router.get('/repair-orders/stats', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(100, 200);

  try {
    runTimeoutCheck();

    let filtered = db.repairOrders.slice();

    if (req.user) {
      const userDistrictIds = getDistrictIdsByUser(req.user);
      if (req.user.role === 'worker') {
        filtered = filtered.filter(r => r.assigneeId === req.user!.id);
      } else if (req.user.role === 'supervisor' || req.user.role === 'technician') {
        filtered = filtered.filter(r => {
          const device = db.devices.find(d => d.id === r.deviceId);
          if (!device) return false;
          const greenland = db.greenlands.find(g => g.id === device.greenlandId);
          return greenland ? userDistrictIds.includes(greenland.districtId) : false;
        });
      }
    }

    const byStatus: Record<string, number> = {
      pending: 0,
      assigned: 0,
      in_progress: 0,
      completed: 0,
      closed: 0,
      reassigned: 0,
      timeout: 0,
    };
    filtered.forEach(r => {
      byStatus[r.status] = (byStatus[r.status] || 0) + 1;
    });

    const byPriority: Record<string, number> = {};
    filtered.forEach(r => {
      byPriority[r.priority] = (byPriority[r.priority] || 0) + 1;
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayCreated = filtered.filter(r => new Date(r.createdAt) >= today).length;
    const todayCompleted = filtered.filter(r => r.completedAt && new Date(r.completedAt) >= today).length;

    successResponse(res, {
      total: filtered.length,
      byStatus,
      byPriority,
      todayCreated,
      todayCompleted,
    }, '获取维修工单统计成功');
  } catch (err) {
    errorResponse(res, 500, '获取维修工单统计失败', err);
    return;
  }
});

router.get('/repair-orders/faults', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(100, 200);

  try {
    runTimeoutCheck();

    let filtered = db.repairOrders.slice();

    if (req.user) {
      const userDistrictIds = getDistrictIdsByUser(req.user);
      if (req.user.role === 'worker') {
        filtered = filtered.filter(r => r.assigneeId === req.user!.id);
      } else if (req.user.role === 'supervisor' || req.user.role === 'technician') {
        filtered = filtered.filter(r => {
          const device = db.devices.find(d => d.id === r.deviceId);
          if (!device) return false;
          const greenland = db.greenlands.find(g => g.id === device.greenlandId);
          return greenland ? userDistrictIds.includes(greenland.districtId) : false;
        });
      }
    }

    const faultTypeCounts: Record<string, number> = {};
    filtered.forEach(r => {
      faultTypeCounts[r.faultType] = (faultTypeCounts[r.faultType] || 0) + 1;
    });

    const topFaults = Object.entries(faultTypeCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const deviceTypeFaults: Record<string, number> = {};
    filtered.forEach(r => {
      const device = db.devices.find(d => d.id === r.deviceId);
      if (device) {
        const typeName = deviceTypeNames[device.type] || device.type;
        deviceTypeFaults[typeName] = (deviceTypeFaults[typeName] || 0) + 1;
      }
    });

    successResponse(res, {
      topFaults,
      deviceTypeFaults,
    }, '获取故障统计成功');
  } catch (err) {
    errorResponse(res, 500, '获取故障统计失败', err);
    return;
  }
});

router.get('/repair-orders/:id', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(100, 200);

  try {
    runTimeoutCheck();

    const id = parseInt(req.params.id);
    const repairOrder = findById(db.repairOrders, id);

    if (!repairOrder) {
      errorResponse(res, 404, '维修工单不存在');
      return;
    }

    const device = db.devices.find(d => d.id === repairOrder.deviceId);
    const greenland = device ? db.greenlands.find(g => g.id === device.greenlandId) : undefined;
    const district = greenland ? db.districts.find(d => d.id === greenland.districtId) : undefined;

    const reassignmentHistory = db.reassignmentLogs
      .filter(l => l.repairOrderId === id)
      .sort((a, b) => new Date(b.reassignedAt).getTime() - new Date(a.reassignedAt).getTime());

    const deviceWithDetails = device ? {
      ...device,
      typeName: deviceTypeNames[device.type] || device.type,
      greenlandName: greenland?.name,
      districtName: district?.name,
    } : undefined;

    const greenlandBasic = greenland ? {
      id: greenland.id,
      name: greenland.name,
      address: greenland.address,
      area: greenland.area,
      districtId: greenland.districtId,
      districtName: district?.name,
    } : undefined;

    successResponse(res, {
      repairOrder: enrichRepairOrder(repairOrder),
      device: deviceWithDetails,
      greenland: greenlandBasic,
      reassignmentHistory,
    }, '获取维修工单详情成功');
  } catch (err) {
    errorResponse(res, 500, '获取维修工单详情失败', err);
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

    const { assigneeId, reason } = req.body;

    if (!assigneeId) {
      errorResponse(res, 400, '请指定维修人员');
      return;
    }

    const newAssigneeId = parseInt(assigneeId);
    const newAssignee = db.users.find(u => u.id === newAssigneeId);
    if (!newAssignee) {
      errorResponse(res, 400, '指定的维修人员不存在');
      return;
    }

    const fromAssignee = db.users.find(u => u.id === ro.assigneeId);
    const wasReassigned = ro.assigneeId && ro.assigneeId !== newAssigneeId;
    const isTimeout = !!ro.timeout;

    const reassignmentLog: RepairReassignmentLog = {
      id: getNextId(db.reassignmentLogs),
      repairOrderId: id,
      type: isTimeout ? 'timeout' : 'manual',
      reassignedAt: formatDate(new Date()),
      originalAssigneeId: ro.assigneeId,
      originalAssigneeName: fromAssignee?.realName || '未知',
      newAssigneeId: newAssigneeId,
      newAssigneeName: newAssignee.realName,
      reason: reason || (wasReassigned ? '手动转派' : '首次派单'),
      times: (ro.reassignmentCount || 0) + 1,
    };
    db.reassignmentLogs.push(reassignmentLog);

    const updated = update(db.repairOrders, id, {
      assigneeId: newAssigneeId,
      status: ro.status === 'pending' ? 'assigned' : wasReassigned ? 'reassigned' as any : ro.status,
      reassigned: ro.reassigned || !!wasReassigned,
      reassignmentCount: (ro.reassignmentCount || 0) + 1,
    } as any);

    if (req.user && updated) {
      addAuditLog({
        userId: req.user.id,
        username: req.user.username,
        action: 'assign',
        resource: 'repair_order',
        resourceId: id,
        details: {
          assigneeId: newAssigneeId,
          assigneeName: newAssignee.realName,
          reason,
          type: reassignmentLog.type,
        },
      });
    }

    successResponse(res, {
      repairOrder: updated ? enrichRepairOrder(updated) : null,
      reassignmentLog,
    }, '维修工单分配成功');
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
    } as any);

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

router.get('/stats', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(100, 200);

  try {
    runTimeoutCheck();

    let all = db.devices.slice();

    if (req.user && req.user.role !== 'admin') {
      const userDistrictIds = getDistrictIdsByUser(req.user);
      all = all.filter(d => {
        const greenland = db.greenlands.find(g => g.id === d.greenlandId);
        return greenland ? userDistrictIds.includes(greenland.districtId) : false;
      });
    }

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
      total: all.length,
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

router.get('/faults', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(100, 200);

  try {
    runTimeoutCheck();

    let devices = db.devices.filter(d => d.status === 'fault');

    if (req.user && req.user.role !== 'admin') {
      const userDistrictIds = getDistrictIdsByUser(req.user);
      devices = devices.filter(d => {
        const greenland = db.greenlands.find(g => g.id === d.greenlandId);
        return greenland ? userDistrictIds.includes(greenland.districtId) : false;
      });
    }

    const list = devices.map(enrichDevice);

    successResponse(res, {
      list,
      total: list.length,
    }, '获取故障设备列表成功');
  } catch (err) {
    errorResponse(res, 500, '获取故障设备列表失败', err);
    return;
  }
});

router.get('/', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(150, 300);

  try {
    runTimeoutCheck();

    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 20;
    const keyword = (req.query.keyword as string) || '';
    const type = req.query.type as string | undefined;
    const status = req.query.status as string | undefined;
    const greenlandId = req.query.greenlandId ? parseInt(req.query.greenlandId as string) : undefined;
    const districtId = req.query.districtId ? parseInt(req.query.districtId as string) : undefined;

    let filtered = db.devices.slice();

    if (req.user && req.user.role !== 'admin') {
      const userDistrictIds = getDistrictIdsByUser(req.user);
      filtered = filtered.filter(d => {
        const greenland = db.greenlands.find(g => g.id === d.greenlandId);
        return greenland ? userDistrictIds.includes(greenland.districtId) : false;
      });
    }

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
      records: list,
      list,
      total: paginated.total,
      page: paginated.page,
      pageSize: paginated.pageSize,
      totalPages: paginated.totalPages,
      stats,
    }, '获取设备列表成功');
  } catch (err) {
    errorResponse(res, 500, '获取设备列表失败', err);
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
    const district = greenland ? db.districts.find(d => d.id === greenland.districtId) : undefined;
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
      device: enriched,
      greenland: greenland ? {
        ...greenland,
        districtName: district?.name,
      } : undefined,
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

export default router;
