import assert from 'node:assert/strict'
import { createTabClients } from '../dist/node/tab-clients.js'

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const tab = () => {
  const received = []
  return { socket: {}, received, send: (event, data) => received.push([event, data]) }
}

const dropped = []
const tabs = createTabClients((client) => dropped.push(client), 20)

// A tab submits, then the page reloads while the agent is still working.
const before = tab()
const client = tabs.clientFor('a', before)
client.send('kapi:processing', { status: 'Editing' })
tabs.disconnect(before.socket)
const after = tab()
tabs.reconnect('a', after)
assert.deepEqual(after.received, [['kapi:processing', { status: 'Editing' }]], 'resumes the running state')
assert.equal(tabs.clientFor('a', after), client, 'same client, so stop still works')
await wait(40)
assert.equal(dropped.length, 0, 'a reload does not cancel the run')

// The run finishes while the tab is away.
tabs.disconnect(after.socket)
client.send('kapi:done')
const later = tab()
tabs.reconnect('a', later)
assert.deepEqual(later.received, [['kapi:done', undefined]])

// Done is delivered once: a later reload must not clear newer comments.
tabs.disconnect(later.socket)
const again = tab()
tabs.reconnect('a', again)
assert.deepEqual(again.received, [])

// A second turn that starts while the tab is away replaces the first's result.
tabs.disconnect(again.socket)
client.send('kapi:done')
client.send('kapi:processing', { status: 'Next' })
const last = tab()
tabs.reconnect('a', last)
assert.deepEqual(last.received, [['kapi:processing', { status: 'Next' }]])
client.send('kapi:done')

// A closed tab that never returns is cancelled.
tabs.disconnect(last.socket)
await wait(40)
assert.deepEqual(dropped, [client])

console.log('Tab reconnect checks passed.')
