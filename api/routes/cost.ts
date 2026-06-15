import { Router, type Request, type Response } from 'express';
import { db, simulateDelay, findById, update, addAuditLog } from '../db/database.js';
import { authMiddleware, requireRole, successResponse, errorResponse } from '../middleware/auth.js';
import type { Settlement } from '../../shared/types.js';

const router = Router();

router.get('/settlements/:month', authMiddleware, requireRole('supervisor', 'admin'), async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(150, 300);

  try {
    const month = req.params.month;
    const areaId = req.query.areaId ? parseInt(req.query.areaId as string) : undefined;

    let settlements = db.settlements.filter(s => s.month === month);

    if (areaId) {
      settlements = settlements.filter(s => s.areaId === areaId);
    }

    if (settlements.length === 0) {
      successResponse(res, {
        summary: {
          totalWorkHours: 0,
          laborCost: 0,
          materialCost: 0,
          pesticideCost: 0,
          equipmentCost: 0,
          policySubsidy: 0,
          payableAmount: 0,
        },
      } as any, `获取${month}月结算数据成功`);
    }

    const summary = settlements.reduce(
      (acc, s) => ({
        totalWorkHours: acc.totalWorkHours + s.totalWorkHours,
        laborCost: acc.laborCost + s.laborCost,
        materialCost: acc.materialCost + s.materialCost,
        pesticideCost: acc.pesticideCost + s.pesticideCost,
        equipmentCost: acc.equipmentCost + s.equipmentCost,
        policySubsidy: acc.policySubsidy + s.policySubsidy,
        payableAmount: acc.payableAmount + s.payableAmount,
      }),
      {
        totalWorkHours: 0,
        laborCost: 0,
        materialCost: 0,
        pesticideCost: 0,
        equipmentCost: 0,
        policySubsidy: 0,
        payableAmount: 0,
      }
    );

    Object.keys(summary).forEach(k => {
      if (k !== 'totalWorkHours') {
        (summary as any)[k] = parseFloat((summary as any)[k].toFixed(2));
      } else {
        (summary as any)[k] = parseFloat((summary as any)[k].toFixed(1));
      }
    });

    successResponse(res, {
      summary,
      month,
    } as any, `获取${month}月结算数据成功`);
  } catch (err) {
    errorResponse(res, 500, '获取结算数据失败', err);
      return;
  }
});

router.get('/settlements', authMiddleware, requireRole('supervisor', 'admin'), async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(150, 300);

  try {
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 12;
    const month = req.query.month as string | undefined;
    const areaId = req.query.areaId ? parseInt(req.query.areaId as string) : undefined;
    const status = req.query.status as string | undefined;

    let filtered = db.settlements.slice();

    if (month) {
      filtered = filtered.filter(s => s.month === month);
    }

    if (areaId) {
      filtered = filtered.filter(s => s.areaId === areaId);
    }

    if (status) {
      filtered = filtered.filter(s => s.status === status);
    }

    filtered.sort((a, b) => {
      if (a.month !== b.month) return b.month.localeCompare(a.month);
      return (a.areaId || 0) - (b.areaId || 0);
    });

    const total = filtered.length;
    const start = (page - 1) * pageSize;
    const list = filtered.slice(start, start + pageSize);

    const months = Array.from(new Set(db.settlements.map(s => s.month))).sort();

    successResponse(res, {
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
      months,
    } as any, '获取结算列表成功');
  } catch (err) {
    errorResponse(res, 500, '获取结算列表失败', err);
      return;
  }
});

router.get('/settlements/analysis', authMiddleware, requireRole('supervisor', 'admin'), async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(200, 400);

  try {
    const months = Array.from(new Set(db.settlements.map(s => s.month))).sort().slice(-6);

    const monthlyTrend = months.map(month => {
      const monthSettlements = db.settlements.filter(s => s.month === month);
      return {
        month,
        laborCost: parseFloat(monthSettlements.reduce((s, m) => s + m.laborCost, 0).toFixed(2)),
        materialCost: parseFloat(monthSettlements.reduce((s, m) => s + m.materialCost, 0).toFixed(2)),
        pesticideCost: parseFloat(monthSettlements.reduce((s, m) => s + m.pesticideCost, 0).toFixed(2)),
        equipmentCost: parseFloat(monthSettlements.reduce((s, m) => s + m.equipmentCost, 0).toFixed(2)),
        policySubsidy: parseFloat(monthSettlements.reduce((s, m) => s + m.policySubsidy, 0).toFixed(2)),
        payableAmount: parseFloat(monthSettlements.reduce((s, m) => s + m.payableAmount, 0).toFixed(2)),
        totalWorkHours: parseFloat(monthSettlements.reduce((s, m) => s + m.totalWorkHours, 0).toFixed(1)),
      };
    });

    const byArea = db.districts.map(d => {
      const areaSettlements = db.settlements.filter(s => s.areaId === d.id);
      const latest = areaSettlements[areaSettlements.length - 1];
      return {
        areaId: d.id,
        areaName: d.name,
        totalPayable: parseFloat(areaSettlements.reduce((s, m) => s + m.payableAmount, 0).toFixed(2)),
        avgPayable: areaSettlements.length > 0
          ? parseFloat((areaSettlements.reduce((s, m) => s + m.payableAmount, 0) / areaSettlements.length).toFixed(2))
          : 0,
        currentMonth: latest ? latest.payableAmount : 0,
        status: latest?.status || 'draft',
      };
    });

    const allSettlements = db.settlements;
    const categoryBreakdown = {
      laborCost: parseFloat(allSettlements.reduce((s, m) => s + m.laborCost, 0).toFixed(2)),
      materialCost: parseFloat(allSettlements.reduce((s, m) => s + m.materialCost, 0).toFixed(2)),
      pesticideCost: parseFloat(allSettlements.reduce((s, m) => s + m.pesticideCost, 0).toFixed(2)),
      equipmentCost: parseFloat(allSettlements.reduce((s, m) => s + m.equipmentCost, 0).toFixed(2)),
    };

    const total = Object.values(categoryBreakdown).reduce((s, v) => s + v, 0);
    const categoryPercentages = Object.fromEntries(
      Object.entries(categoryBreakdown).map(([k, v]) => [k, parseFloat(((v / total) * 100).toFixed(1))])
    );

    const statusSummary = {
      draft: allSettlements.filter(s => s.status === 'draft').length,
      confirmed: allSettlements.filter(s => s.status === 'confirmed').length,
      paid: allSettlements.filter(s => s.status === 'paid').length,
    };

    successResponse(res, {
      byArea,
      categoryBreakdown,
      categoryPercentages,
      statusSummary,
      total: {
        allPayable: parseFloat(allSettlements.reduce((s, m) => s + m.payableAmount, 0).toFixed(2)),
        allSubsidy: parseFloat(allSettlements.reduce((s, m) => s + m.policySubsidy, 0).toFixed(2)),
        allHours: parseFloat(allSettlements.reduce((s, m) => s + m.totalWorkHours, 0).toFixed(1)),
      },
    }, '获取成本分析成功');
  } catch (err) {
    errorResponse(res, 500, '获取成本分析失败', err);
      return;
  }
});

router.post('/settlements/:month/confirm', authMiddleware, requireRole('admin'), async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(300, 500);

  try {
    const month = req.params.month;
    const { areaId, confirmAll } = req.body;

    let toConfirm = db.settlements.filter(s => s.month === month && s.status === 'draft');

    if (!confirmAll && areaId) {
      toConfirm = toConfirm.filter(s => s.areaId === parseInt(areaId));
    }

    const now = new Date();
    const confirmedIds: number[] = [];

    toConfirm.forEach(s => {
      const updated = update(db.settlements, s.id, {
        status: 'confirmed',
        confirmedAt: now.toISOString(),
      });
      if (updated) confirmedIds.push(updated.id);
    });

    if (req.user && confirmedIds.length > 0) {
      addAuditLog({
        userId: req.user.id,
        username: req.user.username,
        action: 'confirm',
        resource: 'settlement',
        details: { month, count: confirmedIds.length, areaId, confirmedIds },
      });
    }

    successResponse(res, {
      confirmedIds,
    }, `成功确认${confirmedIds.length}条结算单`);
  } catch (err) {
    errorResponse(res, 500, '确认结算失败', err);
      return;
  }
});

router.get('/settlements/export', authMiddleware, requireRole('admin'), async (req: Request, res: Response) => {
  await simulateDelay(300, 600);

  try {
    const month = req.query.month as string | undefined;
    const areaId = req.query.areaId ? parseInt(req.query.areaId as string) : undefined;

    let settlements = db.settlements.slice();

    if (month) {
      settlements = settlements.filter(s => s.month === month);
    }

    if (areaId) {
      settlements = settlements.filter(s => s.areaId === areaId);
    }

    const headers = ['月份', '区域', '总工时', '人工成本', '物资成本', '农药成本', '设备成本', '政策补贴', '应付金额', '状态', '创建时间', '确认时间'];
    const statusMap: Record<string, string> = {
      draft: '待确认',
      confirmed: '已确认',
      paid: '已支付',
    };

    const rows = settlements.map(s => [
      s.month,
      s.areaName || '',
      s.totalWorkHours.toFixed(1),
      s.laborCost.toFixed(2),
      s.materialCost.toFixed(2),
      s.pesticideCost.toFixed(2),
      s.equipmentCost.toFixed(2),
      s.policySubsidy.toFixed(2),
      s.payableAmount.toFixed(2),
      statusMap[s.status] || s.status,
      s.createdAt,
      s.confirmedAt || '',
    ]);

    const csv = '\uFEFF' + [headers.join(','), ...rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(','))].join('\n');

    const filename = `settlements_${month || 'all'}_${new Date().toISOString().slice(0, 10)}.csv`;

    if (req.user) {
      addAuditLog({
        userId: req.user.id,
        username: req.user.username,
        action: 'export',
        resource: 'settlement',
        details: { month, areaId, count: settlements.length, filename },
      });
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', Buffer.byteLength(csv));

    res.status(200).send(csv);
    return;
  } catch (err) {
    errorResponse(res, 500, '导出失败', err);
      return;
  }
});

export default router;


