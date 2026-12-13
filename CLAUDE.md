# Working on this site (elharmawy.com)

Static site published by Netlify from the repo root. Every code change follows these rules.

## Git
- Every change or experiment goes on its own branch. Never commit straight to `main`.
- Test on localhost before pushing: `node tests/site.test.cjs` (serves the folder locally and checks it with Playwright).
- Merge and publish only after the owner says to publish.
- Never put API keys, passwords or tokens in this repo. It is public.

## The five coding tools
1. **Graphify** (map the project first): `pip install graphifyy`, then `graphify update .` in the repo root.
   Read `graphify-out/GRAPH_REPORT.md` before a big change; use `graphify explain "name"` and `graphify path "A" "B"`.
   `graphify-out/` is in `.gitignore` and never committed or published.
2. **Agent Skills** (addyosmani/agent-skills, MIT): `git clone --depth 1 https://github.com/addyosmani/agent-skills.git ~/ext/agent-skills`.
   Start with `skills/using-agent-skills/SKILL.md`, then only the phase you need:
   new feature: `spec-driven-development`, `planning-and-task-breakdown`, `incremental-implementation`, `test-driven-development`;
   before merge: `code-review-and-quality`, `security-and-hardening`;
   UI: `frontend-ui-engineering`, `accessibility-engineering`; bugs: `debugging-and-error-recovery`.
3. **Context7** (Upstash): current library docs. Use the Context7 connector when it is connected; otherwise read the library's official docs.
4. **21st MCP** (21st.dev): on hold. Needs the owner's own account and key.
5. **Strix** (usestrix/strix): on hold. Needs the owner's own model key. Until then, do the manual check from `security-and-hardening`, and run Strix only on this site's local copy, never on someone else's site.

## Order for any change
Graphify, then spec and plan, then check docs, then build on a branch, then tests and review, then a security check, then publish only on the owner's word.
