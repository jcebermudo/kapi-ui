import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { detectFramework } from '../dist/cli/utils.js'

function detect(files) {
  const dir = mkdtempSync(path.join(tmpdir(), 'kapi-'))
  try {
    for (const [name, content] of Object.entries(files)) writeFileSync(path.join(dir, name), content)
    return detectFramework(dir)
  } finally {
    rmSync(dir, { recursive: true })
  }
}
const pkg = (dependencies) => JSON.stringify({ dependencies })

assert.equal(detect({ 'astro.config.mjs': '' }), 'astro')
assert.equal(detect({ 'package.json': pkg({ astro: '^7' }) }), 'astro')
assert.equal(detect({ 'package.json': pkg({ astro: '^7', vue: '^3' }) }), 'astro', 'Astro wins over Vue')
assert.equal(detect({ 'package.json': pkg({ vue: '^3' }) }), 'vite')
assert.equal(detect({ 'nuxt.config.ts': '' }), 'nuxt')
assert.equal(detect({ 'package.json': pkg({}) }), null)

console.log('Framework detection checks passed.')
