import type { AgentClient } from './types.js'

interface Connection {
  socket: object
  send(event: string, data?: unknown): void
}

interface Tab {
  client: AgentClient
  connection: Connection | null
  status?: unknown // latest progress of a running turn
  missed?: [string, unknown] // how a turn ended while the tab was away
  timer?: ReturnType<typeof setTimeout>
}

// One AgentClient per browser tab, not per socket: Astro reloads the page on
// every `.astro` edit, so the agent's own first edit disconnects the tab. Only
// a tab that stays away for `graceMs` counts as closed.
export function createTabClients(onGone: (client: AgentClient) => void, graceMs = 10_000) {
  const tabs = new Map<string, Tab>()

  const attach = (tab: Tab, connection: Connection) => {
    clearTimeout(tab.timer)
    tab.connection = connection
  }

  return {
    clientFor(id: string, connection: Connection): AgentClient {
      let tab = tabs.get(id)
      if (!tab) {
        const created: Tab = {
          connection,
          client: {
            send(event, data) {
              created.status = event === 'kapi:processing' ? data : undefined
              if (created.connection) created.connection.send(event, data)
              else if (event !== 'kapi:processing') created.missed = [event, data]
            },
          },
        }
        tabs.set(id, (tab = created))
      }
      attach(tab, connection)
      return tab.client
    },
    reconnect(id: string, connection: Connection) {
      const tab = tabs.get(id)
      if (!tab) return
      attach(tab, connection)
      if (tab.missed) connection.send(...tab.missed)
      else if (tab.status !== undefined) connection.send('kapi:processing', tab.status)
      tab.missed = undefined
    },
    // Forget a stopped run's progress so a reload doesn't bring it back.
    stopped(id: string) {
      const tab = tabs.get(id)
      if (tab) tab.status = undefined
    },
    disconnect(socket: object) {
      for (const [id, tab] of tabs) {
        if (tab.connection?.socket !== socket) continue
        tab.connection = null
        tab.timer = setTimeout(() => {
          tabs.delete(id)
          onGone(tab.client)
        }, graceMs)
      }
    },
  }
}
