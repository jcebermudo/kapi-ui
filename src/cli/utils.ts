import { builders, loadFile, writeFile } from 'magicast'
import { addVitePlugin, addNuxtModule } from 'magicast/helpers'
import { existsSync, readFileSync } from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { execSync, spawnSync } from 'child_process'
import type { Framework, CodingAgent, AgentChoice } from './types.js'

// dist/cli/utils.js -> package root (two levels up from dist/cli/)
const kapiRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const kapiPkg = JSON.parse(readFileSync(path.join(kapiRoot, 'package.json'), 'utf-8'))
export const KAPI_PACKAGE_NAME: string = kapiPkg.name

export function installKapi(cwd: string) {
  console.log(`Installing ${KAPI_PACKAGE_NAME}...`)
  execSync(`npm install ${KAPI_PACKAGE_NAME} -D`, { cwd, stdio: 'inherit' })
}

export const NUXT_CONFIG_CANDIDATES = ['nuxt.config.ts', 'nuxt.config.js', 'nuxt.config.mjs', 'nuxt.config.mts', 'nuxt.config.cjs']
export const ASTRO_CONFIG_CANDIDATES = ['astro.config.mjs', 'astro.config.ts', 'astro.config.js', 'astro.config.mts', 'astro.config.cjs']
export const VITE_CONFIG_CANDIDATES = ['vite.config.ts', 'vite.config.js', 'vite.config.mjs', 'vite.config.mts', 'vite.config.cjs']

// kapi supports Nuxt, Astro, and Vite + Vue, so setup detects which one it's
// dealing with instead of asking. A config file settles Nuxt or Astro (neither
// always lists its UI library as a direct dependency). Astro is checked before
// `vue`, since an Astro project may use Vue too.
export function detectFramework(cwd: string): Framework | null {
  const has = (files: string[]) => files.some((f) => existsSync(path.join(cwd, f)))
  if (has(NUXT_CONFIG_CANDIDATES)) return 'nuxt'
  if (has(ASTRO_CONFIG_CANDIDATES)) return 'astro'

  const pkgPath = path.join(cwd, 'package.json')
  if (!existsSync(pkgPath)) return null

  try {
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf-8'))
    const dependencies = { ...pkg.dependencies, ...pkg.devDependencies }
    if (dependencies.astro) return 'astro'
    return dependencies.vue ? 'vite' : null
  } catch {
    return null
  }
}

export function isAgentInstalled(agent: CodingAgent): boolean {
  const result = spawnSync(agent, ['--version'], { stdio: 'ignore' })
  const error = result.error as NodeJS.ErrnoException | undefined
  return error?.code !== 'ENOENT'
}

export function detectInstalledAgents(): CodingAgent[] {
  return (['claude', 'codex'] as const).filter(isAgentInstalled)
}

export async function injectVitePlugin(cwd: string, agent: AgentChoice) {
  const configFile = VITE_CONFIG_CANDIDATES.find((f) => existsSync(path.join(cwd, f)))

  if (!configFile) {
    throw new Error('No vite.config found.')
  }

  const configPath = path.join(cwd, configFile)
  const importSpecifier = `${KAPI_PACKAGE_NAME}/vite-plugin`

  const existingSource = readFileSync(configPath, 'utf-8')
  if (existingSource.includes(importSpecifier)) {
    console.log(`✔ kapi plugin already configured in ${configFile}`)
    return
  }

  const mod = await loadFile(configPath)

  addVitePlugin(mod, {
    from: importSpecifier,
    imported: 'default',
    constructor: 'kapi',
    options: { agent },
  })

  await writeFile(mod, configPath)
  console.log(`✔ Added kapi plugin to ${configFile}`)
}

export async function injectNuxtModule(cwd: string, agent: AgentChoice) {
  const configFile = NUXT_CONFIG_CANDIDATES.find((f) => existsSync(path.join(cwd, f)))

  if (!configFile) {
    throw new Error('No nuxt.config found.')
  }

  const configPath = path.join(cwd, configFile)
  const moduleSpecifier = `${KAPI_PACKAGE_NAME}/nuxt`

  const existingSource = readFileSync(configPath, 'utf-8')
  if (existingSource.includes(moduleSpecifier)) {
    console.log(`✔ kapi module already configured in ${configFile}`)
    return
  }

  const mod = await loadFile(configPath)

  // Nuxt renders HTML through Nitro, not Vite's transformIndexHtml, so the
  // overlay can't be injected as a plain Vite plugin the way it is for Vite
  // apps. Registering it as a Nuxt module (kapi-ui/nuxt) lets it inject the
  // overlay script via unhead and add the Vite plugin through @nuxt/kit.
  addNuxtModule(mod, moduleSpecifier, 'kapi', { agent })

  await writeFile(mod, configPath)
  console.log(`✔ Added kapi module to ${configFile}`)
}

export async function injectAstroIntegration(cwd: string, agent: AgentChoice) {
  const configFile = ASTRO_CONFIG_CANDIDATES.find((f) => existsSync(path.join(cwd, f)))

  if (!configFile) {
    throw new Error('No astro.config found.')
  }

  const configPath = path.join(cwd, configFile)
  const integrationSpecifier = `${KAPI_PACKAGE_NAME}/astro`

  if (readFileSync(configPath, 'utf-8').includes(integrationSpecifier)) {
    console.log(`✔ kapi integration already configured in ${configFile}`)
    return
  }

  const mod = await loadFile(configPath)
  const exported = mod.exports.default
  const config = exported.$type === 'function-call' ? exported.$args[0] : exported

  mod.imports.$add({ from: integrationSpecifier, imported: 'default', local: 'kapi' })
  config.integrations ||= []
  config.integrations.push(builders.functionCall('kapi', { agent }))

  await writeFile(mod, configPath)
  console.log(`✔ Added kapi integration to ${configFile}`)
}
