# Regular study · session variety

## Evidence and decision
On 65c0627, three guest Kotoba starts with different random seeds at both 1280 and 390 px returned 764, 0, 765, 1, 766, 2, 767, 3, 768, 4. The deck contains 1,730 N3 and 640 N4 vocabulary cards plus 136 N3 and 127 N4 grammar cards. list took the first unseen IDs and stable-sorted reviews by due time. Distractors and choices already shuffle. Reading, meaning and writing rotate by reps where applicable. Grammar and kana-only cards ask meaning.

Retain scheduled study. At Start, shuffle unseen cards inside fixed groups of ten original positions per level and deck. Ten matches the largest daily new allowance and gives even a two-card grammar session room to vary. Count learned positions in group boundaries so repeated restarts cannot continually admit later cards ahead of an unanswered one. Finish each group before the next within that level. Continue mixed-level alternation from today's new count after interruption. This count includes prior single-level study, so it can change which level leads. Use the existing fallback when one level runs out.

Shuffle only identical due timestamps, preserving the relative order of different FSRS deadlines across states. No new state priority or review cap. Unique deadlines and tiny pools can still look repetitive. Restart may draw the same card. A separate free-play mode would need its own progress semantics and is out of scope.

## Acceptance
- Summary consumes no randomness. Each start builds one queue. Refresh and reveal keep it stable. Restart recalculates from saved progress without grading abandoned cards.
- Include every matching due ID once, oldest first, before unseen cards. Keep future cards out until a subsequent eligible start, including Again. Preserve Good/Again grading, new limits 10/2, optional five more, level and deck filters, and ID mapping.
- Different seeded starts vary on the real dashboard. Complete ten cards using keyboard or mobile controls, verify one grade each and reload intact. Keep mock deadlines, sync and World behavior under existing CI coverage.
