import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { errorHandler } from './middleware/errorHandler.js'
import { config } from './config/constants.js'
import { swaggerSpec, swaggerUi, swaggerUiOptions } from './config/swagger.js'
import { toNodeHandler, fromNodeHeaders } from 'better-auth/node'
import { auth } from './config/auth.js'
import noteRoutes from './routes/note.routes.js'
import reminderRoutes from './routes/reminder.routes.js'

const app = express()

// Trust proxy (for production behind reverse proxy)
app.set('trust proxy', 1)

// Middleware
app.use(
  cors({
    origin: config.corsOrigins,
    credentials: true,
  })
)

// OAuth handoff: passes Better Auth session token via URL fragment so cross-origin SPAs
// work even when third-party cookies are blocked (e.g. Brave, Safari, Incognito)
app.get('/api/auth/oauth-complete', async (req, res) => {
  const requestedRedirect = typeof req.query.redirect === 'string' ? req.query.redirect.trim() : ''
  const allowedOrigins = new Set([
    ...config.corsOrigins,
    config.clientUrl.replace(/\/+$/, ''),
  ])

  let redirectBase = config.clientUrl.replace(/\/+$/, '')
  if (requestedRedirect) {
    try {
      const parsed = new URL(requestedRedirect)
      if (allowedOrigins.has(parsed.origin)) {
        redirectBase = parsed.origin
      }
    } catch {
      // Ignore malformed redirect URL and fall back to config.clientUrl
    }
  }

  try {
    const sessionData = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    })

    if (sessionData?.session?.token) {
      return res.redirect(`${redirectBase}/#token=${encodeURIComponent(sessionData.session.token)}`)
    }
  } catch (error) {
    console.error('OAuth handoff session lookup failed:', error.message)
  }

  return res.redirect(`${redirectBase}/login?error=oauth_failed`)
})

// Better Auth handler - mounted BEFORE express.json() to avoid consuming stream
app.all('/api/auth/*', toNodeHandler(auth))

app.use(express.json())
app.use(cookieParser())

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Root route - redirect to frontend
app.get('/', (req, res) => {
  const error = req.query.error
  if (error) {
    return res.redirect(`${config.clientUrl}/login?error=${encodeURIComponent(error)}`)
  }
  res.redirect(config.clientUrl)
})

// Fallback Google callback route
app.get('/api/auth/google/callback', (req, res) => {
  const query = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : ''
  res.redirect(`/api/auth/callback/google${query}`)
})

// Swagger API Documentation
if (config.enableSwagger) {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, swaggerUiOptions))
  app.get('/api-docs.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json')
    res.send(swaggerSpec)
  })
}

// Routes
app.use('/api/notes', noteRoutes)
app.use('/api/reminders', reminderRoutes)

// Error handling
app.use(errorHandler)

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    code: 'NOT_FOUND',
  })
})

export { app }
export default app
