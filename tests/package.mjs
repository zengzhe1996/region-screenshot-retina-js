import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const cwd = mkdtempSync(join(tmpdir(), 'region-screenshot-consumer-'))
const npm = (args, directory) => execFileSync('npm', args, {
  cwd: directory, encoding: 'utf8', shell: process.platform === 'win32'
})
const name = 'region-screenshot-retina-js'
try {
  const [pack] = JSON.parse(npm(['pack', '--json', '--ignore-scripts', '--pack-destination', cwd]))
  assert.equal(pack.name, name)
  for (const file of ['region-screenshot.mjs', 'region-screenshot.umd.js',
    'region-screenshot.d.mts', 'region-screenshot.umd.d.ts']) {
    assert.ok(pack.files.some(f => f.path === 'dist/' + file), 'Missing ' + file)
  }

  writeFileSync(join(cwd, 'package.json'), '{"private":true}')
  npm(['install', '--offline', '--no-audit', '--no-fund', '--ignore-scripts', './' + pack.filename], cwd)
  for (const file of ['consumer.mts', 'consumer.cts']) {
    copyFileSync('tests/types/' + file, join(cwd, file))
  }

  const tsc = resolve('node_modules/typescript/bin/tsc')
  const compile = args => execFileSync(process.execPath,
    [tsc, '--strict', '--noEmit', '--target', 'ES2020', ...args], { cwd, stdio: 'inherit' })
  compile(['--module', 'ESNext', '--moduleResolution', 'node', 'consumer.mts'])
  compile(['--module', 'NodeNext', 'consumer.mts', 'consumer.cts'])
  compile(['--module', 'ESNext', '--moduleResolution', 'bundler', 'consumer.mts'])
  execFileSync(process.execPath, ['-e', `
    const assert = require('node:assert/strict')
    assert.equal(typeof require('${name}'), 'function')
    import('${name}').then(m => assert.equal(typeof m.default, 'function'))
  `], { cwd, stdio: 'inherit' })
  console.log('PASS npm package, CommonJS, ESM and TypeScript consumers')
} finally {
  rmSync(cwd, { recursive: true, maxRetries: 3 })
}
