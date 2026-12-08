# ZERO 0.2 • team recommendations and benchmark search

## Genesis

Choose a nonempty core, a playstyle, and a weather preference. The recommendation function retains every existing slot in that core and uses the first available unlocked slot. It ranks legal candidate sets against the whole selected core. Alternatives for the same National Pokédex number compete for one result. Each recommendation stores the original and proposed team-fit totals and their difference. Positive improvements only are surfaced.

Candidate sources are the dated threat profiles, the built-in demonstration team, and hand-built role examples checked against the same packaged dex. The unconventional switch permits additional design examples such as Flygon, Flamigo and Froslass; there is no usage percentile or claim of statistical rarity. The pool is bounded. Team score is a design rubric, not a prediction of wins. The move-coverage term asks which **pure defending types** take super-effective damage from at least one listed attack; it does not establish a matchup, switch-in or knockout. Physical/special classification reflects cataloged moves, not damage output. When comparing two sixes, changes must be evaluated with the same scenario and preferences. Incomplete opposing sets are never substituted for played battle results.

## Shared scoring rubric

| Component | Score contribution |
| --- | --- |
| Defensive type breadth | +1 per attacking type resisted or nullified by the typing of at least one member |
| Shared weaknesses | −4 per attacking type hitting two or more members super effectively when no member resists it by typing |
| Offensive type breadth | +1 per pure type hit super effectively, or +2 in offense mode |
| Roles | +2 per distinct recognized role, or +3 in control mode. Roles include speed control, Fake Out, spread protection, redirection, damage reduction, pivoting and priority. Duplicate users do not stack this role score. |
| Speed control | +3 per member with a listed speed-control move, up to two members |
| Physical/special representation | +2 times the smaller of the physical and special attacker counts, capped at two. Mixed attackers can contribute to both. |
| Dedicated snow | +6 for each of up to two snow sources (Snow Warning, Snowscape or Chilly Reception), and +3 per Ice-type, Blizzard or Aurora Veil user up to three when snow is available |
| Flexible snow | +6 for one snow source, and +3 per non-Ice attacker with a damaging option outside the short list of strongly weather-linked moves, up to three |
| Weather/terrain conflicts | −6 per competing automatic weather beyond the first; −2 per competing automatic terrain beyond the first. Psychic Terrain plus listed offensive priority incurs −2, as does Grassy Terrain plus Earthquake. Grounding and precise turn order require a separate calc. |
| Set conflicts | −8 for an Assault Vest/status conflict or a Choice Band/Specs with no attack of the boosted category. −4 for Choice/Protect, no equipped item, no selected moves, or multiple Mega-dependent sets on a roster. Multiple Mega Stones remain legal. The score represents their shared activation constraint. |
| Nature alignment | +1 when a single-category moveset's nature raises that attacking stat; −1 when the recognized nature lowers it. Neutral natures and unclassified natures contribute zero. |

See `strategy.mjs` for exact move-to-role classifications. Unknown move classes, damage-derived outcomes, speed tiers, opponent frequencies and partner execution are not inferred by this rubric. Type-based defense deliberately excludes abilities and items. Liquid Voice Hyper Voice is treated as Water for this rubric. Other move type changes, exemptions such as Ground immunity from Levitate and terrain exceptions can affect real matchups; check supported effects in the Lab. In particular, one resistance does not make an answer a safe switch-in. After ranking, when the Gholdengo threat profile is available, each presented proposal also tests the entire original and modified roster against its first explicit build on a controlled neutral field. It compares the strongest minimum landed damage, displays the associated move, HP and range, and discloses how many observed damaging moves could be calculated. Exact hit evidence does not change the strategic rubric. Full six-member generation and numerical matchup-adjusted rankings remain deferred.

## Evolution

Evolution enumerates alternative same-species moves from profile sets or a short utility-move list, alternative natures, alternative items and replacement sets. One card proposes one move, nature or item change, or one complete replacement. Every proposed state uses the same team rubric as the original. Cards identify newly gained or lost roles and coverage, remaining shared weaknesses and the opportunity costs of changed moves, items and natures. Within the result limit, Evolution includes the strongest positive proposal from each available edit category before filling remaining spaces. Displayed proposals are then ordered by score change. The reference score and proposed score are team-fit rubric points. A neutral or negative change is not ranked. No claim is made that the highest score is a tournament-optimal roster.

The generator and apply path check whole-Pokémon locks, species, ability, item, nature, all indexed move locks and all indexed SP locks. Replacement uses slot-level comparison and preserves the stored lock list. It rejects duplicates, violations of the SP budget, invalid moves or unrecognized template legality. A proposal is bound to the roster snapshot that produced it and must be recomputed after the roster changes. The engine never changes the active team itself; applying a chosen card is explicit.

## Stat Optimizer

The search uses the actual generalized engine for every requested outgoing/incoming hit and the Champions level-50 Speed calculation. Objectives may include a target raw Speed, minimum outgoing damage across the 16 landed-hit rolls, allowed maximum raw incoming damage, and minimum HP remaining after the worst incoming roll. Surviving at full HP via a modeled survival effect leaves at least 1 HP. The user can select any subset of the supported objectives. Missing moves and unmodeled mechanics produce an explanation and no approximate spreads.

Search domain: original arrangement plus every legal arrangement that differs in at most two **unlocked** stat allocations. Item, nature, ability and moves are fixed. Nonnegative integer SP values, 32-per-stat and 66-total caps are enforced. This is a bounded exhaustive local search. It is not a search over all six stat axes or all possible natures. Within this domain, satisfying every goal takes priority. Overall ranking then minimizes normalized shortfall, total points spent, and finally total allocation edits. When there is no exact solution, show distinct achieved/failed goal combinations, retain the best per combination and report each miss explicitly. `exact` means a candidate met the entered objectives, not global optimality. No damage or speed value is a simulated battle probability.

## Checks

The recommendation tests exercise the locked Mega Baxcalibur and Alolan Ninetales core in both snow modes, duplicate and stale-suggestion handling, locked properties, Assault Vest conflicts and preference-sensitive candidate eligibility. Optimizer tests cover invalid requests, fixed-lock conflicts, satisfying speed with less than maximum investment and matching simultaneous survival and speed outcomes to independent calls to the general mechanics kernel. The damage kernel has separate external fixtures.

## Source boundaries

Game facts and legality rely on the dated local M-D snapshot described in DATA.md, the sourced threat and move catalog in PROFILES.md, and the mechanics in GENERAL.md. The [official M-D bulletin](https://news.pokemon-home.com/en/page/878.html) confirms the once-per-battle Mega activation and prohibits duplicate held items. Weights, roles, candidate additions and search order are ZERO design choices. They are not official Pokémon ratings, usage estimates or machine-learned conclusions.

