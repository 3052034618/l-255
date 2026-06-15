/**
 * This is a API server
 */

import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import path from 'path'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import authRoutes from './routes/auth.js'
import dashboardRoutes from './routes/dashboard.js'
import greenlandsRoutes from './routes/greenlands.js'
import plantsRoutes from './routes/plants.js'
import workOrdersRoutes from './routes/workorders.js'
import pestRoutes from './routes/pest.js'
import equipmentRoutes from './routes/equipment.js'
import costRoutes from './routes/cost.js'
import systemRoutes from './routes/system.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config()

const app: express.Application = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

app.use((req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Powered-By', 'Greenland Management API')
  next()
})

/**
 * API Routes
 */
app.use('/api/auth', authRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/greenlands', greenlandsRoutes)
app.use('/api/plants', plantsRoutes)
app.use('/api/workorders', workOrdersRoutes)
app.use('/api/pest-alerts', pestRoutes)
app.use('/api/devices', equipmentRoutes)
app.use('/', costRoutes)
app.use('/api', systemRoutes)

/**
 * health check
 */
app.use(
  '/api/health',
  (req: Request, res: Response, next: NextFunction): void => {
    res.status(200).json({
      code: 0,
      message: 'success',
      data: {
        status: 'ok',
        timestamp: Date.now(),
        version: '1.0.0',
      },
      timestamp: Date.now(),
    })
  },
)

/**
 * API index
 */
app.use(
  '/api',
  (req: Request, res: Response, next: NextFunction): void => {
    if (req.method === 'GET' && req.path === '/') {
      res.status(200).json({
        code: 0,
        message: 'success',
        data: {
          name: '城市园林绿化智慧养护管理平台 API',
          version: '1.0.0',
          endpoints: {
            auth: '/api/auth',
            dashboard: '/api/dashboard',
            greenlands: '/api/greenlands',
            plants: '/api/plants',
            workorders: '/api/workorders',
            pest_alerts: '/api/pest-alerts',
            devices: '/api/devices',
            settlements: '/api/settlements',
            users: '/api/users',
            teams: '/api/teams',
            districts: '/api/districts',
            permissions: '/api/permissions',
            audit_logs: '/api/audit-logs',
          },
        },
        timestamp: Date.now(),
      })
      return
    }
    next()
  },
)

/**
 * error handler middleware
 */
app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('[API Error]:', error)
  res.status(500).json({
    code: 500,
    message: '服务器内部错误',
    errors: process.env.NODE_ENV === 'development' ? error.message : undefined,
    timestamp: Date.now(),
  })
})

/**
 * 404 handler
 */
app.use((req: Request, res: Response) => {
  res.status(404).json({
    code: 404,
    message: `API路径不存在: ${req.method} ${req.path}`,
    timestamp: Date.now(),
  })
})

export default app
