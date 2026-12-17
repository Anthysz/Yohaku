# Contributing to Yohaku

Yohaku helps artists and their teams plan events and spot scheduling conflicts. Contributions can include bug reports, tests, documentation, and code.

## Start from dev

Use `dev` for active development and `main` for stable releases. For a pull request, create a branch from the latest `dev` in your fork or local checkout.

```sh
git switch dev
git pull --ff-only
git switch -c fix/participant-error-path
```

Choose a short name that describes the change, such as `feat/event-validation` or `fix/participant-error-path`. Open your pull request against `dev`.

## Write a commit message

Use `type(scope): description`. Start the description with a verb and explain what changed. A scope is optional for repository-wide changes. These messages will help generate changelogs when release automation is added.

| Type | When to use it | Example |
| --- | --- | --- |
| `feat` | New behavior | `feat(engine): detect duplicate participants` |
| `fix` | A bug fix | `fix(engine): preserve the role field in error paths` |
| `refactor` | Internal changes that preserve behavior | `refactor(engine): extract participant key generation` |
| `perf` | Performance improvement | `perf(engine): skip error allocation in boolean mode` |
| `test` | Test coverage | `test(engine): cover duplicates at index zero` |
| `docs` | Documentation | `docs: add contribution guidelines` |
| `build` | Dependencies or build tools | `build(engine): add Vitest` |
| `ci` | Automation | `ci: run engine tests on pull requests` |
| `chore` | Routine maintenance | `chore(web): remove unused starter assets` |

Use the area affected as the scope. Common choices include `engine`, `database`, `web`, and `docker`.

### Breaking changes

If existing callers must change their code, add `!` before the colon and explain how to migrate in the commit body.

```text
refactor(engine)!: replace validation fields with paths

BREAKING CHANGE: ValidationError.field has been removed. Use
error.path to locate the affected input. A path can identify
an entire row or a specific field.
```

## Keep the engine reusable

Yohaku plans to publish `@yohaku/engine` as a standalone package. Keep scheduling logic independent of Next.js, browser storage, and database connections. Expose public functions and types through `packages/engine/src/index.ts` so consumers can import from the package root.

For validation changes, check both boolean and detailed modes. For example, if the same person and role appear at indices 0 and 2, boolean mode should return `false`. Detailed mode should identify row 2 and link back to row 0. The same person with two different roles should pass that check.

## Submit a pull request

- Explain what changed and why.
- Describe how you verified the change, including any checks you could not run.
- Include a small reproduction for a bug fix. Use fictional participant data.
- Mention any migration needed for existing callers or databases.

Keep credentials, local database contents, and private schedules out of commits and issue reports.
