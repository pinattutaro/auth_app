import http from 'http'
import express from 'express'
import next from 'next'
import api from './app' // 元の質問にあったExpressアプリ(auth/posts/locationsをまとめたもの)

const dev = process.env.NODE_ENV !== 'production'
const hostname = 'localhost'
const port = 3000

const nextApp = next({ dev, hostname, port })
const handle = nextApp.getRequestHandler()

nextApp.prepare().then(() => {
  const server = express()

  // /api配下は既存のExpressアプリに委譲
  server.use('/api', api)

  // それ以外はNext.jsへ
  server.use((req, res) => handle(req, res))

  const httpServer = http.createServer(server)

  httpServer.listen(port, hostname, () => {
    console.log(`Server is running on http://${hostname}:${port}`)
  })
});