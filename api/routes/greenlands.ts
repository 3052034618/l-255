import { Router, type Request, type Response } from 'express';
import { db, simulateDelay, getNextId, insert, update, remove, findById, paginate, addAuditLog, randomInt, formatDate } from '../db/database.js';
import { authMiddleware, requireRole, successResponse, errorResponse } from '../middleware/auth.js';
import type { Greenland, HeatmapPoint, PaginatedResponse } from '../../shared/types.js';

const router = Router();

const enrichGreenland = (greenland: Greenland) => {
  const district = db.districts.find(d => d.id === greenland.districtId);
  const manager = db.users.find(u => u.id === greenland.managerId);
  const plantCount = greenland.plantIds.length;
  const deviceCount = db.devices.filter(d => d.greenlandId === greenland.id).length;
  const workOrderCount = db.workOrders.filter(w => w.greenlandId === greenland.id).length;
  const pestAlertCount = db.pestAlerts.filter(p => p.greenlandId === greenland.id).length;
  return {
    ...greenland,
    districtName: district?.name,
    managerName: manager?.realName,
    plantCount,
    deviceCount,
    workOrderCount,
    pestAlertCount,
  };
};

router.get('/', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(150, 300);

  try {
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 10;
    const keyword = (req.query.keyword as string) || '';
    const districtId = req.query.districtId ? parseInt(req.query.districtId as string) : undefined;
    const healthMin = req.query.healthMin ? parseInt(req.query.healthMin as string) : undefined;
    const healthMax = req.query.healthMax ? parseInt(req.query.healthMax as string) : undefined;
    const standardId = req.query.standardId ? parseInt(req.query.standardId as string) : undefined;
    const plantId = req.query.plantId ? parseInt(req.query.plantId as string) : undefined;
    const areaMin = req.query.areaMin ? parseFloat(req.query.areaMin as string) : undefined;
    const areaMax = req.query.areaMax ? parseFloat(req.query.areaMax as string) : undefined;

    let filtered = db.greenlands.slice();

    if (req.user) {
      const role = req.user.role;
      if (role === 'supervisor' || role === 'technician') {
        const userDistrictIds = req.user.districtIds || [];
        filtered = filtered.filter(g => userDistrictIds.includes(g.districtId));
      } else if (role === 'worker') {
        filtered = filtered.filter(g => g.managerId === req.user!.id);
      }
    }

    if (keyword) {
      const kw = keyword.toLowerCase();
      filtered = filtered.filter(g =>
        g.name.toLowerCase().includes(kw) ||
        g.address.toLowerCase().includes(kw)
      );
    }

    if (districtId) {
      filtered = filtered.filter(g => g.districtId === districtId);
    }

    if (healthMin !== undefined) {
      filtered = filtered.filter(g => g.healthIndex >= healthMin);
    }

    if (healthMax !== undefined) {
      filtered = filtered.filter(g => g.healthIndex <= healthMax);
    }

    if (standardId) {
      filtered = filtered.filter(g => g.standardId === standardId);
    }

    if (plantId) {
      filtered = filtered.filter(g => g.plantIds.includes(plantId));
    }

    if (areaMin !== undefined) {
      filtered = filtered.filter(g => g.area >= areaMin);
    }

    if (areaMax !== undefined) {
      filtered = filtered.filter(g => g.area <= areaMax);
    }

    const paginated = paginate(filtered, page, pageSize);
    const list = paginated.list.map(enrichGreenland);
    const records = list;

    successResponse(res, {
      total: paginated.total,
      page: paginated.page,
      pageSize: paginated.pageSize,
      totalPages: paginated.totalPages,
      list,
      records,
    }, '获取绿地列表成功');
  } catch (err) {
    errorResponse(res, 500, '获取绿地列表失败', err);
      return;
  }
});

router.get('/heatmap', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(100, 200);

  try {
    const points: HeatmapPoint[] = db.greenlands.map(g => {
      const lngs = g.coordinates.map(c => c[0]);
      const lats = g.coordinates.map(c => c[1]);
      const centerLng = (Math.min(...lngs) + Math.max(...lngs)) / 2;
      const centerLat = (Math.min(...lats) + Math.max(...lats)) / 2;
      return {
        lat: centerLat,
        lng: centerLng,
        value: Math.round((100 - g.healthIndex) / 10),
        greenlandId: g.id,
        greenlandName: g.name,
      };
    });

    successResponse(res, points, '获取热力图数据成功');
      return;
  } catch (err) {
    errorResponse(res, 500, '获取热力图数据失败', err);
      return;
  }
});

router.get('/:id', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(100, 200);

  try {
    const id = parseInt(req.params.id);
    const greenland = findById(db.greenlands, id);

    if (!greenland) {
      errorResponse(res, 404, '绿地不存在');
      return;
    }

    const enriched = enrichGreenland(greenland);
    const plants = enriched.plantIds.map(pid => db.plants.find(p => p.id === pid)).filter(Boolean);
    const devices = db.devices.filter(d => d.greenlandId === id);
    const workOrders = db.workOrders.filter(w => w.greenlandId === id).slice(0, 10).map(wo => ({
      ...wo,
      assigneeName: db.users.find(u => u.id === wo.assigneeId)?.realName,
      teamName: db.teams.find(t => t.id === wo.teamId)?.name,
    }));
    const pestAlerts = db.pestAlerts.filter(p => p.greenlandId === id).slice(0, 5).map(pa => ({
      ...pa,
      reporterName: db.users.find(u => u.id === pa.reporterId)?.realName,
    }));

    successResponse(res, {
      plants,
      devices,
      workOrders,
      pestAlerts,
      standard: db.careStandards.find(s => s.id === greenland.standardId),
    }, '获取绿地详情成功');
  } catch (err) {
    errorResponse(res, 500, '获取绿地详情失败', err);
      return;
  }
});

router.post('/', authMiddleware, requireRole('supervisor', 'admin'), async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(200, 400);

  try {
    const { name, area, districtId, address, coordinates, plantIds, standardId, managerId } = req.body;

    if (!name || !area || !districtId || !address) {
      errorResponse(res, 400, '请填写必要字段');
      return;
    }

    const newGreenland = insert(db.greenlands, {
      name,
      area: parseFloat(area),
      districtId: parseInt(districtId),
      address,
      coordinates: coordinates || [[116.4, 39.9], [116.41, 39.9], [116.41, 39.91], [116.4, 39.91]],
      plantIds: plantIds || [],
      standardId: parseInt(standardId) || 1,
      managerId: managerId ? parseInt(managerId) : undefined,
      healthIndex: randomInt(70, 95),
      createdAt: formatDate(new Date()),
    });

    if (req.user) {
      addAuditLog({
        userId: req.user.id,
        username: req.user.username,
        action: 'create',
        resource: 'greenland',
        resourceId: newGreenland.id,
        details: { name: newGreenland.name },
      });
    }

    successResponse(res, enrichGreenland(newGreenland), '绿地创建成功');
      return;
  } catch (err) {
    errorResponse(res, 500, '绿地创建失败', err);
      return;
  }
});

router.put('/:id', authMiddleware, requireRole('supervisor', 'admin'), async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(200, 400);

  try {
    const id = parseInt(req.params.id);
    const existing = findById(db.greenlands, id);

    if (!existing) {
      errorResponse(res, 404, '绿地不存在');
      return;
    }

    const { name, area, districtId, address, coordinates, plantIds, standardId, managerId, healthIndex } = req.body;

    const updated = update(db.greenlands, id, {
      ...(name !== undefined && { name }),
      ...(area !== undefined && { area: parseFloat(area) }),
      ...(districtId !== undefined && { districtId: parseInt(districtId) }),
      ...(address !== undefined && { address }),
      ...(coordinates !== undefined && { coordinates }),
      ...(plantIds !== undefined && { plantIds }),
      ...(standardId !== undefined && { standardId: parseInt(standardId) }),
      ...(managerId !== undefined && { managerId: managerId ? parseInt(managerId) : undefined }),
      ...(healthIndex !== undefined && { healthIndex: parseInt(healthIndex) }),
    });

    if (req.user && updated) {
      addAuditLog({
        userId: req.user.id,
        username: req.user.username,
        action: 'update',
        resource: 'greenland',
        resourceId: id,
        details: req.body,
      });
    }

    successResponse(res, updated ? enrichGreenland(updated) : null, '绿地更新成功');
      return;
  } catch (err) {
    errorResponse(res, 500, '绿地更新失败', err);
      return;
  }
});

router.delete('/:id', authMiddleware, requireRole('admin'), async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(200, 400);

  try {
    const id = parseInt(req.params.id);
    const existing = findById(db.greenlands, id);

    if (!existing) {
      errorResponse(res, 404, '绿地不存在');
      return;
    }

    const deleted = remove(db.greenlands, id);

    if (req.user && deleted) {
      addAuditLog({
        userId: req.user.id,
        username: req.user.username,
        action: 'delete',
        resource: 'greenland',
        resourceId: id,
        details: { name: existing.name },
      });
    }

    successResponse(res, { deleted }, '绿地删除成功');
      return;
  } catch (err) {
    errorResponse(res, 500, '绿地删除失败', err);
      return;
  }
});

export default router;



