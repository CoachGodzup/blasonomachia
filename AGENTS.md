# Working rules

## Branches

- `develop` collects all the work that is not released yet: new branches start there and pull requests target it.
- `main` only receives releases: every push publishes the site on GitHub Pages.

## Tests

- Before every push: `npm run check` (lint, Prettier, unit tests). The `.githooks/pre-push` hook, installed by `npm install`, runs it by itself.
- Before every commit the `.githooks/pre-commit` hook checks that the translations match (`tests/unit/i18n.test.mjs`).
- Before every pull request: all the tests. `npm run pr` runs them and, if they pass, opens the pull request to `develop`.
- A new rule or function comes with its unit test, in `tests/unit/`.
- Test browsers always start muted (`--mute-audio`), even in throwaway scripts.

## Agents

- The agents live in `.opencode/agents/`; `.claude/agents` is a link to that folder, so each agent exists once and both OpenCode and Claude Code load it. `CLAUDE.md` is a link to this file for the same reason.
- Every agent declares `mode: subagent`: the coding agent launches it, nobody picks it by hand. A new agent needs its `description` to say when to use it.
- Before committing code changes in `src/` or `tools/`, launch the `clean-code-reviewer` subagent on the staged diff. Fix, or consciously refuse, every blocking and important finding it reports.

## Changelog

- Every new version has its section in [`CHANGELOG.md`](CHANGELOG.md), with what went into it. No release without it.
- Every pull request that changes something for the player adds its lines under *Unreleased*. At release time that section takes the version number and the date, and `version` in `package.json` takes the same number.

## Language

- All documents are written in English: every `.md` file, changelog included.
- The game speaks English, its main language, and Italian. Every word the player sees or hears is in `src/i18n/en.json` and `src/i18n/it.json`, both updated in the same change: never a sentence in the code or in the HTML. Ids in the code and in saved shields stay Italian.
- What search engines and social networks read (page titles, descriptions, `public/social.png`) is written in English.
- Documents quote game text in English.
- In English the tinctures keep their heraldic names, to tell them apart from plain colours: *Or*, *argent*, *gules*, *azure*, *sable*, *vert*. In a unit name the tincture follows the figure (*Lion Or*).
