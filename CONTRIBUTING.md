# Contributing

Thanks for helping. The people using this app produce documents that lead to real
payments, so correctness matters more than speed.

## Setup

```bash
pnpm install
pnpm dev        # http://localhost:5173
pnpm check      # typecheck + tests + production build — run before opening a PR
```

Node.js 20+ and pnpm 10 are required (`npm`/`yarn` are blocked by a preinstall check).
New dependencies must have been published for at least a day
(`minimumReleaseAge` in `pnpm-workspace.yaml`).

## Where to make changes

Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) first. In short:

- **Calculations or validation** → `src/domain/`, with tests next to the file.
- **Excel layout** → `src/export/sheets.ts` (pure; add a test).
- **Printed document layout** → `src/modules/*/…Document.tsx` and `src/styles/documents.css`.
- **UI** → `src/components/`, `src/modules/*/…Page.tsx`, `src/styles/app.css` (use the tokens).

## Rules for sensitive changes

**Calculation rules** (`docs/CALCULATIONS.md`): explain the source of the rule (an
order, circular or written instruction from the responsible office), include worked
examples as tests, and describe the before/after effect in the PR. Do not "fix"
a rule because it looks odd — open an issue instead.

**Document wording and layout**: the certification texts and table structure appear
on submitted paperwork. Attach before/after PDF screenshots to the PR.

**Stored data**: keep the existing `localStorage` keys and formats readable. If a
format must change, add a version field and a migration in the matching
`normalize…` function, with a test that loads old data.

## Checklist for a pull request

- `pnpm check` passes
- Tested in a browser: the changed module's form, preview, PDF, Excel and print
- Checked a narrow (≈390 px) screen if UI changed
- Keyboard: every new control can be reached and used without a mouse
- No real names, account numbers or other personal data in code, tests, screenshots
  or fixtures

## Commits

Small, focused commits with a message that says why. Do not commit `dist/`, `.env`
files or exported reports.
