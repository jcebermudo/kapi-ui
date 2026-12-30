import assert from 'node:assert/strict'
import { captureAstroSources } from '../dist/browser/astro-source.js'
import { findSourceLocation, componentFromSource } from '../dist/browser/trace-record.js'

// Minimal stand-in for an element carrying what Astro puts on it in dev.
function element(attrs = {}, children = [], parentElement = null) {
  const el = {
    nodeType: 1,
    parentElement,
    children,
    getAttribute: (name) => attrs[name] ?? null,
    removeAttribute: (name) => delete attrs[name],
    querySelectorAll: () => el.children.flatMap((c) => [c, ...c.querySelectorAll()]),
  }
  for (const child of children) child.parentElement = el
  return el
}
const astro = (file, loc) => ({ 'data-astro-source-file': file, 'data-astro-source-loc': loc })

let onMutation
globalThis.MutationObserver = class {
  constructor(callback) { onMutation = callback }
  observe() {}
}

const attrs = astro('/app/src/components/Card.astro', '1:19')
const plain = element()
const card = element(attrs, [plain])
const listeners = {}
const overlay = element()
const appended = []
const document = {
  querySelectorAll: (selector) => (selector.includes('kapi-overlay') ? [overlay] : [card, plain]),
  addEventListener: (name, listener) => (listeners[name] = listener),
  body: { append: (...nodes) => appended.push(...nodes) },
}

// Run it the way the page does: as a standalone inline script.
new Function('document', `(${captureAstroSources})(document, '/app')`)(document)
const location = { file: 'src/components/Card.astro', line: 1, column: 19 }
assert.deepEqual(findSourceLocation(card), location, 'direct hit, relative to the project')
assert.deepEqual(findSourceLocation(plain), location, 'nearest ancestor fallback')
assert.deepEqual(componentFromSource(location), { name: 'Card', file: location.file })
assert.equal(componentFromSource({ ...location, file: 'src/App.vue' }), null)

// The dev toolbar audit strips the attributes from the page.
card.removeAttribute('data-astro-source-file')
card.removeAttribute('data-astro-source-loc')
assert.deepEqual(findSourceLocation(card), location, 'survives the audit')

// Elements added later, e.g. by a page swap, including nested ones.
const nested = element(astro('/app/src/pages/about.astro', '7:15'))
onMutation([{ addedNodes: [element({}, [nested]), { nodeType: 3 }] }])
assert.deepEqual(findSourceLocation(nested), { file: 'src/pages/about.astro', line: 7, column: 15 })
assert.equal(findSourceLocation(element()), null)

// A page swap replaces <body>; the overlay is carried over.
listeners['astro:before-swap']()
listeners['astro:after-swap']()
assert.deepEqual(appended, [overlay])

console.log('Astro source-location checks passed.')
