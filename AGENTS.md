# kapi-ui

## Practices

### Maintainable

- Make the smallest change that solves the problem. Reuse existing code and patterns before adding new ones.
- No abstractions or options for needs that don't exist yet. No new dependency for something a few lines can do.
- Keep the tiers separate: `src/browser` (overlay), `src/node` (plugin and agents), `src/cli` (setup).
- Fix bugs at the shared root cause, not in each caller.

### Readable

- Use clear, descriptive names. Prefer straightforward code over clever code.
- Comments explain why, not what. Update them when the code changes.
- Keep the README in step with user-facing changes, in plain language.

### Verifiable

- Run `npm test` (it builds first) before calling a change done.
- New or changed logic gets a check in `test/` that fails if the logic breaks.
- For overlay or integration changes, also try them in a real app in the browser.
- Report what was and wasn't verified. Never describe untested behavior as working.

## Agent skills

### Issue tracker

Issues and specs are local markdown files under `.scratch/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default labels: needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context. See `docs/agents/domain.md`.
