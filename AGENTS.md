# Crown of the Wilds — Engineering instructions

## Scope and quality
- Keep the existing JavaScript/Canvas game and its architecture. Implement only the requested change; no unrelated refactors, features, dependencies, or regenerated assets.
- Preserve PC, iPhone/Android Web, accessibility, reduced-motion settings, DLC separation, and existing save/campaign progress. Work on an isolated branch for engine prototypes or map geometry changes; explicitly version and test old save compatibility.
- Respect the existing faction identities, controls, economy, and visual design. Create original art where requested; do not copy assets from another game. Never use unreleased DLC content as if published.

## Efficient workflow
- Start by reading the relevant files and current diff, not the entire repository. Search symbols with `rg` and inspect narrow ranges. Avoid reading large binaries, repeated full logs, generated build outputs, or duplicating previous analyses.
- Pick the smallest viable change, reproduce bugs first, and add focused regression tests. Reuse shared helpers, cached textures, and existing sprites wherever they meet requirements.
- For small tasks, use one focused session; parallelize only genuinely independent work. Investigate failures using their first useful diagnostic instead of repeatedly rebuilding. Keep status updates and final summaries concise, with actual evidence.
- Do not claim a fix, performance improvement, or successful release without measurement or test evidence. If a necessary asset or tool is unavailable, state the blocker and preserve working functionality.

## Verification and releases
- Run applicable targeted tests first; run `npm test` before merging runtime changes. For map/navigation changes, also run `node tests/frontiers.cjs` and `node tests/roads.cjs`.
- Check syntax of changed JavaScript. For Web distribution, run `node build/mobile.cjs` to update the service worker and version; never hand-edit generated files. For releases, verify installed Windows smoke tests (`tests/electron.cjs`), release assets and Pages deployment.
- Keep commits small, descriptive and reviewable. Do not publish untested work or a prototype to live main. Preserve unrelated work and do not overwrite existing user changes.
- Use performance-aware rendering: bounded caches, quality presets, clear sprite edges, frame-rate-independent motion, no expensive full-frame effects by default. Include real visual verification for visual changes.
