import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { injectAstroIntegration } from '../dist/cli/utils.js'
import kapi from '../dist/node/astro-integration.js'

// Setup: wrapped and plain exports, with and without existing integrations.
for (const source of [
  "import { defineConfig } from 'astro/config'\nimport x from 'x'\nexport default defineConfig({ integrations: [x()] })\n",
  'export default {}\n',
]) {
  const dir = mkdtempSync(path.join(tmpdir(), 'kapi-'))
  try {
    const file = path.join(dir, 'astro.config.mjs')
    writeFileSync(file, source)
    await injectAstroIntegration(dir, 'codex')
    const once = readFileSync(file, 'utf8')
    assert.match(once, /from "kapi-ui\/astro"/)
    assert.match(once, /kapi\(\{\s*agent: "codex"/)
    if (source.includes('x()')) assert.match(once, /x\(\), kapi/)
    await injectAstroIntegration(dir, 'codex')
    assert.equal(readFileSync(file, 'utf8'), once, 'running setup twice changes nothing')
  } finally {
    rmSync(dir, { recursive: true })
  }
}

// Integration: what it adds to Astro.
function run(command, enabled, agent) {
  const added = { plugins: [], scripts: [], warnings: [] }
  kapi({ agent }).hooks['astro:config:setup']({
    command,
    config: { devToolbar: { enabled } },
    updateConfig: (c) => added.plugins.push(...c.vite.plugins),
    injectScript: (stage, content) => added.scripts.push(content),
    logger: { warn: (m) => added.warnings.push(m) },
  })
  return added
}
assert.deepEqual(run('build', true, 'claude'), { plugins: [], scripts: [], warnings: [] })
const dev = run('dev', true, 'claude')
assert.equal(dev.plugins[0].transform, undefined)
assert.equal(dev.warnings.length, 0)
assert.ok(dev.scripts.some((s) => s.includes('/@kapi-ui/overlay')))
const manual = run('dev', false, false)
assert.match(manual.warnings[0], /devToolbar\.enabled/)
assert.ok(manual.scripts.includes('window.__KAPI_AGENT_ENABLED__=false'))

console.log('Astro setup checks passed.')
