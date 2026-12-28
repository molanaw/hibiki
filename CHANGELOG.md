# Changelog

## Unreleased

### Hibiki World — Interaction fixes
- Stabilize the real-keyboard browser acceptance route with bounded, bidirectional walking and settled save-coordinate checks after a deployment verification failure from overshooting Mame’s row. No gameplay or persistence changes.
- Fix E shortcuts when HUD buttons, journal notes, or reduced-motion controls retain focus; preserve text entry, IME, browser shortcuts and held-key safety. E also works in text view.
- Mame now opens a friendly conversation explaining the Tama prerequisite instead of silently ignoring early interactions. Status feedback appears beside the interaction prompt; the quest order and proximity rules are unchanged.

### Hibiki World — First day at school
- Add an opt-in, separate `/world.html` adventure reached from the existing dashboard; regular study remains unchanged.
- Original 3D procedural mascots Haru, Tama, Mame and Mochi-sensei, a station/schoolyard/classroom, third-person keyboard and touch movement, solid scenery collision and obstruction-aware follow camera, and a text-view alternative.
- Authored Japanese information-gap mission, visibly changing NPC moods, supportive branching retries, an N3 arrangement-expression lesson, optional reading/EN/ID explanations and a separate review journal.
- World-only guest progress, repeatable completion and explicit World restart. No updates to core SRS/mock history, Firebase/Auth/rules, DNS, or existing study data.
- Pin Three.js for the lazy renderer and preserve its MIT license. Add world state and real-browser regression tests, including core entry/lazy assets, isolated storage and mock timer, reload/replay, fallback and touch.

### Planning / Documentation
- Drafted the Hibiki World 3D Japanese learning mode product requirements, including acceptance criteria, accessibility, data isolation, independent QA and release verification gates.
- Refined the design into a balanced cozy life-sim with original chubby cloud/mochi-inspired 3D mascots, expressive animation, NPC relationships, environmental missions and classroom progression.
- Confirmed authored Japanese conversations for the first playable release and added dynamic NPC moods, distinct personalities, original emotional expressions, and emotional-state acceptance criteria.
- Product owner approved the v0.3 first-playable direction on 2026-12-28. This is a documentation-only change. No existing flashcards, daily practice, N3/N4 review, mock tests, timers, progress syncing, study content, production runtime or Firebase configuration changed.
