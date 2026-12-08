# ZERO 0.2 | Threat Matrix and Analysis

The Matrix compares every occupied roster slot with each opposing build. For each direction it asks the same general engine for each listed damaging move. It records minimum and maximum HP damage, target HP, on-hit knockout chance, survival chance and listed accuracy. Status moves appear as unmodeled tactical options. Unknown attacks, unverified learnsets and blocked mechanics stay visible as evidence gaps. A missing result cannot improve an answer.

## What each result establishes

| Indicator | Rule and limitation |
| --- | --- |
| Offensive route | A supported attack must KO from full HP on its minimum roll, with 100 base accuracy or a specifically identified always-hit move. Accuracy changes, redirection and Protect are excluded. Lower-accuracy attacks are labeled separately. |
| Defensive route | At full HP the member must survive every computed incoming damage roll from the four-move opponent; all declared damaging moves must be supported and there must be at least one. This only describes one incoming hit. |
| Unsafe entry | At least one supported opponent attack can KO on a landed hit. That warning stands even when another move cannot be evaluated. |
| Revenge opportunity | The offensive rule succeeds, four opposing moves are declared, incoming damage coverage is available, and the team member is strictly faster under the engine's order calculation with no recognized priority or order exceptions among the compared attacking options. Assume uncontested free entry into the resolved field. Do not infer a safe switch or a guaranteed turn. |
| Conditional partner route | When a teammate legally knows Helping Hand, rerun each eligible attack with Helping Hand. Report the helper and exact before/after damage only if guaranteed KO on hit is reached from a previously nonguaranteed baseline. Two already-Mega allies cannot be the modeled pair. Also test an available ally’s prior Tailwind when a strong attacker loses on Speed, and pre-existing allied screens when the member would otherwise risk a knockout. Aurora Veil requires selected snow or an identified setter. No partner action is assumed to succeed for free. |
| Alternative build sensitivity | Explicitly identify the member whose demonstrated offensive route disappears or whose previously safe single hit becomes a KO risk against a different build. No occurrence weights are assigned. |

These are rules of evidence designed for ZERO. They are not tournament statistics. The distinction between a free entry and switching into an attack is consistent with [Smogon's checks and counters discussion](https://www.smogon.com/smog/issue32/checks-and-counters). [Smogon's doubles speed-control guide](https://www.smogon.com/articles/guide-to-speed-control-in-vgc-p1) describes why raw speed alone is insufficient.

Standard Matrix conditions are a neutral, resolved field, full HP, two available targets for naturally spread moves, unmodified stages, and noncritical hits. The Matrix does not decide field-entry order or model actions by the opposing partner. Weather or terrain abilities may already have activated, hazards may restrict switches, and both sides may attack the same target. These can change a conclusion. The VGC bring-four selection, item-activation timing, residual recovery, never-miss exceptions, priority ties, flinches and a second turn are not match simulations. Expand the live Lab to evaluate supported modifiers directly.

## Assessment methodology

* **Defensive synergy** finds every incoming type that strikes at least two distinct members for more than neutral damage. It counts how many such types have an ally that resists or is immune by typing. It reports named members on both sides. This is type-chart coverage before abilities, moves and held items.
* **Physical and special pressure** counts each member with a cataloged legal damaging move in either category, including mixed members in both counts. It does not allocate simulated damage share.
* **Speed control, support and flexibility** list recognized control, protection, disruption, setup, partner and pivoting moves. A team with redundant ways to set speed control can be distinguished from one with a single setter. Lead order and uptime remain unknown.
* **Move consistency** reports rated attacks at 100 base accuracy divided by attacks with a numeric base accuracy. Moves without numeric accuracy are reported outside that denominator. Actual in-battle accuracy is not inferred.
* **Weather and terrain** identify actual field setters, explicit condition-linked abilities/moves and missing matching setters. A listed synergy indicates an option, not a mandatory mode.
* **Offensive pressure and threat coverage** report build-level counts independently for a modeled full-HP OHKO, survival against each listed attack, and a potential revenge route. A positive result needs at least one supported member; missing cases cannot prove absence. Unweighted named opponent builds are the denominator. There is no extrapolation to ladder prevalence.
* **Potential win conditions** identify actual legal setup moves or team members whose tested minimum rolls can finish specific opposition. No claim about sequence viability or battle outcome is made.

There is no aggregate team grade or win probability. For the few quantified dimensions that expose a grade, A means at least 90% of the defined coverage, B ≥75%, C ≥60%, D ≥40% and E below 40%. Blank and incomplete teams receive no grades. Base-accuracy grading requires six or more rated attacks with complete numeric coverage. Type-chart grading requires at least one shared weakness. Offensive coverage grading additionally requires complete evaluated moves in both directions across all named four-move opponents and all roster members. The threshold assesses the named metric only. It does not rate the team's overall competitiveness.
