# Hibiki World — Product Requirements (draft v0.2)

**Status:** Balanced life-sim direction and cute original character style selected by product owner. Detailed mechanics and first implementation slice remain a design proposal under review.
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
- **Poko, the shopkeeper:** a peach-colored pear-shaped puff with an apron; warm wave and small surprised bounce.

Recognizable silhouettes and accessories help identify roles without relying only on color. The player and NPCs have an original shared visual language, but distinct personalities. Key mood animations: idle breathing, walk/waddle, sprint/comedic bounce, greeting, thinking, pleased, confused, and celebration. Camera framing should make the anatomy read as chubby and cute from behind and in dialogue close-up. Use expressive animation rather than photorealism or complex facial rigs; start with lightweight original geometries/materials and replace with original licensed/created meshes only when useful. Keep asset provenance.

The town resembles a handcrafted miniature diorama: rounded buildings, pastel but high-contrast readable signs, soft lighting, clean sidewalks, schoolyard, tiny garden, comfortable ambient animation. Japanese signage is actual reviewed text, not a decorative glyph texture. Key interactions have explicit text/visual cues and reduced-motion alternatives. Mood is cheerful and cozy, not childish or distracting.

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

The first vertical slice remains smaller than this full loop: station → school → classroom, with one complete information-gap task. The convenience store and deeper character arcs are the next natural expansion, not part of the first code PR.

### Conversation roadmap

Begin with authored, reviewable Japanese interactions, choices and limited typed variants so the experience actually teaches correctly. Add more open-ended typed NPC conversation only after testing objective completion and correction accuracy. Long-term optional generative NPC and voice support can make the town feel more alive; the teacher's learning rubric stays grounded in reviewed material and correctness is not entrusted to unconstrained generation. Define accessible text alternatives, budget, privacy consent, latency limits, hallucination evaluation and service failure fallback before integrating any paid or remote AI/speech service. Never block normal Hibiki if that service is unavailable.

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

## 8. Decisions proposed for product-owner review

Confirmed direction: balanced cozy life-sim, cute chubby original 3D mascot characters, and strict preservation of all existing Hibiki study functionality. Recommended first implementation: the school/neighborhood vertical slice, authored Japanese dialogue and one classroom mission. Final visual concept, conversation priorities, character designs, content pack and performance reference device remain open until the concept is approved; no implementation or merge during refinement.
