# sid's site

Personal website (Astro, static, GitHub Pages). How to work on it is in README.md; this file is for Claude.

## Continuity: every session

The user works on this across many sessions and machines and won't resume old conversations.
This file and STATUS.md are the only shared memory, so:

1. **At the start**, read STATUS.md (included below) and `git status`. If the user's first message is vague
   ("hey", "what's next?", "let's continue"), summarise where things stand and propose the top item from "Next up".
2. **Before finishing any piece of work**, update STATUS.md: move finished items out of "Next up", add a dated line
   to "Log" (with the commit hash if committed), record new decisions and open questions. Do it without being asked.
   Keep it short: it's a handoff note, not a diary.
3. When the user makes a decision, add it to "Decisions" so it isn't re-asked later.
4. Leave STATUS.md changes uncommitted alongside the work they describe; the user commits them together.

## Git: the user commits, never Claude

Never run `git commit`, `git push`, `git add`, or anything else that changes history or the remote, even if asked
in passing. The user commits and pushes. Reading (`git status`, `git log`, `git diff`) is fine. When work is ready,
say so and suggest a commit message.

@STATUS.md

## Working here

- Node comes from nvm, which non-interactive shells don't load. Run commands as `. ~/.nvm/nvm.sh >/dev/null; npm ...`.
  Don't add `nvm use`: `.nvmrc` says 24, which may not be installed; the default Node (24 or newer) is fine.
- Before saying something works: `npm run doctor`, `npm test`, `npm run check`, and `npm run build` for page changes.
- CI runs Node 24 (`.nvmrc`); this laptop runs 26. Anything that passed locally can still fail in CI, so also run
  the checks on 24: `npx -y node@24 --test "tests/**/*.test.ts"`, `npx -y node@24 scripts/check-images.ts`,
  `npx -y node@24 node_modules/astro/bin/astro.mjs check` (and `build`). After the user pushes, check the
  deploy with `gh run list --limit 3`; on failure, `gh run view <id> --log-failed`.
- The repo is public. Never commit secrets, personal data, or photos with metadata.
- No client-side JavaScript unless there's a clear reason. Plain HTML and CSS.
- Keep README.md current when commands or workflows change.
