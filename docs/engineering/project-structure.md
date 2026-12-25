# Project structure

Where things go, and what to call them.

## Folders

| Folder | Goes here if |
|---|---|
| `frontend/app` | it is a route: a page, a layout or an API handler. Keep it thin. |
| `frontend/components` | more than one feature shows it. The basic controls are in `components/ui`. |
| `frontend/features/<area>` | it belongs to one product area. React components go in its `components/`; hooks, `copy.ts` and helpers sit beside that folder. |
| `frontend/lib/<topic>` | it is logic that needs no React, Next or feature code. ESLint refuses those imports. |
| `frontend/lib/prompts` | it is a model prompt. Never write one inline. |
| `frontend/test` | it checks the whole app. Other tests sit next to the file they test. |
| `scripts` | a person or CI runs it from a terminal. |
| `specs/<number>-<name>` | it is the spec, plan or tasks of one feature. |
| `docs/<topic>` | it is any other writing. |

## Names

- React components: `PascalCase.tsx`, named after the component.
- Other TypeScript files: `camelCase.ts`. Hooks start with `use`.
- Tests: the file's name plus `.test.ts`, and listed in `npm test`.
- Docs, specs and scripts: `kebab-case`. Files with a fixed name (README, ROADMAP, LICENSE) keep it.
- Import across folders with `@/`.
- Browser storage keys never change with a rename: people's saved work is under them.
