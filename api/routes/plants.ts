import { Router, type Request, type Response } from 'express';
import { db, simulateDelay, getNextId, insert, update, remove, findById, paginate, addAuditLog } from '../db/database.js';
import { authMiddleware, requireRole, successResponse, errorResponse } from '../middleware/auth.js';
import type { Plant, PaginatedResponse } from '../../shared/types.js';

const router = Router();

const enrichPlant = (plant: Plant) => {
  const relatedGreenlandCount = db.greenlands.filter(g => g.plantIds.includes(plant.id)).length;
  return {
    ...plant,
    relatedGreenlandCount,
  };
};

router.get('/', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(100, 250);

  try {
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 20;
    const keyword = (req.query.keyword as string) || '';
    const category = req.query.category as string | undefined;
    const waterNeed = req.query.waterNeed as string | undefined;
    const growthSeason = req.query.growthSeason as string | undefined;
    const pestRisk = req.query.pestRisk as string | undefined;

    let filtered = db.plants.slice();

    if (keyword) {
      const kw = keyword.toLowerCase();
      filtered = filtered.filter(p =>
        p.name.toLowerCase().includes(kw) ||
        p.scientificName.toLowerCase().includes(kw)
      );
    }

    if (category) {
      const categories = category.split(',').map(c => c.trim());
      filtered = filtered.filter(p => categories.includes(p.category));
    }

    if (waterNeed) {
      filtered = filtered.filter(p => p.waterNeed === waterNeed);
    }

    if (growthSeason) {
      filtered = filtered.filter(p => p.growthSeason.includes(growthSeason));
    }

    if (pestRisk) {
      filtered = filtered.filter(p => p.pestRisk.includes(pestRisk));
    }

    const paginated = paginate(filtered, page, pageSize);
    const list = paginated.list.map(enrichPlant);
    const records = list;

    successResponse(res, {
      total: paginated.total,
      page: paginated.page,
      pageSize: paginated.pageSize,
      totalPages: paginated.totalPages,
      list,
      records,
    }, '获取植物列表成功');
  } catch (err) {
    errorResponse(res, 500, '获取植物列表失败', err);
      return;
  }
});

router.get('/categories', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(50, 150);

  try {
    const categories = [
      { key: 'tree', name: '乔木', count: db.plants.filter(p => p.category === 'tree').length },
      { key: 'shrub', name: '灌木', count: db.plants.filter(p => p.category === 'shrub').length },
      { key: 'flower', name: '花卉', count: db.plants.filter(p => p.category === 'flower').length },
      { key: 'lawn', name: '草坪', count: db.plants.filter(p => p.category === 'lawn').length },
    ];

    const allPestRisks = Array.from(new Set(db.plants.flatMap(p => p.pestRisk)));

    successResponse(res, {
      pestRisks: allPestRisks,
      waterNeeds: [
        { key: 'low', name: '低需水' },
        { key: 'medium', name: '中需水' },
        { key: 'high', name: '高需水' },
      ],
    }, '获取分类信息成功');
  } catch (err) {
    errorResponse(res, 500, '获取分类信息失败', err);
      return;
  }
});

router.get('/:id', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(100, 200);

  try {
    const id = parseInt(req.params.id);
    const plant = findById(db.plants, id);

    if (!plant) {
      errorResponse(res, 404, '植物不存在');
      return;
    }

    const enrichedPlant = enrichPlant(plant);
    const relatedGreenlands = db.greenlands
      .filter(g => g.plantIds.includes(id))
      .map(g => ({ id: g.id, name: g.name, area: g.area, healthIndex: g.healthIndex }));

    successResponse(res, {
      ...enrichedPlant,
      relatedGreenlands,
    }, '获取植物详情成功');
  } catch (err) {
    errorResponse(res, 500, '获取植物详情失败', err);
      return;
  }
});

router.post('/', authMiddleware, requireRole('technician', 'supervisor', 'admin'), async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(200, 400);

  try {
    const { name, scientificName, category, waterNeed, growthSeason, pestRisk, careStandard } = req.body;

    if (!name || !scientificName || !category || !waterNeed) {
      errorResponse(res, 400, '请填写必要字段');
      return;
    }

    const newPlant = insert(db.plants, {
      name,
      scientificName,
      category,
      waterNeed,
      growthSeason: growthSeason || '4-10月',
      pestRisk: pestRisk || [],
      careStandard: careStandard || {
        waterFrequency: { '春季': 7, '夏季': 3, '秋季': 10, '冬季': 20 },
        fertilizeMonths: [3, 6, 9],
        pruneMonths: [12, 1],
      },
    });

    if (req.user) {
      addAuditLog({
        userId: req.user.id,
        username: req.user.username,
        action: 'create',
        resource: 'plant',
        resourceId: newPlant.id,
        details: { name: newPlant.name },
      });
    }

    successResponse(res, newPlant, '植物创建成功');
      return;
  } catch (err) {
    errorResponse(res, 500, '植物创建失败', err);
      return;
  }
});

router.put('/:id', authMiddleware, requireRole('technician', 'supervisor', 'admin'), async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(200, 400);

  try {
    const id = parseInt(req.params.id);
    const existing = findById(db.plants, id);

    if (!existing) {
      errorResponse(res, 404, '植物不存在');
      return;
    }

    const updated = update(db.plants, id, req.body);

    if (req.user && updated) {
      addAuditLog({
        userId: req.user.id,
        username: req.user.username,
        action: 'update',
        resource: 'plant',
        resourceId: id,
        details: req.body,
      });
    }

    successResponse(res, updated, '植物更新成功');
      return;
  } catch (err) {
    errorResponse(res, 500, '植物更新失败', err);
      return;
  }
});

router.delete('/:id', authMiddleware, requireRole('admin'), async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(200, 400);

  try {
    const id = parseInt(req.params.id);
    const existing = findById(db.plants, id);

    if (!existing) {
      errorResponse(res, 404, '植物不存在');
      return;
    }

    const deleted = remove(db.plants, id);

    if (req.user && deleted) {
      addAuditLog({
        userId: req.user.id,
        username: req.user.username,
        action: 'delete',
        resource: 'plant',
        resourceId: id,
        details: { name: existing.name },
      });
    }

    successResponse(res, { deleted }, '植物删除成功');
      return;
  } catch (err) {
    errorResponse(res, 500, '植物删除失败', err);
      return;
  }
});

export default router;



