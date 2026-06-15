import { Router, type Request, type Response } from 'express';
import {
  db,
  simulateDelay,
  findById,
  update,
  addAuditLog,
  paginate,
} from '../db/database.js';
import { authMiddleware, requireRole, successResponse, errorResponse } from '../middleware/auth.js';
import type { Settlement, CostItem, User } from '../../shared/types.js';

const router = Router();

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

const filterSettlementsByPermission = (settlements: Settlement[], user?: User): Settlement[] => {
  if (!user || user.role === 'admin') return settlements;
  const userDistrictIds = getDistrictIdsByUser(user);
  return settlements.filter(s => s.areaId ? userDistrictIds.includes(s.areaId) : false);
};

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

    if (req.user) {
      settlements = filterSettlementsByPermission(settlements, req.user);
    }

    const allItems: (CostItem & { month: string; areaName: string; status: string })[] = [];
    const statusMap: Record<string, string> = {
      draft: '待确认',
      confirmed: '已确认',
      paid: '已支付',
    };

    settlements.forEach(s => {
      s.detailItems.forEach(item => {
        allItems.push({
          ...item,
          month: s.month,
          areaName: s.areaName || '',
          status: statusMap[s.status] || s.status,
        });
      });
    });

    const headers = ['月份', '区域', '成本分类', '金额(元)', '备注', '结算单状态', '创建时间'];
    const rows = allItems.map(item => [
      item.month,
      item.areaName,
      item.category,
      item.amount.toFixed(2),
      item.remark || '',
      item.status,
      settlements.find(s => s.id === item.settlementId)?.createdAt || '',
    ]);

    const csvContent = '\uFEFF' + [
      headers.join(','),
      ...rows.map(r => r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const filename = `cost_settlements_${month || 'all'}_${timestamp}.csv`;

    if (req.user) {
      addAuditLog({
        userId: req.user.id,
        username: req.user.username,
        action: 'export',
        resource: 'settlement',
        details: { month, areaId, count: settlements.length, itemCount: allItems.length, filename },
      });
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', Buffer.byteLength(csvContent));

    res.send(csvContent);
    return;
  } catch (err) {
    errorResponse(res, 500, '导出失败', err);
    return;
  }
});

router.get('/settlements/analysis', authMiddleware, requireRole('supervisor', 'admin'), async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(200, 400);

  try {
    let allSettlements = db.settlements.slice();

    if (req.user) {
      allSettlements = filterSettlementsByPermission(allSettlements, req.user);
    }

    const allMonths = Array.from(new Set(allSettlements.map(s => s.month))).sort();
    const last6Months = allMonths.slice(-6);

    const monthlyTrend = last6Months.map(month => {
      const monthSettlements = allSettlements.filter(s => s.month === month);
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

    const byDistrict = db.districts
      .filter(d => allSettlements.some(s => s.areaId === d.id))
      .map(d => {
        const areaSettlements = allSettlements.filter(s => s.areaId === d.id);
        const latest = areaSettlements.sort((a, b) => b.month.localeCompare(a.month))[0];
        return {
          districtId: d.id,
          districtName: d.name,
          totalPayable: parseFloat(areaSettlements.reduce((s, m) => s + m.payableAmount, 0).toFixed(2)),
          avgPayable: areaSettlements.length > 0
            ? parseFloat((areaSettlements.reduce((s, m) => s + m.payableAmount, 0) / areaSettlements.length).toFixed(2))
            : 0,
          settlementCount: areaSettlements.length,
          currentMonth: latest ? {
            month: latest.month,
            payable: latest.payableAmount,
            status: latest.status,
          } : null,
        };
      });

    const categoryBreakdown: Record<string, number> = {
      laborCost: parseFloat(allSettlements.reduce((s, m) => s + m.laborCost, 0).toFixed(2)),
      materialCost: parseFloat(allSettlements.reduce((s, m) => s + m.materialCost, 0).toFixed(2)),
      pesticideCost: parseFloat(allSettlements.reduce((s, m) => s + m.pesticideCost, 0).toFixed(2)),
      equipmentCost: parseFloat(allSettlements.reduce((s, m) => s + m.equipmentCost, 0).toFixed(2)),
    };

    const categoryPieces = Object.entries(categoryBreakdown).map(([key, value]) => {
      const nameMap: Record<string, string> = {
        laborCost: '人工成本',
        materialCost: '物资材料',
        pesticideCost: '农药化肥',
        equipmentCost: '设备使用',
      };
      return {
        key,
        name: nameMap[key] || key,
        value,
      };
    });

    const totalCost = Object.values(categoryBreakdown).reduce((s, v) => s + v, 0);
    categoryPieces.forEach(p => {
      (p as any).percentage = totalCost > 0 ? parseFloat(((p.value / totalCost) * 100).toFixed(1)) : 0;
    });

    const teamCostMap: Record<number, { teamId: number; teamName: string; totalCost: number; workHours: number }> = {};
    db.teams.forEach(team => {
      const teamDistricts = team.districtId ? [team.districtId] : [];
      const teamSettlements = allSettlements.filter(s =>
        s.areaId ? teamDistricts.includes(s.areaId) : false
      );
      const total = teamSettlements.reduce((s, m) => s + m.payableAmount, 0);
      const hours = teamSettlements.reduce((s, m) => s + m.totalWorkHours, 0);
      if (total > 0) {
        teamCostMap[team.id] = {
          teamId: team.id,
          teamName: team.name,
          totalCost: parseFloat(total.toFixed(2)),
          workHours: parseFloat(hours.toFixed(1)),
        };
      }
    });

    const topTeams = Object.values(teamCostMap)
      .sort((a, b) => b.totalCost - a.totalCost)
      .slice(0, 10);

    const budgetThreshold = 50000;
    const overBudgetItems = byDistrict
      .filter(d => (d.currentMonth?.payable || 0) > budgetThreshold)
      .map(d => ({
        districtId: d.districtId,
        districtName: d.districtName,
        month: d.currentMonth?.month || '',
        actualAmount: d.currentMonth?.payable || 0,
        budgetAmount: budgetThreshold,
        overAmount: parseFloat(((d.currentMonth?.payable || 0) - budgetThreshold).toFixed(2)),
        overPercentage: parseFloat((((d.currentMonth?.payable || 0) - budgetThreshold) / budgetThreshold * 100).toFixed(1)),
      }))
      .sort((a, b) => b.overAmount - a.overAmount);

    const statusSummary = {
      draft: allSettlements.filter(s => s.status === 'draft').length,
      confirmed: allSettlements.filter(s => s.status === 'confirmed').length,
      paid: allSettlements.filter(s => s.status === 'paid').length,
    };

    const totalSummary = {
      allPayable: parseFloat(allSettlements.reduce((s, m) => s + m.payableAmount, 0).toFixed(2)),
      allSubsidy: parseFloat(allSettlements.reduce((s, m) => s + m.policySubsidy, 0).toFixed(2)),
      allHours: parseFloat(allSettlements.reduce((s, m) => s + m.totalWorkHours, 0).toFixed(1)),
      allLaborCost: categoryBreakdown.laborCost,
      allMaterialCost: categoryBreakdown.materialCost,
    };

    successResponse(res, {
      byDistrict,
      monthlyTrend,
      categoryPieces,
      categoryBreakdown,
      topTeams,
      overBudgetItems,
      statusSummary,
      total: totalSummary,
    }, '获取成本分析成功');
  } catch (err) {
    errorResponse(res, 500, '获取成本分析失败', err);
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

    if (req.user) {
      filtered = filterSettlementsByPermission(filtered, req.user);
    }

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

    const paginated = paginate(filtered, page, pageSize);
    const months = Array.from(new Set(db.settlements.map(s => s.month))).sort();
    const districts = db.districts.map(d => ({
      id: d.id,
      name: d.name,
    }));

    const summary = {
      totalPayable: parseFloat(filtered.reduce((s, m) => s + m.payableAmount, 0).toFixed(2)),
      totalSubsidy: parseFloat(filtered.reduce((s, m) => s + m.policySubsidy, 0).toFixed(2)),
      totalLaborCost: parseFloat(filtered.reduce((s, m) => s + m.laborCost, 0).toFixed(2)),
      totalMaterialCost: parseFloat(filtered.reduce((s, m) => s + m.materialCost, 0).toFixed(2)),
    };

    successResponse(res, {
      records: paginated.list,
      list: paginated.list,
      total: paginated.total,
      page: paginated.page,
      pageSize: paginated.pageSize,
      totalPages: paginated.totalPages,
      months,
      districts,
      summary,
    }, '获取结算列表成功');
  } catch (err) {
    errorResponse(res, 500, '获取结算列表失败', err);
    return;
  }
});

router.get('/settlements/:month', authMiddleware, requireRole('supervisor', 'admin'), async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(150, 300);

  try {
    const month = req.params.month;
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 10;
    const areaId = req.query.areaId ? parseInt(req.query.areaId as string) : undefined;

    let settlements = db.settlements.filter(s => s.month === month);

    if (req.user) {
      settlements = filterSettlementsByPermission(settlements, req.user);
    }

    if (areaId) {
      settlements = settlements.filter(s => s.areaId === areaId);
    }

    if (settlements.length === 0) {
      successResponse(res, {
        month,
        summary: {
          totalWorkHours: 0,
          laborCost: 0,
          materialCost: 0,
          pesticideCost: 0,
          equipmentCost: 0,
          policySubsidy: 0,
          payableAmount: 0,
          totalSettlements: 0,
        },
        records: [],
        settlements: [],
        settlementItems: [],
        districtBreakdown: [],
        total: 0,
        page,
        totalPages: 0,
      }, `获取${month}月结算数据成功`);
      return;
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
        totalSettlements: acc.totalSettlements + 1,
      }),
      {
        totalWorkHours: 0,
        laborCost: 0,
        materialCost: 0,
        pesticideCost: 0,
        equipmentCost: 0,
        policySubsidy: 0,
        payableAmount: 0,
        totalSettlements: 0,
      }
    );

    Object.keys(summary).forEach(k => {
      if (k === 'totalWorkHours') {
        (summary as any)[k] = parseFloat((summary as any)[k].toFixed(1));
      } else if (k === 'totalSettlements') {
      } else {
        (summary as any)[k] = parseFloat((summary as any)[k].toFixed(2));
      }
    });

    settlements.sort((a, b) => (a.areaId || 0) - (b.areaId || 0));
    const paginated = paginate(settlements, page, pageSize);

    const settlementItems: (CostItem & { settlementId: number; areaName: string })[] = [];
    settlements.forEach(s => {
      s.detailItems.forEach(item => {
        settlementItems.push({
          ...item,
          settlementId: s.id,
          areaName: s.areaName || '',
        });
      });
    });

    const districtBreakdown = db.districts
      .filter(d => settlements.some(s => s.areaId === d.id))
      .map(d => {
        const districtSettlements = settlements.filter(s => s.areaId === d.id);
        return {
          districtId: d.id,
          districtName: d.name,
          settlementCount: districtSettlements.length,
          totalWorkHours: parseFloat(districtSettlements.reduce((s, m) => s + m.totalWorkHours, 0).toFixed(1)),
          laborCost: parseFloat(districtSettlements.reduce((s, m) => s + m.laborCost, 0).toFixed(2)),
          materialCost: parseFloat(districtSettlements.reduce((s, m) => s + m.materialCost, 0).toFixed(2)),
          pesticideCost: parseFloat(districtSettlements.reduce((s, m) => s + m.pesticideCost, 0).toFixed(2)),
          equipmentCost: parseFloat(districtSettlements.reduce((s, m) => s + m.equipmentCost, 0).toFixed(2)),
          policySubsidy: parseFloat(districtSettlements.reduce((s, m) => s + m.policySubsidy, 0).toFixed(2)),
          payableAmount: parseFloat(districtSettlements.reduce((s, m) => s + m.payableAmount, 0).toFixed(2)),
        };
      });

    successResponse(res, {
      month,
      summary,
      records: paginated.list,
      settlements: paginated.list,
      settlementItems,
      districtBreakdown,
      total: paginated.total,
      page: paginated.page,
      pageSize: paginated.pageSize,
      totalPages: paginated.totalPages,
    }, `获取${month}月结算数据成功`);
  } catch (err) {
    errorResponse(res, 500, '获取结算数据失败', err);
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
      count: confirmedIds.length,
    }, `成功确认${confirmedIds.length}条结算单`);
  } catch (err) {
    errorResponse(res, 500, '确认结算失败', err);
    return;
  }
});

export default router;
