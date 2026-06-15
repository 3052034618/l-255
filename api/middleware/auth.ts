import type { Request, Response, NextFunction } from 'express';
import { db, addAuditLog } from '../db/database.js';
import type { User } from '../../shared/types.js';

declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

export interface TokenPayload {
  userId: number;
  username: string;
  role: string;
  timestamp: number;
}

export const encodeToken = (payload: TokenPayload): string => {
  const jsonStr = JSON.stringify(payload);
  return Buffer.from(jsonStr, 'utf-8').toString('base64');
};

export const decodeToken = (token: string): TokenPayload | null => {
  try {
    const jsonStr = Buffer.from(token, 'base64').toString('utf-8');
    const payload = JSON.parse(jsonStr) as TokenPayload;
    if (!payload.userId || !payload.username || !payload.role) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
};

export const successResponse = <T>(res: Response, data: T, message: string = 'success', total?: number) => {
  const response: any = {
    code: 0,
    message,
    data,
    timestamp: Date.now(),
  };
  if (total !== undefined) {
    response.total = total;
  }
  return res.status(200).json(response);
};

export const errorResponse = (res: Response, code: number, message: string, errors?: any, statusCode: number = 200) => {
  return res.status(statusCode).json({
    code,
    message,
    errors,
    timestamp: Date.now(),
  });
};

export const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return errorResponse(res, 401, '未授权访问，请先登录', null, 401);
  }

  const token = authHeader.slice(7);

  if (!token) {
    return errorResponse(res, 401, 'Token为空', null, 401);
  }

  const payload = decodeToken(token);

  if (!payload) {
    return errorResponse(res, 401, '无效的Token', null, 401);
  }

  const user = db.users.find(u => u.id === payload.userId);

  if (!user) {
    return errorResponse(res, 401, '用户不存在', null, 401);
  }

  req.user = user;
  next();
};

export const optionalAuthMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    const payload = decodeToken(token);
    if (payload) {
      const user = db.users.find(u => u.id === payload.userId);
      if (user) {
        req.user = user;
      }
    }
  }

  next();
};

export const requireRole = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return errorResponse(res, 401, '未授权访问，请先登录', null, 401);
    }

    if (!roles.includes(req.user.role)) {
      return errorResponse(res, 403, `没有权限访问该资源，需要以下角色之一: ${roles.join(', ')}`, null, 403);
    }

    next();
  };
};

export const requirePermission = (permission: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return errorResponse(res, 401, '未授权访问，请先登录', null, 401);
    }

    const allowedRoles = db.permissions.permissions[permission];
    if (!allowedRoles || !allowedRoles.includes(req.user.role)) {
      return errorResponse(res, 403, `没有权限执行此操作: ${permission}`, null, 403);
    }

    next();
  };
};

export { addAuditLog };

