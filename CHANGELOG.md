# Changelog

## Unreleased

### Regular study — Flashcards
- Kotoba and Bunpō now mix unseen cards in small groups and break review ties randomly. Restarting continues the daily level rotation. Earlier reviews still come first.

### Hibiki World — Rainy day in Class B
- After Chapter 01, talk to Mochi-sensei to take a seat. Read a forecast, help Mame pack and explain a personal habit in Japanese. The classroom board and teacher change with the lesson.
- Use the reading and English/Indonesian aids, retry, replay or leave at any time. The lesson is optional in 3D and text view and leaves study and mission records unchanged.

## Released · PR #7

### Hibiki World — Conversation & Listening
- Add thirteen original, optional authored dialogue nodes: Tama's time/direction topics, Mame's vocabulary and personal-habit topics, and Mochi-sensei's separate listening-first school announcement plus arranged-plan production. Milestone and physical-proximity gates, contextual transient NPC emotions, EN/ID/reading support, finite reviewed typed replies, and supportive retry; no mission shortcut, duplicate credit or saved progress mutation from optional practice.
- Add explicit device-native Japanese Listen/Replay, normal/slower pace, and Stop for authored lines. Prefer listed local Japanese voices; disclose browser/OS network-based voices, no recording, microphone, typed text or paid API. Listening choices unlock only after current device start/completion events or freely revealing the transcript; no API/voice/error can block the lesson.
- Reset dialogue scroll and focus to the heading on each new turn/reopen; keep the retry answer in view without discarding the same-line typed draft or expanded aids.
- Stop/cancel speech on turn/close/mode/visibility/history/reset; ignore stale callbacks, bound onset/playback waiting, and refuse replacement if native cancellation fails. Clear discarded typed inputs. Preserve polished movement, camera, interaction, strict order, accessibility and all regular study data.

### Hibiki World — Movement and interaction feel
- Ease walk/run speed and facing with bounded time integration; normalize diagonals, use distance-driven little foot/arm steps and settle to idle. Release, blur, modal, restart and page lifecycle stop translation immediately; independent key/touch sources and captured pointers are safely cleared.
- Smooth camera follow/orbit/zoom with continuously refined occlusion distance, bounded render scaling and stable held steering through automatic camera side recovery. Zoom controls and focused-scene wheel; NPC-facing conversation framing, subtle glances, and desktop side dialogue keep characters readable.
- Add an in-range ring and direct Talk/Inspect cue using the same checked proximity and mission-order interaction path; maintain E, touch, existing HUD and text fallback. Original station clock, path badges, bench slats and classroom chalk tray use existing geometry footprints, with no new obstacles.
- Add deterministic movement/camera tests, real-browser zoom/collision/source-release/touch regressions and manual matched render diagnostics. Regular study, dependency/configuration and progression data remain unchanged.

### Hibiki World — Interaction fixes
- Reinforce the required mission sequence with visible next-step guidance and natural authored gate conversations for early Mame and both school doors. Add gentle sad/grumpy contextual moods with recovery, matching 3D poses, dialog avatars and text labels; no new persisted progress or punitive Japanese-answer feedback. Reset the camera orientation and held movement on World restart, even in the same zone. Close conversations synchronously, preventing stale native events from stealing newly focused editors or unpausing reopened dialogs; discard stale open conversations on browser back-forward cache restoration.
- Refresh the town and classroom with neutral daylight, cleaner ivory/off-white paths and buildings, soft mint/sky/lavender accents and improved HUD tones, keeping the original cute mascots and readable signs.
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
