import { Router, type Request, type Response } from 'express';
import { db, simulateDelay, getNextId, insert, update, findById, paginate, addAuditLog, formatDate, randomInt, randomFloat } from '../db/database.js';
import { authMiddleware, requireRole, successResponse, errorResponse } from '../middleware/auth.js';
import type { PestAlert, PaginatedResponse, PestAIResult, PesticideRecommendation } from '../../shared/types.js';

const router = Router();

const pestNames = ['蚜虫', '红蜘蛛', '天牛', '介壳虫', '白粉病', '黑斑病', '叶锈病', '灰霉病', '根腐病', '叶斑病'];
const pesticides: PesticideRecommendation[] = [
  { pesticide: '吡虫啉', dosage: '2000倍液', dilution: '1:2000', estimatedCost: 120 },
  { pesticide: '多菌灵', dosage: '800倍液', dilution: '1:800', estimatedCost: 80 },
  { pesticide: '代森锰锌', dosage: '600倍液', dilution: '1:600', estimatedCost: 150 },
  { pesticide: '阿维菌素', dosage: '3000倍液', dilution: '1:3000', estimatedCost: 200 },
  { pesticide: '百菌清', dosage: '750倍液', dilution: '1:750', estimatedCost: 100 },
];

const enrichPestAlert = (pa: PestAlert) => {
  const greenland = db.greenlands.find(g => g.id === pa.greenlandId);
  const reporter = db.users.find(u => u.id === pa.reporterId);
  const technician = pa.approvalResult?.technicianId
    ? db.users.find(u => u.id === pa.approvalResult!.technicianId)
    : undefined;
  return {
    ...pa,
    greenlandName: greenland?.name,
    reporterName: reporter?.realName,
    technicianName: technician?.realName,
  };
};

const generateAIResult = (): PestAIResult => {
  const severities: ('light' | 'medium' | 'severe')[] = ['light', 'medium', 'severe'];
  const pest = pestNames[randomInt(0, pestNames.length - 1)];
  const idx = randomInt(0, pesticides.length - 1);
  return {
    pestName: pest,
    confidence: randomFloat(0.78, 0.99),
    severity: severities[randomInt(0, 2)],
    recommended: [
      pesticides[idx],
      pesticides[(idx + 1) % pesticides.length],
    ],
  };
};

router.get('/', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(150, 300);

  try {
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 15;
    const keyword = (req.query.keyword as string) || '';
    const status = req.query.status as string | undefined;
    const greenlandId = req.query.greenlandId ? parseInt(req.query.greenlandId as string) : undefined;
    const districtId = req.query.districtId ? parseInt(req.query.districtId as string) : undefined;
    const severity = req.query.severity as string | undefined;
    const reporterId = req.query.reporterId ? parseInt(req.query.reporterId as string) : undefined;
    const dateFrom = req.query.dateFrom as string | undefined;
    const dateTo = req.query.dateTo as string | undefined;

    let filtered = db.pestAlerts.slice();

    if (keyword) {
      const kw = keyword.toLowerCase();
      filtered = filtered.filter(p =>
        p.aiResult?.pestName?.toLowerCase().includes(kw)
      );
    }

    if (status) {
      filtered = filtered.filter(p => p.status === status);
    }

    if (greenlandId) {
      filtered = filtered.filter(p => p.greenlandId === greenlandId);
    }

    if (districtId) {
      const greenlandIds = db.greenlands.filter(g => g.districtId === districtId).map(g => g.id);
      filtered = filtered.filter(p => greenlandIds.includes(p.greenlandId));
    }

    if (severity) {
      filtered = filtered.filter(p => p.aiResult?.severity === severity);
    }

    if (reporterId) {
      filtered = filtered.filter(p => p.reporterId === reporterId);
    }

    if (dateFrom) {
      filtered = filtered.filter(p => new Date(p.createdAt) >= new Date(dateFrom));
    }

    if (dateTo) {
      filtered = filtered.filter(p => new Date(p.createdAt) <= new Date(dateTo + 'T23:59:59'));
    }

    filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const paginated = paginate(filtered, page, pageSize);
    const list = paginated.list.map(enrichPestAlert);

    const stats = {
      total: filtered.length,
      pending_identify: filtered.filter(p => p.status === 'pending_identify').length,
      identified: filtered.filter(p => p.status === 'identified').length,
      pending_approval: filtered.filter(p => p.status === 'pending_approval').length,
      in_treatment: filtered.filter(p => p.status === 'in_treatment').length,
      pending_recheck: filtered.filter(p => p.status === 'pending_recheck').length,
      closed: filtered.filter(p => p.status === 'closed').length,
    };

    successResponse(res, {
      total: paginated.total,
      page: paginated.page,
      pageSize: paginated.pageSize,
      totalPages: paginated.totalPages,
      stats,
    } as any, '获取病虫害预警列表成功');
  } catch (err) {
    errorResponse(res, 500, '获取病虫害预警列表失败', err);
      return;
  }
});

router.get('/stats', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(100, 200);

  try {
    const all = db.pestAlerts;
    const byPestName: Record<string, number> = {};
    const bySeverity: Record<string, number> = { light: 0, medium: 0, severe: 0 };

    all.forEach(p => {
      if (p.aiResult?.pestName) {
        byPestName[p.aiResult.pestName] = (byPestName[p.aiResult.pestName] || 0) + 1;
      }
      if (p.aiResult?.severity) {
        bySeverity[p.aiResult.severity]++;
      }
    });

    const ranking = Object.entries(byPestName)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([name, count]) => ({
        name,
        count,
        trend: randomInt(-3, 5),
      }));

    const now = new Date();
    const thisMonth = all.filter(p => {
      const d = new Date(p.createdAt);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length;

    successResponse(res, {
      thisMonth,
      byStatus: {
        pending_identify: all.filter(p => p.status === 'pending_identify').length,
        identified: all.filter(p => p.status === 'identified').length,
        pending_approval: all.filter(p => p.status === 'pending_approval').length,
        in_treatment: all.filter(p => p.status === 'in_treatment').length,
        pending_recheck: all.filter(p => p.status === 'pending_recheck').length,
        closed: all.filter(p => p.status === 'closed').length,
      },
      bySeverity,
      ranking,
    }, '获取病虫害统计成功');
  } catch (err) {
    errorResponse(res, 500, '获取病虫害统计失败', err);
      return;
  }
});

router.get('/:id', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(100, 200);

  try {
    const id = parseInt(req.params.id);
    const alert = findById(db.pestAlerts, id);

    if (!alert) {
      errorResponse(res, 404, '病虫害预警不存在');
      return;
    }

    const enriched = enrichPestAlert(alert);
    const greenland = db.greenlands.find(g => g.id === alert.greenlandId);
    const district = greenland ? db.districts.find(d => d.id === greenland.districtId) : undefined;
    const relatedWorkOrders = db.workOrders
      .filter(w => w.greenlandId === alert.greenlandId && w.type === 'pest_control')
      .slice(0, 5)
      .map(w => ({
        id: w.id,
        title: w.title,
        status: w.status,
        assigneeName: db.users.find(u => u.id === w.assigneeId)?.realName,
      }));

    successResponse(res, {
      greenland: greenland ? {
        ...greenland,
        districtName: district?.name,
      } : null,
      relatedWorkOrders,
    }, '获取病虫害详情成功');
  } catch (err) {
    errorResponse(res, 500, '获取病虫害详情失败', err);
      return;
  }
});

router.post('/', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(200, 400);

  try {
    const { greenlandId, photos, notes } = req.body;

    if (!greenlandId || !photos || photos.length === 0) {
      errorResponse(res, 400, '请填写必要字段并上传照片');
      return;
    }

    const reporterId = req.user?.id || 1;

    const newAlert = insert(db.pestAlerts, {
      greenlandId: parseInt(greenlandId),
      reporterId,
      photos,
      status: 'pending_identify',
      createdAt: formatDate(new Date()),
    });

    if (req.user) {
      addAuditLog({
        userId: req.user.id,
        username: req.user.username,
        action: 'create',
        resource: 'pest_alert',
        resourceId: newAlert.id,
        details: { greenlandId, photoCount: photos.length, notes },
      });
    }

    successResponse(res, enrichPestAlert(newAlert), '病虫害预警创建成功');
      return;
  } catch (err) {
    errorResponse(res, 500, '病虫害预警创建失败', err);
      return;
  }
});

router.post('/:id/identify', authMiddleware, requireRole('technician', 'supervisor', 'admin'), async (req: Request, res: Response): Promise<void> => {
  await new Promise(resolve => setTimeout(resolve, 800));

  try {
    const id = parseInt(req.params.id);
    const alert = findById(db.pestAlerts, id);

    if (!alert) {
      errorResponse(res, 404, '病虫害预警不存在');
      return;
    }

    if (alert.status !== 'pending_identify' && alert.status !== 'identified') {
      errorResponse(res, 400, `当前状态(${alert.status})不允许重新识别`);
      return;
    }

    const aiResult = generateAIResult();

    const updated = update(db.pestAlerts, id, {
      aiResult,
      status: 'identified',
    });

    if (req.user && updated) {
      addAuditLog({
        userId: req.user.id,
        username: req.user.username,
        action: 'identify',
        resource: 'pest_alert',
        resourceId: id,
        details: aiResult,
      });
    }

    successResponse(res, updated ? enrichPestAlert(updated) : null, 'AI识别完成');
      return;
  } catch (err) {
    errorResponse(res, 500, 'AI识别失败', err);
      return;
  }
});

router.post('/:id/approve', authMiddleware, requireRole('supervisor', 'admin'), async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(200, 400);

  try {
    const id = parseInt(req.params.id);
    const alert = findById(db.pestAlerts, id);

    if (!alert) {
      errorResponse(res, 404, '病虫害预警不存在');
      return;
    }

    if (alert.status !== 'identified' && alert.status !== 'pending_approval') {
      errorResponse(res, 400, `当前状态(${alert.status})不允许审批`);
      return;
    }

    const { approved, comment, finalPlan } = req.body;
    const technicianId = req.user?.id;

    const updated = update(db.pestAlerts, id, {
      status: approved ? 'in_treatment' : 'pending_approval',
      approvalResult: {
        approved: !!approved,
        technicianId,
        comment: comment || (approved ? '同意方案，请按标准执行' : '请重新识别或调整方案'),
        finalPlan: finalPlan || alert.aiResult?.recommended?.[0],
      },
    });

    if (req.user && updated) {
      addAuditLog({
        userId: req.user.id,
        username: req.user.username,
        action: 'approve',
        resource: 'pest_alert',
        resourceId: id,
        details: { approved, comment, finalPlan },
      });
    }

    successResponse(res, updated ? enrichPestAlert(updated) : null, approved ? '方案已批准，开始处理' : '需要重新调整');
      return;
  } catch (err) {
    errorResponse(res, 500, '审批失败', err);
      return;
  }
});

router.post('/:id/recheck', authMiddleware, requireRole('technician', 'supervisor', 'admin'), async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(200, 400);

  try {
    const id = parseInt(req.params.id);
    const alert = findById(db.pestAlerts, id);

    if (!alert) {
      errorResponse(res, 404, '病虫害预警不存在');
      return;
    }

    if (alert.status !== 'in_treatment' && alert.status !== 'pending_recheck') {
      errorResponse(res, 400, `当前状态(${alert.status})不允许复检`);
      return;
    }

    const { photos, result } = req.body;
    const recheckPhotos = photos || [];
    const recheckResult = result || 'effective';

    const isClosed = recheckResult === 'effective';

    const updated = update(db.pestAlerts, id, {
      status: isClosed ? 'closed' : 'pending_recheck',
      recheckPhotos,
      recheckResult,
    });

    if (req.user && updated) {
      addAuditLog({
        userId: req.user.id,
        username: req.user.username,
        action: 'recheck',
        resource: 'pest_alert',
        resourceId: id,
        details: { photos: recheckPhotos?.length, result: recheckResult },
      });
    }

    successResponse(res,
      updated ? enrichPestAlert(updated) : null,
      isClosed ? '复检通过，预警关闭' : '复检未通过，需要继续处理'
    );
    return;
  } catch (err) {
    errorResponse(res, 500, '复检失败', err);
      return;
  }
});

export default router;


