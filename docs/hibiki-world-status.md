# Hibiki World — Project status and decisions

**Released baseline:** movement/camera feel foundation (PR #6, main `f815e2a57075cc2e635e23c566a4873be1a1dae0`), verified deployed on both public hosts. Regular Hibiki study remains independent; latest core `practice.js` SHA-256 `07c610733c0397c1c19017e5f8140f93d96162b54f2456aeacb8342313361abd` at this baseline.

**Current candidate (unreleased until gates pass):** Chapter 01 Conversation & Listening, branch `budi/world-conversation-listening`. Optional authored Tama, Mame and teacher conversations; device Japanese Listen/Replay/Stop/slower pace; listening-first transcript reveal. This file records intent, not deployment confirmation.

## Durable decisions
- Hibiki remains an N3/N4 study system first. World is an opt-in original cute, chubby, emotionally expressive 3D life-sim with clean ivory/mint/sky/lavender art, reliable movement/camera, and keyboard/touch/text accessibility. Add, never remove core flashcards, practice, mocks/timers, progress, reading or sync.
- Mission order is fixed: Tama → help Mame → classroom clue → right classroom → teacher. Exploration and milestone-gated optional authored chats may be replayed; cannot bypass an ordered requirement or award core mastery/credit. Wrong answers receive supportive feedback, not punishment.
- World guest state is separately namespaced; no core SRS/account/Firestore writes or optional dialogue save fields. Contextual moods are per NPC and transient; optional practice has no persistent score. No new dependencies, paid services, external course scraping/assets, DNS or auth/rules changes without owner decision.
- Original authored JP, reviewed kana, EN/ID explanations and finite accepted typed variants first. Native browser/device Japanese speech is explicit, cancelable, and optional; local voice preferred, OS/browser network voice possible, authored lines only. No mic/recording/typed speech, autoplay, or assumption of audible playback. Text reveal always available.
- Delivery is one scoped PR at a time: PRD/decision → implementation/tests/changelog → independent exact-head QA + CI → merge through approved workflow → main CI/deploy → verify default/custom hosts and unchanged core. Do not conflate a candidate or green PR with live release. Preserve concurrent user changes.

## Next steps
1. Complete independent review and exact-head CI for this candidate; verify main deployment and both hosts before marking released.
2. Obtain real user feedback about conversation pacing, pronunciation availability on their device, and 3D/mobile interaction feel; fix concrete issues through the same workflow.
3. Expand original authored scenario packs incrementally (station/classmates/classroom first), while retaining strict mission order and reviewed language objectives.
4. Defer collision-safe click-to-move/pathfinding, persistent cross-device World progress and optional generative/voice expansion until explicit product decisions and technical gates are defined.
5. Keep this concise status current in future PRs; repository is technical source of truth, not any individual chat.

Canonical references: [Product requirements & acceptance gates](hibiki-world-prd.md) · [Implementation and measured evidence](hibiki-world-implementation.md) · [Changelog](../CHANGELOG.md) · [World source](../src/world) · [State/speech tests](../tests/world.test.mjs) · [Browser acceptance](../tests/world.py).
