import kapiVitePlugin from './vite-plugin.js'
import { captureAstroSources } from '../browser/astro-source.js'
import type { KapiOptions } from './types.js'

// Just the parts of Astro's integration API used here, so that kapi-ui doesn't
// need astro as a dependency.
interface ConfigSetup {
  command: string
  config: { devToolbar: { enabled: boolean } }
  updateConfig(config: { vite: { plugins: unknown[] } }): void
  injectScript(stage: 'head-inline' | 'page', content: string): void
  logger: { warn(message: string): void }
}

export default function kapi(options: KapiOptions) {
  return {
    name: 'kapi-ui',
    hooks: {
      'astro:config:setup': ({ command, config, updateConfig, injectScript, logger }: ConfigSetup) => {
        if (command !== 'dev') return

        // Vue instrumentation is left out: in Astro, islands resolve to the
        // surrounding .astro element.
        const { transform, transformIndexHtml, ...plugin } = kapiVitePlugin(options)
        updateConfig({ vite: { plugins: [plugin] } })

        if (!config.devToolbar.enabled) {
          logger.warn(
            '`devToolbar.enabled` is false, so Astro records no source locations. Set it to true in your Astro config.',
          )
        }

        // Astro renders its own HTML, so transformIndexHtml never runs.
        injectScript('head-inline', `(${captureAstroSources})(document, ${JSON.stringify(process.cwd())})`)
        if (options.agent === false) injectScript('head-inline', 'window.__KAPI_AGENT_ENABLED__=false')
        injectScript('page', 'import "/@kapi-ui/overlay"')
      },
    },
  }
}
