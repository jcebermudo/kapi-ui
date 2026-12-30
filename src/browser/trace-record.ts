import type { ComponentInfo, SourceLocation, VNodeLike } from './types.js'

// Vue re-creates vnode objects on every re-render, but a given template
// position's `props` object is a stable identity for that call site within a
// single render pass — good enough to key a lookup that only needs to survive
// from "vnode created" to "el mounted" a few lines later in the same tick.
// Vite may load this file both with and without a ?v= dependency hash.
// Share the store across those module instances and hot updates so the
// inspector reads the same locations that compiled components recorded.
const storeKey = Symbol.for('kapi-ui.source-locations')
const traceGlobal = globalThis as typeof globalThis & {
  [storeKey]?: WeakMap<object, SourceLocation>
}
const vnodeToPos = (traceGlobal[storeKey] ??= new WeakMap<object, SourceLocation>())

/**
 * Called by the wrapper the vite plugin injects around every vnode-creation
 * call (`_createElementVNode`, etc.) in a component's compiled render
 * function. Tags the vnode's `props` object with where that call came from in
 * the original `.vue` source, so it can be recovered later via `el.__vnode`.
 */
export function recordPosition<T>(file: string, line: number, column: number, vnode: T): T {
  const node = vnode as unknown as VNodeLike
  // `h(...)` (unlike the underscore-prefixed compiler helpers) can also be a
  // user-defined identifier unrelated to Vue's hyperscript function — only
  // tag objects Vue itself marked as vnodes, so a colliding `h` never gets
  // mutated with a spurious `.props`.
  if (!node || typeof node !== 'object' || node.__v_isVNode !== true) return vnode

  const props = (node.props ??= {})
  vnodeToPos.set(props, { file, line, column })
  return vnode
}

// Filled by astro-source.ts, which runs as a separate inline script in Astro apps.
const astroKey = Symbol.for('kapi-ui.astro-sources')

/**
 * The source location recorded for this exact element, if any: Astro's
 * captured attributes, or Vue's own non-enumerable `el.__vnode` back-reference
 * (set by Vue's renderer on every DOM node it creates).
 */
export function findTraceFromElement(el: Element): SourceLocation | null {
  const astro = (globalThis as { [astroKey]?: WeakMap<object, SourceLocation> })[astroKey]?.get(el)
  if (astro) return astro

  const vnode = (el as Element & { __vnode?: VNodeLike }).__vnode
  const props = vnode?.props
  return (props && vnodeToPos.get(props)) ?? null
}

// Some elements have no location of their own: plain text wrappers,
// `_createStaticVNode` content (raw innerHTML), vnodes cloned with extra props
// (which breaks the WeakMap identity link), or markup rendered by a framework
// island. The nearest ancestor with a location is the best available approximation.
export function findSourceLocation(el: Element): SourceLocation | null {
  let node: Element | null = el
  while (node) {
    const trace = findTraceFromElement(node)
    if (trace) return trace
    node = node.parentElement
  }
  return null
}

/** `.astro` components have no runtime instance, so they are named by file. */
export function componentFromSource(source: SourceLocation | null): ComponentInfo | null {
  const name = source?.file.match(/([^/]+)\.astro$/)?.[1]
  return name ? { name, file: source!.file } : null
}
