# Working rules

## Branches

- `develop` collects all the work that is not released yet: new branches start there and pull requests target it.
- `main` only receives releases: every push publishes the site on GitHub Pages.

## Tests

- Before every push: `npm run check` (lint, Prettier, unit tests). The `.githooks/pre-push` hook, installed by `npm install`, runs it by itself.
- Before every pull request: all the tests. `npm run pr` runs them and, if they pass, opens the pull request to `develop`.
- A new rule or function comes with its unit test, in `tests/unit/`.
- Test browsers always start muted (`--mute-audio`), even in throwaway scripts.

## Agents

- The agents live in `.opencode/agents/`; `.claude/agents` is a link to that folder, so each agent exists once and both OpenCode and Claude Code load it. `CLAUDE.md` is a link to this file for the same reason.
- Every agent declares `mode: subagent`: the coding agent launches it, nobody picks it by hand. A new agent needs its `description` to say when to use it.

## Changelog

- Every new version has its section in [`CHANGELOG.md`](CHANGELOG.md), with what went into it. No release without it.
- Every pull request that changes something for the player adds its lines under *Unreleased*. At release time that section takes the version number and the date, and `version` in `package.json` takes the same number.

## Language

- All documents are written in English: every `.md` file, changelog included.
- The game itself is in Italian for now and will be internationalised later. Until then new game text stays in Italian; documents quote it as it appears in the game, with the English meaning next to it when it helps.
