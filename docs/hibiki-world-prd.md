# Hibiki World — Product Requirements (approved v0.3)

**Status:** Product-owner-approved concept baseline (2026-12-28). Begin incremental first playable implementation under the PR/independent QA/CI gates below. The owner selected balanced cozy life-sim, cute original mascot art, authored Japanese conversations, dynamic emotional personalities, and strict preservation of all existing study features. Later roadmap gates remain future work.
**Product:** Hibiki (existing Japanese N3 practice and N4 review).
**Design principle:** A real game in which understanding Japanese changes what the player can do, rather than a quiz with a 3D background.

## 1. Vision and experience

Hibiki World is a single-player, third-person cozy Japanese life-sim RPG set in an explorable neighborhood. The player arrives as a student, learns to find their way, meets recurring characters, and attends short classes. Language is the tool for accomplishing things. Existing Hibiki study remains available in its current form; World is an optional practice mode, not a replacement. The existing dashboard, flashcards, daily practice, tests and N3/N4 learning paths remain fully available; no existing feature may be removed to make room for World.

A session has a beginning, purpose, and payoff:
1. Receive a small real-life mission at the station.
2. Explore, read signs, and approach an NPC. Movement and camera feel like a small adventure game.
3. Listen/read, understand, and choose or construct an appropriate Japanese response. The response determines the NPC's next action.
4. Use information from the conversation to make an actual in-world decision.
5. Enter the classroom, complete a short activity that reuses the target language in a new context, and receive specific feedback.
6. Review a missed expression later; progress opens new missions, not just points.

A student who asks the right question should be able to use the answer, not be forced through a menu of unrelated quizzes. A wrong answer causes a recoverable misunderstanding, never a loss of study progress. The game should be rewarding even without streaks or currency.

## 1.1 Creative direction — a living pocket-sized Japan

**Fantasy:** You are a little exchange student arriving in a fictional, welcoming Japanese town. The school is a familiar home base, not the whole game. A compact, dense world with distinct places and characters is more valuable than an enormous empty map. Exploring should make the learner feel curious and relaxed, even on days when they do not want a formal study session.

**Design pillars:** (1) cozy exploration with real spatial interactions; (2) meaningful Japanese conversations that affect the world; (3) classrooms and personal progress, tied together through story. The owner selected the balanced combination; neither lessons nor NPC chat may displace the others.

### The inhabitants

Every resident is an original, expressive, nonhuman chubby mascot. Art direction is soft 3D cloud/mochi-inspired creatures: rounded plush silhouettes, two expressive eyes, tiny limbs/feet, squishy proportions, gentle color palettes and small identifiable accessories. No generic human stock avatars, licensed mascot replicas or copied designs.

Proposed character concepts (names and visual details are creative working proposals):
- **Haru, the player:** a puffy ivory cloud-shaped creature with a little backpack and stubby feet; cozy bounce with each step.
- **Mame, a fellow student:** a mint bean-shaped round little creature with an oversized school bag; curious tilt and happy hop.
- **Mochi-sensei:** a round lavender marshmallow-like teacher with tiny round glasses and a miniature chalkboard pointer; gentle nod, encouraging clap.
- **Poko, the future shopkeeper:** a peach-colored pear-shaped puff with an apron; warm wave and small surprised bounce.
- **Tama, station attendant:** a sky-blue round puff with a tiny conductor cap and ticket pouch; an original visual concept to build for the first station quest.

Recognizable silhouettes and accessories help identify roles without relying only on color. The player and NPCs have an original shared visual language, but distinct personalities. Key mood animations: idle breathing, walk/waddle, sprint/comedic bounce, greeting, thinking, pleased, confused, and celebration. Camera framing should make the anatomy read as chubby and cute from behind and in dialogue close-up. Use expressive animation rather than photorealism or complex facial rigs; start with lightweight original geometries/materials and replace with original licensed/created meshes only when useful. Keep asset provenance.

The town resembles a handcrafted miniature diorama: rounded buildings, pastel but high-contrast readable signs, soft lighting, clean sidewalks, schoolyard, tiny garden, comfortable ambient animation. Japanese signage is actual reviewed text, not a decorative glyph texture. Key interactions have explicit text/visual cues and reduced-motion alternatives. Mood is cheerful and cozy, not childish or distracting.

### Emotional life and character design

**Owner-selected requirement:** every cute chubby mascot has a recognizable personality and a dynamic emotional life. Emotions must change across conversations, activities, and story moments, not merely serve as a static character color or label. The direction is inspired by the general idea of expressive personified emotions; all characters, shapes, names, palettes, scripts and animation designs remain original.

**Personality is not the same as mood.** Each NPC has stable traits (e.g. curious/energetic, patient/organized, warm/practical, shy/observant) that influence their conversational style and how strongly they react. The current emotional state is a separate story-driven value. Any NPC can experience different emotions without losing their personality. Use a small authored state model first, with understandable event triggers, transitions, intensity levels, and a recovery path; avoid opaque or random punishments.

| Emotional state | Cute readable expression and movement | Dialogue/behavior example |
| --- | --- | --- |
| Calm / neutral | Breathing, little head tilt or slow blink | Greets the player in its own familiar style |
| Happy / excited | Bright eyes, raised cheek, tiny hop or happy spin | Celebrates a useful discovery, a completed mission or a reunion |
| Sad / disappointed | Soft drooping eyelids, little body slump, gentle sigh | Explains a lost item or a plan that did not work; lets the player help if appropriate |
| Angry / frustrated | Comically puffed cheeks, furrowed brows, tiny stomp | Reacts to a believable story obstacle, not to the learner's language mistakes |
| Worried / shy | Small nervous wiggle, tucked arms, blush, glance aside | Hesitates, asks a polite question or seeks reassurance |
| Surprised / confused | Big round eyes, brief backward bob, tilted head | Responds when the player shares unexpected information or asks for clarification |
| Relieved / proud | Relaxed smile, little exhale, upright bounce | Acknowledges how a story problem was solved |

No threatening caricatures, humiliation, aggressive punishments, or pressure to keep playing. Nonverbal emotional cues are supported by clear optional text captions (e.g. "looks worried") so understanding does not depend on color, audio, or subtle movement. The reduced-motion path preserves meaningful expressions and dialogue rather than requiring animated cues. A player's mistake is met with a supportive correction; emotions arise from story events and personality, not a punishment for choosing the wrong answer or missing a real-world session. No claims of real sentience or emotional dependence.

**Proposed personality profiles:**
- Haru: the player remains self-directed; selectable celebration animation/emote, no forced player mood.
- Mame: upbeat, curious, easily surprised; expresses excitement about new discoveries, worried when lost, relief when helped.
- Mochi-sensei: patient, organized, gently flustered by a misplaced teaching item; proud of student progress.
- Poko: practical, warm and sometimes comically grumpy about an interrupted delivery; cheers up with clear resolution.
- Tama: conscientious and helpful, concerned when a newcomer looks lost, pleased after giving useful directions.

**Behavior contract:** authored dialogue nodes can declare prerequisites, emotion cues, relevant personality-specific wording and observable next state. Quest actions can trigger emotional transitions. Emotional expression changes neither objective language correctness nor a player's core study progress. State is reproducible and resumes with the quest where needed; dialogue replay cannot stack rewards or trap the player in a bad mood. In the initial release, implement a compact set of reusable expressions: every included NPC has stable personality and at least one contextual mood transition beyond neutral with an observable consequence in wording or animation. Mame additionally has a short meaningful emotional arc (worried/confused → relieved → happy after a useful conversation). Tama becomes pleased when orientation succeeds; Mochi-sensei becomes proud when the classroom objective is complete. These are examples of authored transitions, not scripted mandatory personality extremes. Additional moods and deeper relationship arcs expand after the first slice works; do not require a full autonomous simulation or separate generative model for release.

### Core game loop and world systems

| System | Rule and experience |
| --- | --- |
| Movement | Third-person walking, running and gentle camera control. Player explores rather than teleporting between quiz cards. Objects and NPCs have an interaction radius and visible prompt. |
| Day and routines | A virtual day follows quest state rather than requiring attendance at a real-world time. Classroom slots and NPC routines add life; missed events remain replayable. No punishment for skipped study days. |
| Conversations | NPCs have roles, memories of completed missions and authored branches. The player uses Japanese to learn a clue, ask a favor, understand a request or negotiate a choice. A reply affects what the resident says or does. |
| Environmental puzzles | Read a sign, follow directions, choose a menu item, find a classroom, or work out an announced schedule. The clue matters to an actual spatial/object interaction; no arbitrary quiz wall. |
| Classroom | Enter a real classroom in the world, sit/participate, get an explanation, then solve a contextual mission applying the learning objective. Class replay remains available. |
| Relationships/story | Small recurring character arcs, optional errands and celebrations. Unlock stories and districts through mission completion and demonstrated learning, not repeat-click farming or a mandatory streak. Cosmetic rewards can be proposed later. |
| Learning evidence | Distinguish mission completion/game progress from measured language mastery. Offer optional recall and existing practice links, with no unsupported writes into existing SRS records. |
| Comfort | No combat, gambling, punitive energy timer, required purchases or social pressure. Failure is an opportunity to try again; a session can end and resume. |

### An example session

The player walks to school to meet Mame. The teacher gives a short explanation of a polite request, then asks them to pick up an item at a konbini. The NPC supplies a Japanese direction or an instruction for finding the item. The player must use that information to locate and interact with the right shelf, make an appropriate request, and return to class. A misunderstanding triggers a helpful clue and retry. Mame remembers the completed mission and has a new line the next time they meet. Later the same expression appears in a different conversation or a recall opportunity, testing transfer rather than memorizing a single script.

The first vertical slice remains smaller than this full loop: station → school → classroom, with one complete information-gap task and a visible emotional arc. Provide two plausible classroom doors/destinations so the clue changes a genuine spatial decision, even if only the correct classroom has a complete interior. The convenience store and deeper character arcs are the next natural expansion, not part of the first code PR.

### Conversation roadmap

The owner chose authored conversations first. Begin with reviewable Japanese interactions, choices and limited typed variants so the experience actually teaches correctly. Add more open-ended typed NPC conversation only after testing objective completion and correction accuracy. Long-term optional generative NPC and voice support can make the town feel more alive; the teacher's learning rubric stays grounded in reviewed material and correctness is not entrusted to unconstrained generation. Define accessible text alternatives, budget, privacy consent, latency limits, hallucination evaluation and service failure fallback before integrating any paid or remote AI/speech service. Never block normal Hibiki if that service is unavailable.

## 2. First playable vertical slice — "First day at school"

**Player goal:** Arrive at a small school, find the correct classroom, and complete its first lesson (~5–10 minutes after loading).

- One compact, stylized, low-poly district containing station entrance, readable Japanese signposts, a small street, school entrance and one classroom.
- Third-person avatar, camera follow/orbit, walk/run, collision boundaries, clear interaction prompts, keyboard and touch controls.
- Three authored NPCs with distinct functions: station staff (orienting conversation), student (directions/information gap), teacher (classroom mission and feedback).
- A branching dialogue sequence: Japanese utterance, choices and limited typed input where authored accepted alternatives exist; NPC responds to meaning. Hints, reading aids and optional English/Indonesian explanations are available on demand, not forced.
- The student NPC tells the player a location or instruction in Japanese; the player must use that information to identify the classroom rather than just follow a glowing arrow. Wrong door or response invites a helpful retry; no punitive timer.
- Classroom: one contextual comprehension activity plus a short productive response, with reviewed sample answers and a recap of the learning objective. Clear quest completion and an optional later recall challenge.
- One playthrough can be completed from a clean guest session; resume after refresh. An explicit restart resets only this mission, not existing Hibiki history.
- The first content pack uses a small set of N4 review and N3 target expressions linked to Hibiki's reviewed content taxonomy. Do not claim JLPT level certification for arbitrary conversations. A Japanese-language reviewer checks naturalness, alternatives, translations, and level suitability before release.

**Not in the first playable:** multiplayer, open-ended AI conversations, speech recognition, accounts inside the world separate from Hibiki, inventory grind, large procedural maps, cosmetic store, paid API dependency, or automatic modifications to existing study history.

## 3. Learning mechanics

| Mechanic | What it teaches | Anti-grind rule |
| --- | --- | --- |
| Environmental signs and clues | Reading and contextual vocabulary | Understanding unlocks a destination, not repeated button presses |
| Branching NPC conversations | Listening/reading, pragmatic response, grammar in context | The same repeated answer cannot farm mastery |
| Classroom challenges | Retrieval and transfer: same language, different situation | Explain mistakes; no speed-only scoring |
| Quest journal | Recall of useful expressions and errors | Keep world progress distinct from validated learning mastery |
| New districts/missions | Increasing language complexity | Core Hibiki remains unlocked regardless of quest progress |

Start with authored dialogue and reviewed acceptable variants. Normalize harmless input differences (whitespace, punctuation, agreed character variants), while preserving meaningful grammatical distinctions. Do not label a plausible unrecognized Japanese response wrong: offer a supported alternative or seek clarification. Any later generative NPC should be a constrained practice interface, with lesson objectives, privacy boundaries and a reviewed evaluation rubric; not the authoritative source of correctness.

Integrate spaced repetition deliberately. First release stores mission-specific completion and recap separately, with links to relevant existing practice. Before writing core SRS state, define a stable mapping to current card IDs, deduplication rules, cross-device conflict behavior, and tests demonstrating no accidental changes to schedules. Existing practice remains the source of truth for exam/mock and SRS progress.

## 4. World expansion roadmap (incremental release gates)

| Gate | Player-visible outcome | Evidence required before next gate |
| --- | --- | --- |
| A — foundation | Optional World entry plus a compact playable exploration space | Core launch unchanged; input, collision, camera, lifecycle and accessible non-WebGL path verified |
| B — vertical slice | First day at school from start to completion, meaningful NPC information gap and classroom | Japanese content review, success/misunderstanding/retry, keyboard/touch, refresh/resume, full core regression suite |
| C — learning bridge | Repeatable themed missions (e.g. convenience store, café, station) and relevant recall | Stable content-to-practice mapping, no duplicate credit, guest/account separation and migration tests if sync changes |
| D — expanded world | More locations, characters, repeatable class schedules, meaningful progression | Content authoring pipeline, performance budgets, reliable persistence, no loss of existing functionality |
| E — optional voice and generative dialogue | Natural Japanese conversation beyond authored responses | Product decision, evaluation and safety rubric, consent/microphone UI, provider cost and privacy review, no client-side secrets |

Milestones are not time promises; ship one coherent experience at a time. Each PR must be independently testable. Prefer visual quality and reliable mechanics to a bigger empty map.

## 5. Engineering constraints

Verified starting point: React + TypeScript + Vite, Firebase Hosting/Auth/Firestore, existing `public/practice.js` study runtime, CI TypeScript build, Firestore emulator and browser tests. The public domain and Firebase default host currently serve the same release. Do not create a separate hosting project or alter DNS.

- Provide a distinct route/entry within Hibiki. Lazy-load world assets and 3D runtime only when entered; do not load them on core practice entry. Evaluate Three.js (and a compatible React integration if appropriate) in a small spike before locking a dependency. No framework migration.
- Decouple world renderer/input from pure TypeScript quest state and reviewed dialogue content. Declarative NPC scripts with stable identifiers, branching conditions, accepted answers, hints, target tags and completion predicates make content testable without a GPU.
- Keep world state separate from existing localStorage keys, Firestore paths, card IDs and mock deadlines. Start with isolated guest state; signed-in persistence only after migration and emulator tests. Never store private dialogue/transcripts without a clear product decision.
- Accessible entry, keyboard navigation, reduced-motion option, readable contrast and text alternative of the quest when WebGL is unavailable or the device is too slow. Add mobile touch controls with usable interaction targets.
- Use original or appropriately licensed assets, record provenance/attribution. No borrowed franchise characters/music, no API keys or credentials in public code, no new paid resources without owner approval.
- Set baseline performance with actual measurements. Proposed release targets, subject to device baseline: no meaningful core startup regression; 3D code/assets loaded only on World entry; at least 30 FPS on an agreed representative supported lower-tier device; no continuing canvas loop or listeners after exiting. Record p50/p95 frame times and loading measurements rather than inventing pass results.

## 6. Acceptance criteria for Gate B

**Core functionality is nonnegotiable.** Record the regression checklist for each PR: existing dashboard and daily practice; flashcards/SRS; N3 and N4 content/navigation; all six mock states, answers, timers/deadlines and results; reading and audio workflows; stats/search; backups/import; guest versus signed-in profiles and multi-device sync. Verify the relevant paths with automated tests and the rest through targeted browser regression checks as appropriate. Do not infer coverage from an existing green CI job alone.

| ID | Scenario | Expected observable result |
| --- | --- | --- |
| H-01 | Enter World, explore, return to Hibiki | Existing study functions remain available; no world runtime or canvas left running outside World |
| H-02 | Walk and interact using keyboard and touch | Character stays inside valid geometry; stable camera; readable interaction prompt only within reach |
| H-03 | Ask the correct question, follow information | NPC updates dialogue/quest state; player can locate the correct room using Japanese clue |
| H-04 | Misunderstand, choose a wrong answer or type an unrecognized variant | Helpful feedback and retry; no false negative for reviewed valid variants; no unjustified mastery credit |
| H-05 | Complete class after arriving | Recap shows reviewed target language and next recall option; mission completes exactly once |
| H-06 | Refresh mid-quest and replay after completion | Expected quest state restored; explicit replay works; completion credit not duplicated |
| H-07 | Unsupported WebGL, reduced motion, keyboard navigation | Equivalent accessible text quest and meaningful progress; no blocked access to core study |
| H-08 | Guest vs signed-in study | World does not expose another profile's data, modify core card IDs or reset mock timers; existing tests pass |
| H-09 | Production release | CI matches the exact reviewed commit; custom and default hosts match deployed build; no unrelated infrastructure change |
| H-10 | Character and world art | Original chubby mascot silhouettes are distinguishable by shape/accessory, expressive animation reflects dialogue state, readable Japanese environmental signs, and controls remain usable on desktop/mobile |
| H-11 | NPC emotional arc and personality | Each of the 3 included NPCs has a distinct stable persona and at least one contextual, visible non-neutral mood transition, with matching wording/text/reduced-motion cue. Verify Mame's fuller worried/confused → relieved/happy arc after a useful conversation; refresh and revisit preserve intended quest state; learner error receives supportive retry and never creates a punitive mood or duplicate reward; player emotes stay optional |

## 7. Agentic delivery operating agreement

**Product owner:** provides vision, resolves meaningful product choices, and approves scope/budget policies.
**Product lead (Budi):** owns requirement drafts, backlog, acceptance tests, and coordination.
**Developer:** implements a single agreed slice on a feature branch, updates tests and CHANGELOG, opens PR with linked requirement, diff summary, risks, rollback and reproducible evidence. Never pushes directly to main.
**Independent QA agent:** independently reviews the exact PR head/diff against the PRD, looks for regression/security/accessibility/gameplay failures, executes or verifies tests and records findings with severity. Author fixes issues; QA rechecks every changed head. Do not equate a self-authored review or a CI run with independent QA. A separate GitHub reviewer identity may be added later only if explicitly configured; an independent agent review plus recorded evidence is initially sufficient for the agreed process.
**Release lead:** checks independent QA verdict, required CI checks, mergeability and exact reviewed SHA. No merge when any blocking finding, failed check, stale review, unresolved product choice, or missing test evidence remains. Honor repository protections. Do not bypass required approval settings or use a privileged identity to self-approve.

PR workflow:
1. PRD/acceptance criteria → feature branch → small implementation/test/changelog commits.
2. Open draft PR, run build/existing CI plus new feature tests and a real browser walkthrough.
3. Independent QA reviews exact SHA and returns PASS or findings; fix, rerun and repeat. No invented test evidence.
4. Once scope/QA/required CI are satisfied, merge through PR per owner's standing workflow, not bypassing main protection. Important scope, spending, data, auth, public sharing and infrastructure changes need explicit product-owner review.
5. On main deployment, verify current CI/deploy status and public default + custom host HTTPS and artifact parity using approved read-only checks; if verification skips either host, state that explicitly rather than calling it complete.
6. If release causes a confirmed serious regression, stop further merges, communicate the issue and use a reviewed revert/rollback path preserving data and unrelated domains. Verify recovered state. Never mark a task Done solely because a PR merged.

**Changelog convention:** each agreed PR records changed behavior and any relevant migration/rollback notes. Document-only changes are identified as such. Release/QA claims are written only after verified.

## 8. Approved product direction and implementation boundaries

Confirmed direction: balanced cozy life-sim, cute chubby original 3D mascot characters with distinct and dynamic personalities/emotions, authored Japanese conversations first, and strict preservation of all existing Hibiki study functionality. Approved first implementation: the school/neighborhood vertical slice with one classroom mission and an emotional NPC arc. Default session proposal: a suggested class/quest agenda gives purpose but free exploration is always possible; the virtual day advances with story/mission state, not a real-world obligation. The concept is now locked. Final art details, specific reviewed content, and the reference performance device are implementation decisions within this approved scope. Resolve material changes to product, spending, data or infrastructure with the owner; otherwise proceed through small feature PRs and independent QA. This approval does not waive any QA/release gate.

## 9. Product-owner refinement: ordered interaction, emotional feedback and light ambience

Approved clarification (2026-12-28): the story still follows Tama → help Mame → interpret the classroom clue → correct classroom → teacher lesson. Free walking and exploratory conversations remain possible, but out-of-order interactions are **not** progress, mastery, reward, or permission to enter. Reaching a gated NPC or either classroom door shows the actual next required mission step at the interaction prompt and opens a natural authored explanation with visible non-Japanese feedback in 3D or text mode. Early Mame expresses gentle sadness/unease rather than ignoring Haru; once Tama is met the normal worried → relieved → happy arc resumes. A wrong physical door after the clue may make Mame comically grumpy at the confusing signs, not at the learner; rechecking her note or entering the correct room resolves that reaction. Japanese answer mistakes and unrecognized responses retain supportive practice feedback, never punitive emotions. Tama remains a thoughtful, reassuring station attendant and Mochi-sensei a calm, proud teacher.

Reaction overrides are transient, phase-bound World session flavor, never a new saved field or core study credit. Mode switches retain them; correct progress, refresh, and World restart clear them. The 3D facial silhouette/pose and animation (including a static reduced-motion face), NPC HUD, conversation avatar and text labels must agree. Distinct sad slouch/tears and grumpy puffed pose/pout/brows are required, not only a text label.

Art direction: brighter, clean light ivory/off-white paths and buildings, neutral daylight, cool muted mint/sky/lavender accents, and gentle contrast. Avoid the former dirty/dull yellow cast, harsh blown-out whites or sterile treatment. Keep soft original chubby mascots, readable dark signs, clear path/collision/camera geometry, and quiet, accessible HUD contrast. Visual QA compares the actual WebGL station, school, classroom and emotional poses against the preceding build; verify on the same camera where practical, not only hex values.

**Added acceptance gates H-12/H-13:** H-12: early Mame and both doors before each prerequisite explicitly explain the next step in 3D/text; no unintended phase/zone/review unlock; sadness and grumpy are contextual and recover, reload/restart reset flavor, Japanese mistakes remain supportive. H-13: inspect before/after real rendered station, school, classroom and distinct mood states, reduced-motion and text alternative, keyboard/touch usability and readable text/signs. Preserve all prior Gates H-01–H-11 and independent CI/review/deploy validation.

## 10. Product-owner refinement: smooth World feel before richer conversations

Owner prioritized a charming, thoughtfully worked-on MMORPG-like neighborhood with smooth walking, interactions and camera so Hibiki World is enjoyable to revisit over time. Use broad ergonomic inspiration from click/WASD-friendly social MMORPGs, not proprietary art, characters, music, or UI. First ship a scoped feel/interaction foundation. Preserve the already-approved strict authored mission order, contextual cute emotional mascots, clean light ivory/pastel ambience, all existing Hibiki study features, and existing accessible text fallback. Richer authored conversations and listening are the next separate release on this polished baseline; no new dependencies, paid services, core progress writes, Firebase/Auth/rules/DNS or account changes in this release.

- Movement: frame-rate-independent bounded time steps and normalized directional input, progressively eased walk/sprint speed, responsive movement and facing, no post-release drift; collision remains authoritative. Release/blur/modal/pagehide/zone change/restart safely stop movement; reduced motion retains functional movement with static pose cues. Blend a grounded little step/arm cycle with idle and sprint rather than jumping on every walk frame.
- Camera: damped heading, follow and zoom using elapsed time with bounded orbit/zoom; preserve manual control, readable scene and safe sight lines; snap only to recover necessary obstruction or explicit reload/restart. Camera-relative controls track the actual rendered view. On conversation, frame both Haru and NPC from a face-readable angle without altering game position; restore exploration camera after close. Desktop modal layout leaves the rendered scene visible; smaller screens retain centered accessible modal. Keep keyboard, pointer/touch and visible camera controls; mouse-wheel zoom only when scene is focused, so normal page scroll remains available.
- Interaction: visible near-target marker/ring and direct Talk/Inspect cue for the same actual nearest target and unchanged range, pointer/touch/native keyboard accessible, with existing HUD/E also retained. Blocked quest prerequisite remains explicit, with no bypass or extra credit. Stable focus and pause handling.
- Add a few original, low-cost environmental details in existing collision footprints, retaining mint/sky/lavender, clean paths, readable dark signs, and no fake walkable solid objects. Click-to-move is a later candidate only: implement after reliable route planning, blocked-target UX, collision and accessibility tests, not a direct teleport or ambiguous path shortcut.

**H-14 feel acceptance:** Compare actual production builds on same software-browser environment with startup, p50/p95/max frame intervals, real walk-to-near-prompt and E-to-visible-modal timing, stopped position, and representative actual sequential frames. Measure before/after with repeated samples and report variability honestly; no FPS or physical-device certification from software rendering. Bound resolution and adapt to measured slow frame pacing, not unverified optimizations. Verify acceleration/stop, turn wrap, zoom/occlusion, camera framing and collision deterministic tests plus actual keyboard, touch, modal open/close, route, restart/reload/history, text fallback, all quest moods/steps and regular study isolation. Independent review and exact CI required; no huge combined feature PR.

## 11. Approved next release: Conversation & Listening (Chapter 01)

Owner selected richer NPC conversations and listening after movement/interaction foundation. Keep the original authored first-day objective and strict stage order. Add optional, replayable, authored multi-turn chats that become available at existing milestones: Tama once orientation is complete (choose time or directions and follow a contextual question), Mame after helping with the classroom note (choose vocabulary or study habit, then a meaningful N4 review or N3 ～ことにしている response), and Mochi-sensei after first-day completion (distinct school announcement, listen/reveal on request, comprehension and N3 ～ことになっている communication). Personal study habits contrast with arranged plans, both grounded in the existing Hibiki N3 taxonomy. Use natural original JP, reviewed kana readings and EN/ID explanations, finite supported typed variants and gentle retry; unknown plausible responses are not graded as wrong. Topic choices are personal preferences, not graded. Distinct contextual happy/attentive/proud moods during the optional conversation match 3D, HUD and portrait; return to baseline on close. No emotional punishment, phase skip, mastery/points, core/World progress writes from optional replies, or new saved field. Optional dialogue state and audio are session-local and discarded on closing/reload/reset. Normal mission remains playable without opening optional chats.

Audio: use browser/device native Japanese SpeechSynthesis only, invoked by explicit Listen/Replay buttons, with Normal/Slower rate and Stop. Prefer available local Japanese voice, then another listed Japanese device/browser voice; never silently use a non-Japanese default. Send only reviewed authored kana speech text, never typed learner content. Device voice availability and pronunciation vary, and nonlocal OS/browser voices may use their network service; no app API key, paid voice service, recording, microphone, audio download or new dependency. No autoplay. Stop owned audio when a turn changes, closing/cancel, mode change, document hidden/pagehide/navigation/restart; replace prior play without overlap, guard against stale async callbacks and stuck engines. No Japanese voice/API/error has explicit read/reveal fallback and never blocks learning. In the listening-first mini-lesson, the announcement, aids and answer choices start concealed; the current device start and completion events or voluntary transcript reveal make choices available, transcript and aid freely revealable at any time (including unavailable voice or accessibility). No answer or hint is displayed before the learner elects to listen or reveal. Replay has no scoring penalty.

**H-15/H-16 acceptance:** H-15 verify every branch and milestone gate, original content/readings/translations, accepted typed variants and unknown handling; optional practice never changes the persisted save/phase/review, core study keys, timers or account, and closing restores baseline mood. H-16 verify explicit speech lifecycle, local Japanese preference, no voice/no API/error, queued/replayed/stopped/stale callbacks, rate, hidden transcript/reveal and no premature answer exposure, keyboard/touch/text/3D fallback with preserved camera/modal/input fixes. Use deterministic mock voice-engine tests plus actual browser UI and available native API inspection; do not claim real audible quality or hardware/OS voice certification without evidence. Existing H-01–H-14 and independent exact-head quality gates remain.

## H-17 · Rainy day in Class B (candidate)

After Chapter 01, let Haru help Mame decide what to pack. At Mochi-sensei, offer an optional seat alongside the existing listening activity. Keep this short enough for one visit.

- Require completion, teacher interaction and proximity in either mode. Keep the existing mission and listening route independent.
- Stage a chalkboard warm-up (N4 天気予報), interpret the forecast for Mame, then distinguish a personal routine (N3 ～ことにしている) from a wish or school arrangement. Include kana, EN/ID aids, supportive retries, expressive teacher, recap, dismissal and replay.
- Use reviewed choices only. Preserve guest and core records. Check keyboard, 390px touch, unavailable graphics/audio, scroll/focus, speech cancellation and reset on exit. Require independent QA and CI before release.
