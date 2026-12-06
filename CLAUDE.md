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
4. Commit STATUS.md together with the work it describes, when the user asks for a commit.

@STATUS.md

## Working here

- Node comes from nvm, which non-interactive shells don't load. Run commands as
  `. ~/.nvm/nvm.sh >/dev/null && nvm use >/dev/null && npm ...`.
- Before saying something works: `npm run doctor`, `npm test`, `npm run check`, and `npm run build` for page changes.
- The repo is public. Never commit secrets, personal data, or photos with metadata.
- No client-side JavaScript unless there's a clear reason. Plain HTML and CSS.
- Keep README.md current when commands or workflows change.
