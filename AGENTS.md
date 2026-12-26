# Project Architecture Rules

- Keep store settings in a framework-neutral, Zod-validated `SiteConfig`; browser storage is a temporary preview adapter, and the Next.js migration must replace it with authenticated server-side persistence so edits can be shared securely.

## Agent skills

### Issue tracker

GitHub Issues via `gh` CLI (`lazy-boy4/suchora`). See `docs/agents/issue-tracker.md`.

### Triage labels

Canonical 5-label vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context (`GLOSSARY.md` + `docs/adr/` at repo root). See `docs/agents/domain.md`.

<!-- gortex:communities:start -->

## Community Skills

| Area                          | Description | Explore                                               |
| ----------------------------- | ----------- | ----------------------------------------------------- |
| Pages Admin 3 Dirs            | 83 symbols  | `analyze(operation:"communities", id:"community-26")` |
| Pages 8 Dirs                  | 79 symbols  | `analyze(operation:"communities", id:"community-24")` |
| Components Ui 3 Dirs          | 61 symbols  | `analyze(operation:"communities", id:"community-23")` |
| Components Ui 5 Dirs          | 56 symbols  | `analyze(operation:"communities", id:"community-3")`  |
| Pages Admin Shippingsettings  | 49 symbols  | `analyze(operation:"communities", id:"community-36")` |
| Pages Admin 6 Dirs            | 44 symbols  | `analyze(operation:"communities", id:"community-11")` |
| Pages Admin 4 Dirs            | 43 symbols  | `analyze(operation:"communities", id:"community-28")` |
| 4 Dirs                        | 40 symbols  | `analyze(operation:"communities", id:"community-27")` |
| Pages Admin Producteditor     | 40 symbols  | `analyze(operation:"communities", id:"community-32")` |
| 1 Dirs Cartprovider           | 39 symbols  | `analyze(operation:"communities", id:"community-9")`  |
| Src Lib 3 Dirs Update         | 34 symbols  | `analyze(operation:"communities", id:"community-35")` |
| Pages 2 Dirs                  | 32 symbols  | `analyze(operation:"communities", id:"community-25")` |
| Components Auth 2 Dirs        | 30 symbols  | `analyze(operation:"communities", id:"community-8")`  |
| Contexts 2 Dirs               | 29 symbols  | `analyze(operation:"communities", id:"community-33")` |
| 2 Dirs Dispatch               | 25 symbols  | `analyze(operation:"communities", id:"community-10")` |
| Pages Admin Landingpageeditor | 24 symbols  | `analyze(operation:"communities", id:"community-29")` |
| Components Ui 1 Dirs          | 22 symbols  | `analyze(operation:"communities", id:"community-30")` |
| 1 Dirs Brokeredpreviewstorage | 21 symbols  | `analyze(operation:"communities", id:"community-19")` |
| 2 Dirs Readsiteconfig         | 20 symbols  | `analyze(operation:"communities", id:"community-21")` |
| Components Home 1 Dirs        | 20 symbols  | `analyze(operation:"communities", id:"community-13")` |

<!-- gortex:communities:end -->

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
