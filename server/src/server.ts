import app from './app.js'
import { env } from './config/env.js'

const server = app.listen(env.PORT, () => {
  console.log(
    `[CareerTrack Server] Listening on http://localhost:${env.PORT} (${env.NODE_ENV})`
  )
})

function shutdown(signal: string) {
  console.log(`[CareerTrack Server] Received ${signal}, shutting down gracefully...`)
  server.close(() => {
    process.exit(0)
  })
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
