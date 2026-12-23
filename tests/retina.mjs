import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const chrome = process.env.CHROME_BIN || ({
  darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  win32: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
}[process.platform] || 'google-chrome')

const html = readFileSync(new URL('retina.html', import.meta.url))

const bundle = readFileSync(new URL('../dist/region-screenshot.umd.js', import.meta.url))

async function run(dpr, demo = false) {
  const assets = new Map()
  for (const file of ['lifecycle.js', 'clipboard.js']) {
    assets.set('/' + file, ['text/javascript', readFileSync(new URL(file, import.meta.url))])
  }
  let page = html
  if (demo) {
    const dir = new URL('../examples/build/', import.meta.url)
    page = readFileSync(new URL('index.html', dir), 'utf8')
      .replace('</body>', '<script src="/test-demo.js"></script></body>')
    const types = { js: 'text/javascript', css: 'text/css', png: 'image/png' }
    assets.set('/test-demo.js', [types.js, readFileSync(new URL('demo.js', import.meta.url))])
    for (const file of readdirSync(new URL('assets/', dir))) {
      const data = readFileSync(new URL('assets/' + file, dir))
      assets.set('/assets/' + file, [types[file.split('.').pop()], data])
    }
  }
  const server = createServer((req, res) => {
    if (req.url === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(page)
    } else if (assets.has(req.url)) {
      const [type, data] = assets.get(req.url)
      res.writeHead(200, { 'Content-Type': type }).end(data)
    } else if (req.url === '/dist/region-screenshot.umd.js') {
      res.writeHead(200, { 'Content-Type': 'text/javascript' }).end(bundle)
    } else if (req.url === '/result' && req.method === 'POST') {
      let result = ''
      req.on('data', chunk => { result += chunk })
      req.on('end', () => {
        res.end()
        server.emit('result', result)
      })
    } else {
      res.writeHead(404).end()
    }
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const profile = mkdtempSync(join(tmpdir(), 'region-screenshot-test-'))
  const browser = spawn(chrome, [
    '--headless', '--no-first-run', '--disable-background-networking',
    '--window-size=800,600', '--user-data-dir=' + profile,
    '--force-device-scale-factor=' + dpr, 'http://127.0.0.1:' + server.address().port
  ], { stdio: 'ignore' })
  try {
    const [status] = await Promise.race([
      once(server, 'result', { signal: AbortSignal.timeout(20000) }),
      once(browser, 'exit').then(() => { throw Error('Chrome exited before the test finished') })
    ])
    assert.equal(status, demo ? 'PASS demo' : 'PASS ' + dpr, 'DPR ' + dpr + ' — ' + status)
    console.log(status)
  } finally {
    server.close()
    if (browser.kill()) await once(browser, 'exit')
    rmSync(profile, { recursive: true, maxRetries: 3 })
  }
}
if (process.argv.includes('--demo')) {
  await run(2, true)
} else {
  for (const dpr of [1, 1.25, 1.5, 2, 3]) await run(dpr)
}
