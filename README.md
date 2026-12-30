<p align="center">
  <img
    width="300"
    height="auto"
    alt="Kapi UI logo"
    src="https://github.com/user-attachments/assets/4a1e40af-e318-489f-afbd-f861a0375614"
  />
</p>

<p align="center">
  <strong>Point your coding agent at the exact component in your Vue, Nuxt, or Astro app.</strong>
</p>

<p align="center">
  Click an element on your page, describe the change, and send it to Claude Code or Codex along with the file and line it came from.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/kapi-ui"><img alt="npm version" src="https://img.shields.io/npm/v/kapi-ui" /></a>
  <a href="https://www.npmjs.com/package/kapi-ui"><img alt="npm downloads" src="https://img.shields.io/npm/dt/kapi-ui" /></a>
  <a href="https://github.com/jcebermudo/kapi-ui/blob/main/LICENSE"><img alt="MIT License" src="https://img.shields.io/github/license/jcebermudo/kapi-ui" /></a>
</p>

<p align="center">
  <img width="642" height="480" alt="kapi-github-demo" src="https://github.com/user-attachments/assets/d5aecaed-568d-4f76-9ec3-2d2369ede45e" />
</p>

## What it supports

| Your app      | How Kapi UI is added  |
| ------------- | --------------------- |
| Vue with Vite | `kapi-ui/vite-plugin` |
| Nuxt          | `kapi-ui/nuxt`        |
| Astro 7       | `kapi-ui/astro`       |

You can send comments to Claude Code or Codex CLI (experimental), or copy them into any other coding agent. To send them directly, install the agent's CLI and sign in first.

Kapi UI runs only in development. It adds nothing to your production build.

## Install

Run this in your project's root folder, where `package.json` is:

```bash
npx kapi-ui
```

The setup detects Vue, Nuxt, or Astro, asks how to handle your comments, installs `kapi-ui` as a dev dependency, and edits your config file. Then start your dev server as usual.

If setup picks the wrong framework, add `--vite`, `--nuxt`, or `--astro`. To skip the questions about agents, add `--agent claude`, `--agent codex`, or `--manual`.

## Manual installation

Use these steps if you prefer to edit the config yourself. First install the package:

```bash
npm install kapi-ui -D
```

Then follow the section for your framework.

### Vue with Vite

In `vite.config.ts` or `vite.config.js`:

```ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import kapi from 'kapi-ui/vite-plugin'

export default defineConfig({
  plugins: [vue(), kapi({ agent: 'claude' })],
})
```

### Nuxt

In `nuxt.config.ts`:

```ts
export default defineNuxtConfig({
  modules: ['kapi-ui/nuxt'],
  kapi: { agent: 'claude' },
})
```

### Astro

In `astro.config.mjs`:

```ts
import { defineConfig } from 'astro/config'
import kapi from 'kapi-ui/astro'

export default defineConfig({
  integrations: [kapi({ agent: 'claude' })],
})
```

If you already have integrations, add `kapi()` to the list.

Astro support has two limits:

- Source locations point to `.astro` files only. Clicking inside a Vue, React, or other framework component points to the surrounding `.astro` element.
- Leave Astro's `devToolbar.enabled` setting on (the default). If it is `false`, Kapi UI warns you and cannot show source locations.

## The `agent` option

Every setup requires it.

| Value | What happens |
|---|---|
| `'claude'` | Sends comments to Claude Code, which edits files without asking for approval |
| `'codex'` | Sends comments to Codex CLI, which can edit files in your project without asking |
| `false` | No agent. You copy the comments and paste them yourself |

## Use it

1. Click the Kapi UI button on your page to start commenting.
2. Click an element, type the change you want, and press `Enter`.
3. Press the AI button to send your comments, or the copy button to copy them.

While the agent works, click the Kapi UI button again to stop it. If you close the browser tab, the run is cancelled after 60 seconds.

| Action | How |
|---|---|
| Comment on several elements | Drag across them, or hold `Shift` and click each one |
| Cancel the comment you're writing | Press `Esc` |

## License

[MIT](https://github.com/jcebermudo/kapi-ui/blob/main/LICENSE)
