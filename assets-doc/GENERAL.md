# General Damage Lab

## What an answer means

The Lab computes a single landed hit in level-50 Champions doubles. It draws the active species and form, native ability, held item, nature and stat points from the selected sets. The typed move must exist in that attacker's M-D learnset. All 16 random factors are enumerated; duplicates remain distinct rolls. KO and survival percentages are conditional on the attack landing under the selected critical-hit setting. They do not predict a turn or match winner.

The ranges report potential damage before capping at remaining HP. Focus Sash and Sturdy can therefore leave a full-health target at 1 HP even when the whole raw range would be lethal. Those protections are reflected in KO and survival. Healing berries, recovery, stage changes and damage to the attacker after the hit do not enter a one-hit calculation.

Select the **active** form. A base Baxcalibur holding its stone still uses base stats, and an already Mega-Evolved Baxcalibur uses the Mega stat profile, its stone and Thermal Exchange. No transformation is assumed mid-hit. Every selected combination must pass the local entry checks before any numbers are returned.

## Defaults and relevant settings

| Setting | Interpretation |
|---|---|
| Weather and terrain | Neutral by default. Set the resolved field after switch-in abilities and cancellations. The adapter does not decide the switch-in order. Cloud Nine suppresses weather for the hit. |
| Spread | On by default. It applies a 0.75 modifier only when a spread move targets multiple Pokémon. Toggle it off when only one target remains. Screen strength stays at its doubles value. |
| Screens / partner | Select the defender's screen or Aurora Veil, Helping Hand on the attacker and Friend Guard from the defender's ally. Screens do not stack. Do not enable an ally effect unless the board supplies it. |
| Stats | Enter the relevant offensive/defensive stages after Intimidate, stat flips and other entry effects. The default is stage zero. Crits bypass relevant drops, boosts and screens. Unaware and stat-ignoring attacks use their appropriate stages. |
| HP | Chip is lost HP, applied before the move. Attacker chip changes Gale Wings, pinch abilities and HP-scaled attacks. The low-HP toggle can represent an active pinch ability; HP-scaled attacks require an actual chip value if that toggle would leave the power unknown. |
| Items already consumed | Enter no held item and the resulting stages. A terrain seed still listed as held in its own active terrain is rejected with instructions to resolve it. |
| Incoming vulnerability | Select the defender's exposed turn after Glaive Rush explicitly. Other conditional moves include a first-turn toggle for Fake Out and First Impression, a previous-failure toggle for Stomping Tantrum and a Flash Fire activation toggle. |
| Priority | Positive priority is blocked by a grounded opposing target under Psychic Terrain or opposing Armor Tail on the selected target. Other allies' abilities and move order are outside the one-hit query. |

The raw speed helper includes form, nature and SP only. Effective speed can add the selected stage, Choice Scarf, Tailwind, paralysis and explicitly supported weather/terrain/Unburden boosts. It does not decide priority, speed ties, Trick Room order, quick-item procs or move execution.

## Reproducible implementation

The engine uses four modifier phases: effective base power, attacking stat, defending stat, and final damage. Within a phase it chains fixed-point modifiers against 4096, then applies the result with half-down rounding. The critical factor and the uniform 85–100 random factors use floor. Weather on the base hit, STAB, effectiveness, burn and final modifiers occupy separate steps. This preserves differences that disappear when every factor is multiplied together in a single floating-point expression. For example, Transistor modifies the attacking stat; Magnet modifies base power.

Native dependencies for damage calculation: none. The reviewed candidate [Smogon Champions adapter](https://github.com/smogon/damage-calc/blob/master/calc/src/mechanics/champions.ts) contains a separate Champions implementation. This workspace could not fetch its npm archive for a verified, pinned integration. The app uses ZERO's local, explicitly scoped implementation. No equivalence with the entire upstream engine is claimed.

Mechanics references checked December 7, 2026 include [Showdown's Champions battle scripts](https://github.com/smogon/pokemon-showdown/blob/master/data/mods/champions/scripts.ts), the [Champions weather/terrain reference](https://www.pokemon-zone.com/champions/battle-effects/), and the [M-D additions](https://www.pokemon-zone.com/champions/regulations/m-d/). See PROFILES.md and DATA.md for underlying move profiles, roster and form sources.

## Validation and limits

Run `node --test engine.test.mjs general.test.mjs`. The general adapter reproduces:

- All 16 published [PoCham Lab](https://pochamlab.com/en/calc-accuracy/) rolls for Dragon Claw with Life Orb into doubles Aurora Veil, Flare Blitz with Life Orb in sun into a resistance, burned Earthquake, and critical Earthquake through a screen.
- Both ends of the exact [GameWith Gholdengo matchup](https://gamewith.ai/pokemon-champions/en/damage-table/1247), using the matching [Mega Baxcalibur profile](https://gamewith.ai/pokemon-champions/en/damage-table/1244).
- 864 combinations from the focused reference adapter, crossing stage, held item, spread, chip, screen, critical hit and partner effects. This is an internal agreement test. It is separate from the externally published fixtures.

The code exports the live `coverageRegistry`. At this release it covers 175 move names, 156 held items (including inert Mega Stones), and 115 abilities (including ones with no direct effect on this hit). Those counts describe reviewed inputs, not independently validated interactions for every possible combination. Unsupported abilities, moves, items, foreign form abilities, mismatched required stones or unknown field keys stop the calculation with a reason. This is not the full cartridge engine or a tournament validator.

Key omissions include multi-hit distributions, secondary-effect probabilities, consecutive attacks, recoil, intervening damage/healing, two allies targeting the same Pokémon, move targeting redirection, switch-in resolution, move failure from status, and the full collection of items and abilities. When an effect could change the answer but the adapter has not implemented it, the corresponding move, ability or item remains outside the registry. For status effects directly affecting damage, the current input supports burn. The default assumes the attacker is otherwise healthy. No substitute, protection, accuracy/evasion stages, ally aura, redirection or anti-priority partner is inferred.

To extend the adapter, confirm the M-D move/ability definition, add it to the correct phase, add explicit state for any conditional activation, then add an independent roll fixture. Preserve the unsupported result until the semantics are known. Regulatory updates require a new data snapshot and regression pass before presenting the new format as covered.
## 0.7 changes

See [the 0.7 mechanics audit](MECHANICS07.md) for the current 190-move / 157-item / 122-ability reviewed input registry, paired benchmark, added active-form weight data, damage-history scenarios, terrain and charge restrictions, two-attack berry consumption and independent numerical checks. The earlier numbers above describe the original general-engine milestone.
