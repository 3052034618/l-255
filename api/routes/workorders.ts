import { Router, type Request, type Response } from 'express';
import { db, simulateDelay, getNextId, insert, update, findById, paginate, addAuditLog, formatDate, addDays, addHours, randomInt, randomFloat } from '../db/database.js';
import { authMiddleware, requireRole, successResponse, errorResponse } from '../middleware/auth.js';
import type { WorkOrder, PaginatedResponse } from '../../shared/types.js';

const router = Router();

const workOrderTypeNames: Record<string, string> = {
  water: '浇水灌溉',
  fertilize: '施肥作业',
  prune: '修剪整形',
  pest_control: '病虫害防治',
};

const enrichWorkOrder = (wo: WorkOrder) => {
  const greenland = db.greenlands.find(g => g.id === wo.greenlandId);
  const district = greenland ? db.districts.find(d => d.id === greenland.districtId) : undefined;
  const assignee = db.users.find(u => u.id === wo.assigneeId);
  const team = db.teams.find(t => t.id === wo.teamId);
  return {
    ...wo,
    greenlandName: greenland?.name,
    districtId: greenland?.districtId,
    districtName: district?.name,
    workOrderTypeLabel: workOrderTypeNames[wo.type] || wo.type,
    assigneeName: assignee?.realName,
    teamName: team?.name,
  };
};

const runTimeoutCheck = () => {
  const now = new Date();
  db.workOrders.forEach(wo => {
    if ((wo.status === 'pending' || wo.status === 'in_progress') && wo.deadline) {
      const deadline = new Date(wo.deadline);
      if (now > deadline && !wo.escalated) {
        wo.escalated = true;
        wo.status = 'escalated';
        addAuditLog({
          userId: 0,
          username: 'system',
          action: 'timeout_escalate',
          resource: 'work_order',
          resourceId: wo.id,
          details: { reason: '工单超时自动升级', deadline: wo.deadline },
        });
      }
    }
  });
};

router.get('/', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(150, 300);

  try {
    runTimeoutCheck();

    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 15;
    const keyword = (req.query.keyword as string) || '';
    const status = req.query.status as string | undefined;
    const type = req.query.type as string | undefined;
    const priority = req.query.priority as string | undefined;
    const teamId = req.query.teamId ? parseInt(req.query.teamId as string) : undefined;
    const assigneeId = req.query.assigneeId ? parseInt(req.query.assigneeId as string) : undefined;
    const greenlandId = req.query.greenlandId ? parseInt(req.query.greenlandId as string) : undefined;
    const districtId = req.query.districtId ? parseInt(req.query.districtId as string) : undefined;
    const dateFrom = req.query.dateFrom as string | undefined;
    const dateTo = req.query.dateTo as string | undefined;
    const escalated = req.query.escalated as string | undefined;

    let filtered = db.workOrders.slice();

    if (req.user) {
      const role = req.user.role;
      if (role === 'worker') {
        filtered = filtered.filter(w => w.assigneeId === req.user!.id);
      } else if (role === 'supervisor' || role === 'technician') {
        const userDistrictIds = req.user.districtIds || [];
        const greenlandIds = db.greenlands.filter(g => userDistrictIds.includes(g.districtId)).map(g => g.id);
        filtered = filtered.filter(w => greenlandIds.includes(w.greenlandId));
      }
    }

    if (keyword) {
      const kw = keyword.toLowerCase();
      filtered = filtered.filter(w =>
        w.title.toLowerCase().includes(kw) ||
        w.content.toLowerCase().includes(kw) ||
        w.qrCode.toLowerCase().includes(kw)
      );
    }

    if (status) {
      filtered = filtered.filter(w => w.status === status);
    }

    if (type) {
      filtered = filtered.filter(w => w.type === type);
    }

    if (priority) {
      filtered = filtered.filter(w => w.priority === priority);
    }

    if (teamId) {
      filtered = filtered.filter(w => w.teamId === teamId);
    }

    if (assigneeId) {
      filtered = filtered.filter(w => w.assigneeId === assigneeId);
    }

    if (greenlandId) {
      filtered = filtered.filter(w => w.greenlandId === greenlandId);
    }

    if (districtId) {
      const greenlandIds = db.greenlands.filter(g => g.districtId === districtId).map(g => g.id);
      filtered = filtered.filter(w => greenlandIds.includes(w.greenlandId));
    }

    if (dateFrom) {
      filtered = filtered.filter(w => new Date(w.planTime) >= new Date(dateFrom));
    }

    if (dateTo) {
      filtered = filtered.filter(w => new Date(w.planTime) <= new Date(dateTo + 'T23:59:59'));
    }

    if (escalated !== undefined) {
      filtered = filtered.filter(w => w.escalated === (escalated === 'true'));
    }

    filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const paginated = paginate(filtered, page, pageSize);
    const list = paginated.list.map(enrichWorkOrder);
    const records = list;

    const stats = {
      total: filtered.length,
      pending: filtered.filter(w => w.status === 'pending').length,
      in_progress: filtered.filter(w => w.status === 'in_progress').length,
      completed: filtered.filter(w => w.status === 'completed' || w.status === 'closed').length,
      escalated: filtered.filter(w => w.escalated).length,
      today: filtered.filter(w => {
        const d = new Date(w.planTime);
        return d.toDateString() === new Date().toDateString();
      }).length,
    };

    successResponse(res, {
      total: paginated.total,
      page: paginated.page,
      pageSize: paginated.pageSize,
      totalPages: paginated.totalPages,
      list,
      records,
      stats,
    } as any, '获取工单列表成功');
  } catch (err) {
    errorResponse(res, 500, '获取工单列表失败', err);
      return;
  }
});

router.get('/stats', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(100, 200);

  try {
    const all = db.workOrders;
    const today = new Date();
    const todayStr = today.toDateString();

    const stats = {
      total: all.length,
      byStatus: {
        pending: all.filter(w => w.status === 'pending').length,
        in_progress: all.filter(w => w.status === 'in_progress').length,
        completed: all.filter(w => w.status === 'completed').length,
        escalated: all.filter(w => w.status === 'escalated').length,
        closed: all.filter(w => w.status === 'closed').length,
      },
      byPriority: {
        low: all.filter(w => w.priority === 'low').length,
        medium: all.filter(w => w.priority === 'medium').length,
        high: all.filter(w => w.priority === 'high').length,
      },
      byType: {
        water: all.filter(w => w.type === 'water').length,
        fertilize: all.filter(w => w.type === 'fertilize').length,
        prune: all.filter(w => w.type === 'prune').length,
        pest_control: all.filter(w => w.type === 'pest_control').length,
      },
      today: {
        planned: all.filter(w => new Date(w.planTime).toDateString() === todayStr).length,
        completed: all.filter(w => w.actualEnd && new Date(w.actualEnd).toDateString() === todayStr).length,
      },
      completionRate: parseFloat(
        (all.filter(w => w.status === 'completed' || w.status === 'closed').length / all.length * 100).toFixed(1)
      ),
    };

    successResponse(res, stats, '获取工单统计成功');
      return;
  } catch (err) {
    errorResponse(res, 500, '获取工单统计失败', err);
      return;
  }
});

router.get('/:id', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(100, 200);

  try {
    runTimeoutCheck();

    const id = parseInt(req.params.id);
    const workOrder = findById(db.workOrders, id);

    if (!workOrder) {
      errorResponse(res, 404, '工单不存在');
      return;
    }

    const enriched = enrichWorkOrder(workOrder);
    const greenland = db.greenlands.find(g => g.id === workOrder.greenlandId);
    const careStandard = greenland ? db.careStandards.find(s => s.id === greenland.standardId) : null;
    const relatedPlants = greenland
      ? greenland.plantIds.map(pid => db.plants.find(p => p.id === pid)).filter(Boolean)
      : [];
    const escalationHistory = db.escalationLogs
      .filter(log => log.workOrderId === id)
      .sort((a, b) => new Date(b.escalatedAt).getTime() - new Date(a.escalatedAt).getTime())
      .map(log => ({
        id: log.id,
        workOrderId: log.workOrderId,
        type: log.type,
        escalatedAt: log.escalatedAt,
        originalStatus: log.originalStatus,
        reason: log.reason,
        notifiedSupervisorId: log.notifiedSupervisorId,
        notifiedSupervisorName: log.supervisorName,
        handledAt: log.handledAt,
        handledBy: log.handledBy,
        resolution: log.resolution,
      }));

    successResponse(res, {
      ...enriched,
      greenland,
      careStandard,
      relatedPlants,
      escalationHistory,
    }, '获取工单详情成功');
  } catch (err) {
    errorResponse(res, 500, '获取工单详情失败', err);
      return;
  }
});

router.post('/generate', authMiddleware, requireRole('supervisor', 'admin'), async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(500, 1000);

  try {
    const { greenlandId, type, startDate, days, autoAssign } = req.body;
    const now = new Date();
    const start = startDate ? new Date(startDate) : now;
    const numDays = days || 7;
    const types: WorkOrder['type'][] = type ? [type] : ['water', 'fertilize', 'prune', 'pest_control'];

    const greenlands = greenlandId ? [db.greenlands.find(g => g.id === parseInt(greenlandId))].filter(Boolean) : db.greenlands.slice(0, 5);
    const workerIds = db.users.filter(u => u.role === 'worker').map(u => u.id);

    let generatedCount = 0;
    const generated: WorkOrder[] = [];

    for (let d = 0; d < numDays; d++) {
      const planDate = addDays(start, d);
      for (const gl of greenlands) {
        if (!gl) continue;
        for (const t of types) {
          if (Math.random() > 0.3) continue;
          const planTime = addHours(planDate, randomInt(6, 18));
          const deadline = addHours(planTime, randomInt(24, 72));
          const priorityList: WorkOrder['priority'][] = ['low', 'medium', 'medium', 'high'];
          const teamId = randomInt(1, 3);
          const assigneeId = autoAssign ? workerIds[randomInt(0, workerIds.length - 1)] : workerIds[(d + gl.id) % workerIds.length];

          const wo = insert(db.workOrders, {
            greenlandId: gl.id,
            type: t,
            title: `${gl.name}-${workOrderTypeNames[t]}`,
            content: `按照养护标准进行${workOrderTypeNames[t]}作业，注意观察植物生长状况，发现异常及时上报。`,
            priority: priorityList[randomInt(0, priorityList.length - 1)],
            status: 'pending',
            assigneeId,
            teamId,
            planTime: formatDate(planTime),
            deadline: formatDate(deadline),
            qrCode: `WO${String(getNextId(db.workOrders)).padStart(6, '0')}`,
            escalated: false,
            createdAt: formatDate(now),
          });
          generated.push(wo);
          generatedCount++;
        }
      }
    }

    if (req.user) {
      addAuditLog({
        userId: req.user.id,
        username: req.user.username,
        action: 'create',
        resource: 'work_order',
        details: { count: generatedCount, type, greenlandId, days: numDays },
      });
    }

    successResponse(res, {
      generated: generated.slice(0, 20).map(enrichWorkOrder),
    }, `成功生成${generatedCount}条工单`);
  } catch (err) {
    errorResponse(res, 500, '工单生成失败', err);
      return;
  }
});

router.post('/:id/checkin', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(200, 400);

  try {
    const id = parseInt(req.params.id);
    const workOrder = findById(db.workOrders, id);

    if (!workOrder) {
      errorResponse(res, 404, '工单不存在');
      return;
    }

    if (req.user && workOrder.assigneeId !== req.user.id && !['supervisor', 'admin'].includes(req.user.role)) {
      errorResponse(res, 403, '只能为分配给您的工单打卡');
      return;
    }

    if (workOrder.status !== 'pending' && workOrder.status !== 'in_progress') {
      errorResponse(res, 400, `当前工单状态(${workOrder.status})不允许打卡`);
      return;
    }

    const { latitude, longitude } = req.body;
    const now = new Date();

    const updated = update(db.workOrders, id, {
      status: 'in_progress',
      actualStart: formatDate(now),
    });

    if (req.user && updated) {
      addAuditLog({
        userId: req.user.id,
        username: req.user.username,
        action: 'checkin',
        resource: 'work_order',
        resourceId: id,
        details: { latitude, longitude, time: now.toISOString() },
      });
    }

    successResponse(res, updated ? enrichWorkOrder(updated) : null, '打卡成功');
      return;
  } catch (err) {
    errorResponse(res, 500, '打卡失败', err);
      return;
  }
});

router.post('/:id/complete', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(200, 400);

  try {
    const id = parseInt(req.params.id);
    const workOrder = findById(db.workOrders, id);

    if (!workOrder) {
      errorResponse(res, 404, '工单不存在');
      return;
    }

    if (req.user && workOrder.assigneeId !== req.user.id && !['supervisor', 'admin'].includes(req.user.role)) {
      errorResponse(res, 403, '只能完成分配给您的工单');
      return;
    }

    if (workOrder.status !== 'in_progress') {
      errorResponse(res, 400, `当前工单状态(${workOrder.status})不允许完成，请先打卡`);
      return;
    }

    const { photos, workHours, notes } = req.body;
    const now = new Date();
    const actualStart = workOrder.actualStart ? new Date(workOrder.actualStart) : now;
    const hours = workHours || parseFloat(((now.getTime() - actualStart.getTime()) / 3600000).toFixed(1));

    const updated = update(db.workOrders, id, {
      status: 'completed',
      actualEnd: formatDate(now),
      workHours: hours,
      photos: photos || workOrder.photos,
    });

    if (req.user && updated) {
      addAuditLog({
        userId: req.user.id,
        username: req.user.username,
        action: 'complete',
        resource: 'work_order',
        resourceId: id,
        details: { workHours: hours, notes, photoCount: photos?.length || 0 },
      });
    }

    successResponse(res, updated ? enrichWorkOrder(updated) : null, '工单完成成功');
      return;
  } catch (err) {
    errorResponse(res, 500, '工单完成失败', err);
      return;
  }
});

router.post('/:id/assign', authMiddleware, requireRole('supervisor', 'admin'), async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(200, 400);

  try {
    const id = parseInt(req.params.id);
    const workOrder = findById(db.workOrders, id);

    if (!workOrder) {
      errorResponse(res, 404, '工单不存在');
      return;
    }

    const { assigneeId, teamId } = req.body;

    if (!assigneeId && !teamId) {
      errorResponse(res, 400, '请指定分配人员或班组');
      return;
    }

    const updates: Partial<WorkOrder> = {};
    if (assigneeId) updates.assigneeId = parseInt(assigneeId);
    if (teamId) updates.teamId = parseInt(teamId);

    const updated = update(db.workOrders, id, updates);

    if (req.user && updated) {
      addAuditLog({
        userId: req.user.id,
        username: req.user.username,
        action: 'assign',
        resource: 'work_order',
        resourceId: id,
        details: req.body,
      });
    }

    successResponse(res, updated ? enrichWorkOrder(updated) : null, '工单分配成功');
      return;
  } catch (err) {
    errorResponse(res, 500, '工单分配失败', err);
      return;
  }
});

router.post('/:id/escalate', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(200, 400);

  try {
    const id = parseInt(req.params.id);
    const workOrder = findById(db.workOrders, id);

    if (!workOrder) {
      errorResponse(res, 404, '工单不存在');
      return;
    }

    if (workOrder.escalated) {
      errorResponse(res, 400, '工单已经升级过了');
      return;
    }

    if (req.user && workOrder.assigneeId !== req.user.id && !['technician', 'supervisor', 'admin'].includes(req.user.role)) {
      errorResponse(res, 403, '只有技术人员或负责人可以升级工单');
      return;
    }

    const { reason } = req.body;

    const updated = update(db.workOrders, id, {
      status: 'escalated',
      escalated: true,
    });

    if (req.user && updated) {
      addAuditLog({
        userId: req.user.id,
        username: req.user.username,
        action: 'escalate',
        resource: 'work_order',
        resourceId: id,
        details: { reason },
      });
    }

    successResponse(res, updated ? enrichWorkOrder(updated) : null, '工单已升级');
      return;
  } catch (err) {
    errorResponse(res, 500, '工单升级失败', err);
      return;
  }
});

router.put('/:id', authMiddleware, requireRole('supervisor', 'admin'), async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(200, 400);

  try {
    const id = parseInt(req.params.id);
    const existing = findById(db.workOrders, id);

    if (!existing) {
      errorResponse(res, 404, '工单不存在');
      return;
    }

    const allowedFields = ['title', 'content', 'priority', 'planTime', 'deadline', 'status', 'assigneeId', 'teamId'];
    const updates: any = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const updated = update(db.workOrders, id, updates);

    if (req.user && updated) {
      addAuditLog({
        userId: req.user.id,
        username: req.user.username,
        action: 'update',
        resource: 'work_order',
        resourceId: id,
        details: req.body,
      });
    }

    successResponse(res, updated ? enrichWorkOrder(updated) : null, '工单更新成功');
      return;
  } catch (err) {
    errorResponse(res, 500, '工单更新失败', err);
      return;
  }
});

export default router;


