# Contributing

We welcome contributions! Here's how you can get involved:

## Getting Started

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'feat: add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## Project Guidelines

- Your branch name should follow [Conventional Branch](https://conventionalbranch.org/) format
- Use TypeScript with strict compiler checks
- Follow the existing code style
- Add doc comments for public items
- Write clear, descriptive commit messages following [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) style

## Testing

Before submitting a pull request, please ensure that:

1. The project builds without errors (`npm run build`)
2. You run the formatter (`npm run fmt`)
3. Formatting, lint and type checks pass (`npm run check`)
4. All tests pass (`npm test`)
5. The code follows the project guidelines
6. New functionality includes appropriate tests

## Third-Party Notices

When adding an npm dependency, update `package.json` and `package-lock.json`.
When adding a bundled asset, update `scripts/licenses/assets.json` and include its license file.
Do not edit `THIRD-PARTY-NOTICES.md` by hand; regenerate it with:

```bash
npm run licenses:generate
```

Before submitting a pull request, verify the result with:

```bash
npm run licenses:check
```

## Dependency Overrides

The `overrides` in `package.json` force the version of packages that other packages bring in. They are temporary:

| Override                          | Why it is there                                                                                                                                     | Remove it once                                              |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `css-select`                      | `svgo` asks for version 6, which brings in a vulnerable `domutils` (fixed in 4.1.0). `svgo` does not officially support version 7 yet.              | `svgo` asks for 7 or later                                  |
| `css-what`                        | `svgo` asks for version 7, which is vulnerable (fixed in 8.1.0).                                                                                    | `svgo` asks for 8.1.0 or later                              |
| `tar`                             | `pacote` asks for version 7, which is vulnerable (fixed in 8.2.1).                                                                                  | `pacote` asks for 8.2.1 or later                            |
| `glob`                            | `generate-license-file` asks for version 13 and several npm packages for version 14. Both are vulnerable (fixed in 15.0.14).                        | all of them ask for 15.0.14 or later                        |
| `minimatch` in `@npmcli/arborist` | `@npmcli/arborist` asks for version 10, which is vulnerable (fixed in 11.0.8).                                                                      | `@npmcli/arborist` asks for 11.0.8 or later                 |
| `i18next` in `policygen`          | `policygen` asks for version 25, which is vulnerable (fixed in 26.3.4).                                                                             | `policygen` asks for 26.3.4 or later                        |
| `vite`                            | Without it, npm installs two versions of Vite when `vite-plus` is updated alone, or when `astro` asks for a newer Vite than the one in `vite-plus`. | `vite-plus` is gone, or no longer asks for an exact version |
| `vitest`                          | Without it, `npm install` fails with `ERESOLVE` when a `vite-plus` update changes its `vitest` version.                                             | `vite-plus` is gone, or the trial below passes              |

To see whether an override is still needed, run `npm explain` on the forced package:

```bash
npm explain glob
```

It prints lines like `overridden glob@"^15.0.16" (was "^13.0.0") from generate-license-file@4.2.5`: the version after `was` is the one that package asks for. For `vite` and `vitest`, run `npm view vite-plus dependencies.vite dependencies.vitest` instead.

To remove an override:

1. Delete its entry from `overrides`.
2. Run `npm install`, then `npm run licenses:generate`. If `npm run policies:check` fails, also run `npm run policies:generate`.
3. Run `npm audit`, `npm run check` and `npm test`. If `npm audit` reports a vulnerability, the override is still needed: new advisories can raise the versions above.

`vite` has the same value in `devDependencies` and in `overrides`. Change both together, or npm fails with `EOVERRIDE`.

To try `vitest` without its override, work in a copy of the repository:

1. Delete the `vitest` override and `package-lock.json`. Set `vite-plus` to `1.8.0`, which uses another `vitest`, and both `vite` entries to the version printed by `npm view vite-plus@1.8.0 dependencies.vite`.
2. Run `npm install --package-lock-only`.
3. Restore the versions of `vite-plus` and `vite`, and run the same command again. If it fails with `ERESOLVE`, the override is still needed.

## Development Setup

### Prerequisites

- Node.js and npm
- Git

### Installation

1. Clone the repository:

    ```bash
    git clone https://github.com/mycelium-build/datalith.git
    cd datalith
    ```

2. Install [prek](https://prek.j178.dev) and enable the Git hooks:

    ```bash
    brew install prek        # or: uv tool install prek, or: cargo install --locked prek
    prek install
    ```

    `prek install` reads `.pre-commit-config.yaml` and installs both hooks once for the clone:

    | Hook       | Runs when                          | What it does                                                                     |
    | ---------- | ---------------------------------- | -------------------------------------------------------------------------------- |
    | pre-commit | source or config files are staged  | `vp fmt` formats the staged files and stages the result                          |
    | pre-commit | source files are staged            | `vp lint` and `stylelint` check; they never fix                                  |
    | pre-commit | dependency or license files change | `licenses:check`; stale notices are regenerated and staged (`licenses:generate`) |
    | pre-commit | policy inputs change               | `policies:check`; stale pages are regenerated and staged (`policies:generate`)   |
    | pre-push   | the pushed commits touch code      | `npm run check` and `npm test`                                                   |

    The formatting, the notices and the policy pages are fixed for you, so the commit goes through
    with them. Lint is never fixed automatically: an automatic lint fix can change behavior.
    prek sets your unstaged changes aside while the hooks run. If a fix touches a file that also has
    unstaged changes, prek cannot put your changes back: it undoes the fix and stops the commit.
    Stage the whole file (or stash the rest) and commit again.

    The pre-push hooks, `vp lint` and the license hook need the generated site data: run
    `npm run prebuild` once (see below). Run every pre-commit hook on the whole tree with
    `prek run --all-files`. Bypass a hook once with `--no-verify`.

3. Build the project (application assets and documentation are cloned from GitHub):

    ```bash
    npm ci
    npm run build
    ```

4. Run the project:
    ```bash
    npm run dev
    ```

### Application assets and source refs

`npm run build` fetches everything from the [application repository](https://github.com/mycelium-build/datalith-app) through `prebuild`. On a clean checkout, run `npm run sync-assets` before tests and license checks.

- **Assets** (logos, fonts, themes, icons) come from `DATALITH_SOURCE_REF` (default: `main`, `v0.2.0-rc.1` or later).
- **Documentation** comes from the latest stable release (`/docs/vault/`) and the latest RC (`/docs/preview/vault/`) only when its target version is newer than Stable, matching downloads.

Optional environment variables:

| Variable              | Purpose                                                  |
| --------------------- | -------------------------------------------------------- |
| `DATALITH_SOURCE_REF` | Application ref for assets                               |
| `DATALITH_SOURCE_DIR` | Local application checkout, to test uncommitted assets   |
| `DATALITH_READ_TOKEN` | GitHub token, to avoid API rate limits                   |
| `SITE_BASE`           | Base path, e.g. `/datalith` to test GitHub Pages locally |

### Development Workflow

1. Make changes to the source code in the `src/` and `scripts/` directories.

2. Run tests:

    ```bash
    npm test
    ```

3. Check formatting, lint and types:
    ```bash
    npm run check
    ```

## Our stance on AI

We allow PR made with AI, but you are responsible for your code. This implies that you have reread all your code and reaches a good quality. You should always understand what you have done. If you clearly did not read the code or it is fully vibe coded we allow ourselves to close the PR without reason.

## License

By contributing to this project, you agree that your contributions will be licensed under the MIT License.
