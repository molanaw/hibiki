# Hibiki World — first playable implementation

Scope: approved [Hibiki World v0.3 requirements](hibiki-world-prd.md), Gate A foundation and Gate B first-day story. This is an optional, local-guest playable mode, not an overhaul of Hibiki. The main dashboard adds only one link; no current study runtime, content, Firebase permissions, DNS, or synchronization protocol is modified.

## Architecture and data

- `world.html` and `src/world/app.ts` form a second Vite HTML entry. The normal entry does not import that graph. The World app uses a dynamic import of `scene.ts`; the text-only preferred path does not import Three.js.
- `quest.ts` contains pure data/logic: phase machine, authored dialogue and supported answer variants, mood derivation, geometry-aligned collision, target proximity and versioned save sanitization. `app.ts` controls the accessible HTML view, storage and modal input. `scene.ts` is the independent renderer/input, with static landscape material batching, procedural models, bounded substeps, sightline-tested responsive camera, frame interval sampling, adaptive raster resolution and explicit renderer disposal.
- `hibiki-world:guest:v1` stores only phase, zone, position and a fixed review-key set; no raw dialogue, transcripts, account identity, or school/practice history. `hibiki-world:mode:v1` stores the explicit view preference. World is always local guest-only in this release, even if another regular-study page is signed in. Storage exceptions fall back to current-session play. World restart resets only its state, never another browser key.
- Follow camera tests Haru's feet, chest and head against the exact tall station and school structure bounds. It prefers smoothly zooming closer on the open side of tall structures (not looking over a roof that fills the view), raises only as a last resort, and snaps if interpolation would obstruct the mascot. The opening spawn and Tama are in the open station plaza. Both views share one quest machine. Text view uses explicit walk destinations plus the same range and interaction logic, not bypassed answers. Current state controls unlocking, wrong-door retry, and the visible emotional cues. No reward or study mastery counters are written. Completed dialogue can be revisited, but completion cannot be duplicated.
- Default 3D controls: WASD/arrows, Shift sprint, Q/R or drag orbit, E interact, touch hold/release controls, optional hop; camera and movement stop while an authored dialogue is open. Reduced motion keeps static mood appearances and labels. A lost/unavailable WebGL context switches to text view. Exiting the separate page leaves the normal entry independent; 3D → text also destroys the scene/renderer.

## Original art and content

All geometry, textures (including actual Japanese signage), faces, accessories, materials and animation are original procedural creations inside `scene.ts`, based on the owner-approved chubby, cloud/mochi-inspired concept. No third-party character, commercial asset, sound or music. Three.js 0.188.0 is the MIT-licensed runtime dependency; its license is copied unchanged to `public/three-LICENSE.txt`. Matching TypeScript declarations are build-time only.

The first scene includes station attendant Tama (thoughtful / pleased after orientation), student Mame (curious / worried → relieved after reading → happy at the correct door), teacher Mochi-sensei (patient / proud after the class), and player Haru with optional emote. The classroom is a real rendered destination with two plausible outdoor doors, explicit signs, and a cutaway interior. More districts, sad/angry/surprised expression packs, routines, deeper relationships, AI conversations and voice are deferred, as permitted by the initial slice.

Authored first-day Japanese is centralized in `quest.ts` with kana readings, EN/ID explanations, supportive feedback and accepted variants. The learning target maps to the existing **Hibiki N3** taxonomy entry `～ことになっている` (see `public/practice.js`); N4 refreshers include direction/time/place particles, right/left vocabulary and `～てください`. These are curriculum references, not certification that all story text is on the official JLPT exam. The classroom target is an arranged plan, not a wish:
- Clue: 今日は、入口から見て右の教室で授業を受けることになっているんだって。
- Comprehension: 明日は九時に図書室に集まることになっています。
- Productive practice: 明日は九時に図書室に集まることになっています。 The reviewed set accepts 9/九/くじ and appropriate に/で versions for the location, with optional 明日は, harmless spacing/punctuation/width variations. It refuses wrong time/place/intent in that narrow authored target. An unrecognized typed response is never labeled grammatically wrong; it is not evaluated by the finite set and can be compared with a supported answer.

A separate reviewer must approve language naturalness, translation and accepted-variant rubric before release; this document does not claim native certification or model evaluation of free text.

## Reproduce verification

```sh
npm ci
npm run test:world   # Node 24, Python Playwright, Chromium installed
npm run test:ci      # Java 25 required for Firebase emulator; original rules + two-session sync + World
```

World tests use a disposable HTTP server with the actual dist artifacts, not production Firebase or user data. The preexisting test fixture retains its standalone simulated Firebase identity and rules/sync checks; the multipage config and World HTML are copied in the disposable fixture so the build remains valid. The World browser suite uses separate temporary browser contexts to check core launch, 3D navigation and interactions, authored mistakes/retry, World state and mock deadline isolation, WebGL failure, reduced motion and touch. No CI thresholds falsely promise a particular FPS on an unrepresentative software renderer.

## Baseline and release checklist

Approved base: `84ca26ec79d7b0fdcfdfa909005ed6cf8be400c0` (PRD-only main merge). Baseline and feature measured in the same cloud checkout with Node 24/Vite 8.

| Artifact | Baseline | Feature build (approx, before final documentation) |
|---|---:|---:|
| Normal entry JS | 926,841 B / 283.51 kB gzip | 926.31 kB / 283.20 kB gzip |
| Shared Vite preload polyfill | in the single core chunk | 0.84 kB / 0.48 kB gzip |
| Existing practice.js | 1,514,422 B | byte-for-byte unchanged |
| World entry JS | none | 32.97 kB / 12.34 kB gzip |
| Lazy Three scene JS | none | 579.70 kB / 146.32 kB gzip |
| World-only CSS | none | 9.81 kB / 3.09 kB gzip |

Thus the normal entry plus shared preload is roughly unchanged; its network graph must be verified by the browser test, not assumed from filenames. The existing large-core-chunk warning remains; the new renderer chunk warning applies only to opt-in 3D. Raster resolution is bounded and reduced on slow devices; benchmark the 30 FPS goal on an agreed representative physical device before making a broad performance claim. Local software-renderer timing is diagnostic only. On the first feature candidate, three cold-context core-ready samples were baseline [2440,1217,842] ms (median 1217) versus feature [1867,2917,1265] ms (median 1867), a wide, overlapping noisy sample that cannot establish timing equivalence. World startup to canvas was 9.723 s in software Chromium; 25 observed idle RAF intervals p50 33.3 ms, p95 1633.2 ms. Renderer was ANGLE SwiftShader. Neither startup nor frame timing on this constrained host is a physical-device performance pass.

| PRD gate | Verification path |
|---|---|
| H-01 / H-08 | Real core dashboard, study paths, guest storage snapshot and mock deadline, World return/restart; existing signed-in simulator in CI. |
| H-02 / H-03 / H-04 | Actual 3D keyboard traversal and door choices; pure bounds/obstacle/interact tests, touch hold/release, wrong dialogue and alternate reply checks. |
| H-05 / H-06 | Real classroom comprehension and productive response, recap, reopening/refresh and no duplicate completion; deterministic unit test. |
| H-07 | Browser forces WebGL context construction failure then completes the same text quest; mobile reduced motion and explicit text view. |
| H-10 / H-11 | Original assets, all three mood changes plus Mame emotional arc, explicit text captions, distinctive static and animated faces/poses. Independent visual/content QA still required. |
| H-09 | Exact feature SHA CI, independent review, existing deployment verification plus separate World HTML and hashed chunk parity on both public hosts after approved merge. |

Local development evidence (not a substitute for exact PR CI):
- TypeScript and Vite production build passed; separately copied multipage emulator fixture also produced `index.html` and `world.html`. Five deterministic Node tests passed, including a new all-zone sampled sightline test over valid half-unit-grid positions and eight orbit angles (full mascot sight, not only its center). The normal dashboard diff is one added link; `practice.js` SHA-256 is identical to base: `3ab7621620f7c7a976e7012989f6c462872e55159037fa897ae077bc82b32f64`.
- Real desktop Chromium: normal study dashboard and N4/N3 switch, flashcard and daily interaction, all six mock choices, Mock B answers/deadline, no World asset requests before opening; keyboard 3D travel to Tama, Mame, both actual classroom doors; wrong-door retry; 3D classroom/reload, Mame mood in text view and classroom re-entry; 3D teacher, typed unknown/accepted replies, completion, return/restart; normal storage and mock deadline stayed unchanged.
- Forced WebGL-unavailable mobile view completed the same first-day mission. Genuine 390px mobile touch hold/release, reduced motion, no horizontal overflow, and return to text mode with canvas removed passed after asynchronous GL resource-cleanup fix. All local desktop, fallback and touch sections subsequently passed together on the first candidate. A real canvas capture then found a visual blocker: station roof obscured the initial follow view. The camera/spawn correction adds a geometry-based open-side zoom solver and sampled sightline regression. The corrected actual 508×330 WebGL canvas was captured and inspected: Haru, round backpack, Tama and Mame are visible, the schoolward road is clear, and no roof covers the foreground. Complete browser recheck and independent review remain required on this new candidate before release. No merge before exact-head independent QA and CI.
- Supporting normal text colors were darkened; measured worst checked changed color/background combination exceeded 4.6:1 (normal text). This is a contrast spot-check, not full accessibility certification.

Known verification limits: local cloud Java 21 cannot run current Firebase v16 emulator, which requires Java 25; CI already installs Java 25 and must verify the actual rules and two-session test. Official Playwright browser download was blocked in this cloud, so local browser debugging uses a temporary packaged Chromium executable via `CHROMIUM=/tmp/chromium`; no test browser package is a Hibiki dependency. Exact final PR CI and independent review remain mandatory before merge. No deploy has been attempted.

Rollback: revert the feature PR through the normal pipeline. Regular study state and domain are unchanged. World guest keys may remain in the local browser but are ignored by old study code; no migration or destructive cleanup is required.

## Interaction hotfix (production eac5cc2)

Actual Chromium reproduced both reported failure modes on the unchanged production build: walking straight to Mame during orientation showed enabled Talk, but `E` only wrote “Meet Tama…” below the controls; after completing Tama and walking to Mame, opening a journal summary left `E` silently ignored. The dedicated interaction regression failed both gate and focus assertions before the fix. The authored `mame-orientation` dialogue explains the prerequisite without changing phase, review, clue, save schema or interaction radius. Feedback is now near the interaction prompt and phase transitions replace stale prerequisites. Keyboard E is separate from movement focus rules, including text mode; native text entry, IME composition, browser modifier chords and arrow navigation remain protected. Repeated E cannot reopen or traverse a door and a paused/blurred held movement key does not restart until a fresh press.

Reproduce against the built entry with `CHROMIUM=/path/to/chromium HIBIKI_WORLD_TEST_SECTION=interaction python3 -u tests/world.py` (default `all` includes this plus the full desktop, fallback and touch walkthroughs). Actual macOS Safari and hardware performance are separate device verification, not claimed by Chromium.

Local hotfix evidence: TypeScript/Vite build and six deterministic tests passed. All browser sections passed (interaction, full desktop adventure and study storage/mock timer isolation, WebGL-unavailable fallback, touch); expanded interaction regression also separately passed native Talk Enter/Space, nonmodal editable DOM, held movement and held E, focused HUD/journal, uppercase E, IME and modifier chords. Core `main-vB5wMask.js` and `practice.js` are unchanged. No proximity radius, collisions, save schema, Firebase configuration, study data or dependency changes. Exact-head CI and independent review remain release gates.

## Post-merge route verification repair (test-only)

Main `cc5dfa27` push #52249753791 verify job #161578034957 passed Firestore rules, two-session sync, six deterministic tests, build and the new interaction regression, but the full desktop route stopped after Tama. The log showed `x=10.08292840597114, z=-1.6094665940288722` while holding D, phase `help-mame`, no current target. Mame is at `(2.8, 0.4)` with radius `1.95`: the vertical separation `2.0094665940288722` exceeds the radius regardless of horizontal travel. The test's previous sprint helper observed persisted coordinates, written at 850–900ms cadence, allowing roughly 3.8–4.05 units of overrun at speed 4.5/s. Actual per-frame movement and proximity are distinct from persistence; no runtime defect is needed to explain this failure. Deployment was correctly skipped.

The test now aligns to narrow, safe waypoints (`z=1.1 ± 0.35` for Mame, `z=-5.45 ± 0.35` for classroom doors) using bounded ordinary W/S key pulses, releasing before waiting for the save and correcting either direction. It asserts the current HUD and enabled Talk after actual approach and key release. The first interaction test deliberately walks beyond Mame’s reachable north row (`z=-2.1 ± 0.35`), proves horizontal-only movement cannot enter her range, and walks back through the same controller before interacting. No app hook, injected save, teleportation, radius change, retry-until-green, or timeout extension. The classroom, alternate doors, all quest transitions and core isolation remain fully tested.

Local evidence: six deterministic tests and the production build passed. All four browser sections passed twice, second run restricted to four of nine available CPU cores (`CHROMIUM=/tmp/chromium taskset -c 0-3 python3 -u tests/world.py`) to vary scheduling. First run z waypoints: deliberate overshoot -1.991, recovery 0.968, post-Tama 1.198, desktop 1.226, doors -5.354. Second: -1.991, 1.056, 1.294, 1.191, -5.399. In both runs all actual conversations, doors, classroom/reload, fallback, touch, regular study storage and Mock B deadline checks passed. Main, World and scene bundle bytes match the previous hotfix build; no production source/config/dependency changes. Exact-head CI and independent QA still required.
