# Contributing

1. Branch from `dev`. Never push to `main`.
2. Make the change. For tools, follow [docs/TOOLS.md](docs/TOOLS.md).
3. Add or update tests. Every tool has a `<Name>.test.tsx` that calls `defineToolTests`; add your own tests for calculations and file handling.
4. Run the checks in section 4 of [CLAUDE.md](CLAUDE.md), and `pnpm test`.
5. Open a pull request to `dev` that says what changed for visitors and how you tested it.

Keep pull requests small, avoid `any`, and do not commit keys or passwords.
