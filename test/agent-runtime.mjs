import assert from 'node:assert/strict'
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import kapi from '../dist/node/vite-plugin.js'

// A stand-in `claude` that answers the startup turn, exits on "crash", and
// otherwise stays busy.
const bin = mkdtempSync(path.join(tmpdir(), 'kapi-bin-'))
writeFileSync(path.join(bin, 'claude'), `#!/usr/bin/env node
process.stdin.on('data', (chunk) => {
  if (chunk.includes('UI edits from visual comments')) console.log('{"type":"result"}')
  if (chunk.includes('crash')) process.exit(1)
})
`)
chmodSync(path.join(bin, 'claude'), 0o755)
process.env.PATH = `${bin}${path.delimiter}${process.env.PATH}`

const until = async (check) => {
  for (let i = 0; i < 200 && !check(); i++) await new Promise((r) => setTimeout(r, 25))
  assert.ok(check(), 'timed out')
}
// The parts of a Vite dev server the plugin talks to.
function devServer() {
  const handlers = {}
  kapi({ agent: 'claude' }).configureServer({ ws: { on: (name, handler) => (handlers[name] = handler) } })
  return handlers
}
function tab() {
  const events = []
  let close
  const socket = { on: (_name, listener) => (close = listener) }
  return { events, socket, send: (event) => events.push(event), close: () => close() }
}
function open(server) {
  const t = tab()
  server.connection(t.socket)
  return t
}

const first = devServer()
const before = open(first)
first['kapi:submit']({ tab: 'a', prompt: 'work' }, before)
await until(() => before.events.includes('kapi:processing'))

// The dev server restarts mid-run: a new plugin instance, the same tab.
before.close()
const second = devServer()
const after = open(second)
second['kapi:hello']({ tab: 'a' }, after)
assert.deepEqual(after.events, ['kapi:processing'], 'a restart keeps the run')
second['kapi:stop']({ tab: 'a' }, after)
assert.equal(after.events.at(-1), 'kapi:done')

// Claude dies without reporting a result.
second['kapi:submit']({ tab: 'a', prompt: 'crash' }, after)
await until(() => after.events.includes('kapi:error'))
const reloaded = open(second)
second['kapi:hello']({ tab: 'a' }, reloaded)
assert.ok(!reloaded.events.includes('kapi:processing'), 'no stale processing state')

rmSync(bin, { recursive: true })
console.log('Agent runtime checks passed.')
process.exit(0)
