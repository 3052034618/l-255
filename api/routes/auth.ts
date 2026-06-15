import { Router, type Request, type Response } from 'express';
import { db, simulateDelay, addAuditLog } from '../db/database.js';
import { authMiddleware, successResponse, errorResponse, encodeToken } from '../middleware/auth.js';
import type { LoginRequest } from '../../shared/types.js';

const router = Router();

const PASSWORD_MAP: Record<string, string> = {
  admin: 'admin',
  supervisor: '123456',
  technician: '123456',
  worker: '123456',
  worker2: '123456',
  worker3: '123456',
  worker4: '123456',
  technician2: '123456',
};

router.post('/login', async (req: Request, res: Response) => {
  await simulateDelay(200, 400);

  try {
    const { username, password } = req.body as LoginRequest;

    if (!username || !password) {
      errorResponse(res, 400, '用户名和密码不能为空');
      return;
    }

    const user = db.users.find(u => u.username === username);

    if (!user) {
      errorResponse(res, 401, '用户名或密码错误');
      return;
    }

    const expectedPassword = PASSWORD_MAP[username];
    if (expectedPassword && expectedPassword !== password) {
      errorResponse(res, 401, '用户名或密码错误');
      return;
    }

    const token = encodeToken({
      userId: user.id,
      username: user.username,
      role: user.role,
      timestamp: Date.now(),
    });

    addAuditLog({
      userId: user.id,
      username: user.username,
      action: 'login',
      resource: 'auth',
      ip: req.ip,
    });

    successResponse(res, {
      token,
      user: { ...user },
    }, '登录成功');
  } catch (err) {
    errorResponse(res, 500, '服务器内部错误', err);
  }
});

router.get('/me', authMiddleware, async (req: Request, res: Response) => {
  await simulateDelay(100, 200);

  try {
    if (!req.user) {
      errorResponse(res, 401, '未登录');
      return;
    }

    const user = db.users.find(u => u.id === req.user!.id);
    if (!user) {
      errorResponse(res, 404, '用户不存在');
      return;
    }

    successResponse(res, { ...user }, '获取用户信息成功');
  } catch (err) {
    errorResponse(res, 500, '服务器内部错误', err);
  }
});

router.post('/logout', authMiddleware, async (req: Request, res: Response) => {
  await simulateDelay(100, 200);

  try {
    if (req.user) {
      addAuditLog({
        userId: req.user.id,
        username: req.user.username,
        action: 'logout',
        resource: 'auth',
        ip: req.ip,
      });
    }

    successResponse(res, null, '退出登录成功');
  } catch (err) {
    errorResponse(res, 500, '服务器内部错误', err);
  }
});

export default router;

