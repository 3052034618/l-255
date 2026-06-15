import { Router, type Request, type Response } from 'express';
import { db, simulateDelay, getNextId, insert, update, remove, findById, paginate, addAuditLog, formatDate } from '../db/database.js';
import { authMiddleware, requireRole, successResponse, errorResponse } from '../middleware/auth.js';
import type { User, Team, District, PaginatedResponse, PermissionMatrix } from '../../shared/types.js';

const router = Router();

const roleNames: Record<string, string> = {
  worker: '养护工',
  technician: '技术员',
  supervisor: '主管',
  admin: '系统管理员',
};

const enrichUser = (user: User) => {
  const team = db.teams.find(t => t.id === user.teamId);
  const district = team ? db.districts.find(d => d.id === team.districtId) : undefined;
  return {
    ...user,
    roleName: roleNames[user.role] || user.role,
    teamName: team?.name,
    districtName: district?.name,
  };
};

const enrichTeam = (team: Team) => {
  const supervisor = db.users.find(u => u.id === team.supervisorId);
  const district = db.districts.find(d => d.id === team.districtId);
  const members = (team.memberIds || []).map(id => db.users.find(u => u.id === id)).filter(Boolean);
  return {
    ...team,
    supervisorName: supervisor?.realName,
    districtName: district?.name,
    members: members.map(m => ({ id: m?.id, realName: m?.realName, role: m?.role })),
    memberCount: (team.memberIds || []).length,
  };
};

const enrichDistrict = (district: District) => {
  const greenlands = db.greenlands.filter(g => g.districtId === district.id);
  return {
    ...district,
    greenlandCount: greenlands.length,
    totalArea: greenlands.reduce((s, g) => s + g.area, 0),
    avgHealthIndex: greenlands.length > 0
      ? parseFloat((greenlands.reduce((s, g) => s + g.healthIndex, 0) / greenlands.length).toFixed(1))
      : 0,
  };
};

router.get('/users', authMiddleware, requireRole('supervisor', 'admin'), async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(100, 250);

  try {
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 20;
    const keyword = (req.query.keyword as string) || '';
    const role = req.query.role as string | undefined;
    const teamId = req.query.teamId ? parseInt(req.query.teamId as string) : undefined;
    const districtId = req.query.districtId ? parseInt(req.query.districtId as string) : undefined;

    let filtered = db.users.slice();

    if (keyword) {
      const kw = keyword.toLowerCase();
      filtered = filtered.filter(u =>
        u.username.toLowerCase().includes(kw) ||
        u.realName.toLowerCase().includes(kw) ||
        u.phone?.includes(kw)
      );
    }

    if (role) {
      filtered = filtered.filter(u => u.role === role);
    }

    if (teamId) {
      filtered = filtered.filter(u => u.teamId === teamId);
    }

    if (districtId) {
      const teamIds = db.teams.filter(t => t.districtId === districtId).map(t => t.id);
      filtered = filtered.filter(u => teamIds.includes(u.teamId || 0));
    }

    const paginated = paginate(filtered, page, pageSize);
    const list = paginated.list.map(enrichUser);

    successResponse(res, {
      total: paginated.total,
      page: paginated.page,
      pageSize: paginated.pageSize,
      totalPages: paginated.totalPages,
    }, '获取用户列表成功');
  } catch (err) {
    errorResponse(res, 500, '获取用户列表失败', err);
      return;
  }
});

router.post('/users', authMiddleware, requireRole('admin'), async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(200, 400);

  try {
    const { username, realName, role, avatar, areaId, teamId, phone, password } = req.body;

    if (!username || !realName || !role) {
      errorResponse(res, 400, '请填写必要字段');
      return;
    }

    if (db.users.some(u => u.username === username)) {
      errorResponse(res, 400, '用户名已存在');
      return;
    }

    const newUser = insert(db.users, {
      username,
      realName,
      role,
      avatar: avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`,
      areaId: areaId ? parseInt(areaId) : undefined,
      teamId: teamId ? parseInt(teamId) : undefined,
      phone,
      createdAt: formatDate(new Date()),
    });

    if (req.user) {
      addAuditLog({
        userId: req.user.id,
        username: req.user.username,
        action: 'create',
        resource: 'user',
        resourceId: newUser.id,
        details: { username: newUser.username, realName: newUser.realName, role },
      });
    }

    successResponse(res, enrichUser(newUser), '用户创建成功');
      return;
  } catch (err) {
    errorResponse(res, 500, '用户创建失败', err);
      return;
  }
});

router.put('/users/:id', authMiddleware, requireRole('admin'), async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(200, 400);

  try {
    const id = parseInt(req.params.id);
    const existing = findById(db.users, id);

    if (!existing) {
      errorResponse(res, 404, '用户不存在');
      return;
    }

    const { username, realName, role, avatar, areaId, teamId, phone } = req.body;

    if (username && username !== existing.username && db.users.some(u => u.username === username && u.id !== id)) {
      errorResponse(res, 400, '用户名已存在');
      return;
    }

    const updated = update(db.users, id, {
      ...(username !== undefined && { username }),
      ...(realName !== undefined && { realName }),
      ...(role !== undefined && { role }),
      ...(avatar !== undefined && { avatar }),
      ...(areaId !== undefined && { areaId: areaId ? parseInt(areaId) : undefined }),
      ...(teamId !== undefined && { teamId: teamId ? parseInt(teamId) : undefined }),
      ...(phone !== undefined && { phone }),
    });

    if (req.user && updated) {
      addAuditLog({
        userId: req.user.id,
        username: req.user.username,
        action: 'update',
        resource: 'user',
        resourceId: id,
        details: req.body,
      });
    }

    successResponse(res, updated ? enrichUser(updated) : null, '用户更新成功');
      return;
  } catch (err) {
    errorResponse(res, 500, '用户更新失败', err);
      return;
  }
});

router.delete('/users/:id', authMiddleware, requireRole('admin'), async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(200, 400);

  try {
    const id = parseInt(req.params.id);
    const existing = findById(db.users, id);

    if (!existing) {
      errorResponse(res, 404, '用户不存在');
      return;
    }

    if (existing.username === 'admin') {
      errorResponse(res, 400, '不能删除系统管理员');
      return;
    }

    const deleted = remove(db.users, id);

    if (req.user && deleted) {
      addAuditLog({
        userId: req.user.id,
        username: req.user.username,
        action: 'delete',
        resource: 'user',
        resourceId: id,
        details: { username: existing.username, realName: existing.realName },
      });
    }

    successResponse(res, { deleted }, '用户删除成功');
      return;
  } catch (err) {
    errorResponse(res, 500, '用户删除失败', err);
      return;
  }
});

router.get('/teams', authMiddleware, requireRole('supervisor', 'admin'), async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(100, 200);

  try {
    const districtId = req.query.districtId ? parseInt(req.query.districtId as string) : undefined;

    let filtered = db.teams.slice();

    if (districtId) {
      filtered = filtered.filter(t => t.districtId === districtId);
    }

    const list = filtered.map(enrichTeam);

    successResponse(res, list, '获取班组列表成功');
      return;
  } catch (err) {
    errorResponse(res, 500, '获取班组列表失败', err);
      return;
  }
});

router.post('/teams', authMiddleware, requireRole('admin'), async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(200, 400);

  try {
    const { name, supervisorId, districtId, memberIds } = req.body;

    if (!name) {
      errorResponse(res, 400, '请填写班组名称');
      return;
    }

    const newTeam = insert(db.teams, {
      name,
      supervisorId: supervisorId ? parseInt(supervisorId) : undefined,
      districtId: districtId ? parseInt(districtId) : undefined,
      memberIds: memberIds || [],
    });

    if (req.user) {
      addAuditLog({
        userId: req.user.id,
        username: req.user.username,
        action: 'create',
        resource: 'team',
        resourceId: newTeam.id,
        details: { name },
      });
    }

    successResponse(res, enrichTeam(newTeam), '班组创建成功');
      return;
  } catch (err) {
    errorResponse(res, 500, '班组创建失败', err);
      return;
  }
});

router.get('/districts', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(100, 200);

  try {
    const list = db.districts.map(enrichDistrict);
    successResponse(res, list, '获取区域列表成功');
      return;
  } catch (err) {
    errorResponse(res, 500, '获取区域列表失败', err);
      return;
  }
});

router.get('/permissions', authMiddleware, requireRole('admin'), async (req: Request, res: Response) => {
  await simulateDelay(100, 250);

  try {
    const permissions = db.permissions;

    const roleDetails = permissions.roles.map(role => ({
      key: role,
      name: roleNames[role] || role,
      userCount: db.users.filter(u => u.role === role).length,
    }));

    successResponse(res, {
      roles: permissions.roles,
      permissions: permissions.permissions,
      roleDetails,
      permissionMatrix: permissions.permissions,
    }, '获取权限矩阵成功');
    return;
  } catch (err) {
    errorResponse(res, 500, '获取权限矩阵失败', err);
      return;
  }
});

router.put('/permissions/:role', authMiddleware, requireRole('admin'), async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(200, 400);

  try {
    const role = req.params.role;

    if (!db.permissions.roles.includes(role)) {
      errorResponse(res, 404, '角色不存在');
      return;
    }

    const { permissions } = req.body;

    if (!permissions || !Array.isArray(permissions)) {
      errorResponse(res, 400, '权限格式错误');
      return;
    }

    Object.keys(db.permissions.permissions).forEach(permKey => {
      const currentRoles = db.permissions.permissions[permKey];
      if (permissions.includes(permKey)) {
        if (!currentRoles.includes(role)) {
          db.permissions.permissions[permKey] = [...currentRoles, role];
        }
      } else {
        db.permissions.permissions[permKey] = currentRoles.filter(r => r !== role);
      }
    });

    if (req.user) {
      addAuditLog({
        userId: req.user.id,
        username: req.user.username,
        action: 'update',
        resource: 'permission',
        details: { role, permissions },
      });
    }

    successResponse(res, {
      permissions,
      updated: true,
    }, `更新${roleNames[role] || role}权限成功`);
  } catch (err) {
    errorResponse(res, 500, '更新权限失败', err);
      return;
  }
});

router.get('/audit-logs', authMiddleware, requireRole('admin'), async (req: Request, res: Response): Promise<void> => {
  await simulateDelay(150, 300);

  try {
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 30;
    const keyword = (req.query.keyword as string) || '';
    const userId = req.query.userId ? parseInt(req.query.userId as string) : undefined;
    const action = req.query.action as string | undefined;
    const resource = req.query.resource as string | undefined;
    const dateFrom = req.query.dateFrom as string | undefined;
    const dateTo = req.query.dateTo as string | undefined;

    let filtered = db.auditLogs.slice();

    if (keyword) {
      const kw = keyword.toLowerCase();
      filtered = filtered.filter(l =>
        l.username.toLowerCase().includes(kw) ||
        l.action.toLowerCase().includes(kw) ||
        l.resource.toLowerCase().includes(kw)
      );
    }

    if (userId) {
      filtered = filtered.filter(l => l.userId === userId);
    }

    if (action) {
      filtered = filtered.filter(l => l.action === action);
    }

    if (resource) {
      filtered = filtered.filter(l => l.resource === resource);
    }

    if (dateFrom) {
      filtered = filtered.filter(l => new Date(l.createdAt) >= new Date(dateFrom));
    }

    if (dateTo) {
      filtered = filtered.filter(l => new Date(l.createdAt) <= new Date(dateTo + 'T23:59:59'));
    }

    const paginated = paginate(filtered, page, pageSize);

    const actionTypes = Array.from(new Set(db.auditLogs.map(l => l.action)));
    const resourceTypes = Array.from(new Set(db.auditLogs.map(l => l.resource)));

    successResponse(res, {
      total: paginated.total,
      page: paginated.page,
      pageSize: paginated.pageSize,
      totalPages: paginated.totalPages,
      filters: {
        actionTypes,
        resourceTypes,
      },
    } as any, '获取审计日志成功');
  } catch (err) {
    errorResponse(res, 500, '获取审计日志失败', err);
      return;
  }
});

export default router;



