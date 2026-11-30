# Project Architecture Rules

- Keep store settings in a framework-neutral, Zod-validated `SiteConfig`; browser storage is a temporary preview adapter, and the Next.js migration must replace it with authenticated server-side persistence so edits can be shared securely.

## Agent skills

### Issue tracker

GitHub Issues via `gh` CLI (`lazy-boy4/zavira-s-fragrance-emporium`). See `docs/agents/issue-tracker.md`.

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
