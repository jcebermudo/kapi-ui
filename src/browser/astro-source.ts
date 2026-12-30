/**
 * Copies Astro's dev-only source attributes into a shared store, because the
 * dev toolbar's audit removes them from the page (see docs/adr/0001). Also carries
 * the overlay across <ClientRouter /> page swaps.
 *
 * The Astro integration inlines this function's own source text into <head> so
 * it runs before any element is parsed: it must not use anything from outside
 * its body.
 */
export function captureAstroSources(doc: Document, root: string): void {
  const store = ((globalThis as any)[Symbol.for('kapi-ui.astro-sources')] ??= new WeakMap())
  const prefix = root.replace(/\\/g, '/').replace(/\/?$/, '/')

  const capture = (el: Element) => {
    const path = el.getAttribute('data-astro-source-file')?.replace(/\\/g, '/')
    const loc = el.getAttribute('data-astro-source-loc')
    if (!path || !loc) return
    const [line, column] = loc.split(':').map(Number)
    const file = path.startsWith(prefix) ? path.slice(prefix.length) : path
    store.set(el, { file, line, column })
  }
  const scan = (node: ParentNode) => node.querySelectorAll('[data-astro-source-file]').forEach(capture)

  scan(doc)
  new MutationObserver((mutations) => {
    for (const { addedNodes } of mutations) {
      addedNodes.forEach((node) => {
        if (node.nodeType !== 1) return
        capture(node as Element)
        scan(node as Element)
      })
    }
  }).observe(doc, { childList: true, subtree: true })

  // <ClientRouter /> replaces <body>, which would drop the overlay with it.
  // Carry the same nodes over so their listeners and state survive.
  let kept: Element[] = []
  doc.addEventListener('astro:before-swap', () => {
    kept = Array.from(doc.querySelectorAll('kapi-overlay, kapi-hover-panel, kapi-comments, [data-kapi-ui]'))
  })
  // Registered first, so this reads the new page before the audit strips it.
  doc.addEventListener('astro:after-swap', () => {
    doc.body.append(...kept)
    scan(doc)
  })
}
