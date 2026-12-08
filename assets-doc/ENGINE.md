# ZERO Damage Lab · kernel 1.0.0

## Scope

The selectable experiment tests one landed Make It Rain from Gholdengo into an already Mega-Evolved Baxcalibur. It uses the December 2026 M-D move profile. All rows are hypothetical build and field combinations. No sample counts, usage weights or battle-win estimates are assigned. Item availability and individual move usage do not establish the frequency of an entire scenario.

Champions level is fixed at 50. The calculation accepts 0–32 integer points per relevant stat and uses exact integer nature arithmetic. The selected defender’s two editable stats can use at most 64 points together, within the 66-point budget. Stats not relevant to this hit can be left unspent. This calculator treats the hit as Steel versus Dragon/Ice, includes STAB and type effectiveness, and uses the Mega form's 101 base Special Defense. Its ability Thermal Exchange has no effect on a special Steel hit. Good as Gold has no effect on this damaging move.

A two-target hit takes the spread modifier. With one remaining target, doubles screens still use their doubles modifier. Miss probability, critical-hit occurrence, post-hit SpA loss, recoil, partner follow-up hits and residual healing are not in the 16-roll distribution. The explicit post-Make It Rain preset starts the next hit at −2 SpA, assuming no reset. Do not interpret the table as an averaged attack outcome or an automatic progression of battle turns. None of the presets model the incoming damage bonus after Baxcalibur uses Glaive Rush.

## Mechanics and data provenance

| Source checked 2026-12-07 | Use |
| --- | --- |
| [Pokémon HOME M-D bulletin](https://news.pokemon-home.com/en/page/878.html) | Regulation identity and Mega Evolution limit |
| [Official December update](https://www.pokemon.com/uk/news/pokemon-champions-balance-patch-update-december-2026) and [Serebii Champions move data](https://www.serebii.net/attackdex-champions/makeitrain.shtml) | Make It Rain 120 BP, 95 accuracy, two-stage drop after use |
| [RotomLabs Mega Baxcalibur](https://rotomlabs.net/dex/champions/baxcalibur/mega) and Serebii move data above | Species typing and stats |
| [Regulation M-D items](https://www.pokeos.com/db/games/champions/ranked-battles/regulation-m-d) | Choice Specs availability |
| [Pokémon Showdown Champions scripts](https://github.com/smogon/pokemon-showdown/blob/master/data/mods/champions/scripts.ts) and [documented modifier constants](https://www.smogon.com/forums/threads/pok%C3%A9mon-showdown-damage-calculator.3593546/page-8) | Resolution order and fixed-point modifiers |
| [Smogon Champions damage calculator](https://github.com/smogon/damage-calc/blob/master/calc/src/mechanics/champions.ts) | Evaluated as the open-source candidate for extending coverage. The upstream source has a Champions-specific path. A generic generation-nine configuration is insufficient. |
| [PoCham Lab fixture ledger](https://pochamlab.com/en/calc-accuracy/) and [PokéSpread calculator worked example](https://pokespread.com/articles/how-to-read-a-damage-calc/) | External expected outputs for regression tests |

The local calculation module has no runtime dependencies, API keys or network requirement. Direct package-registry access was unavailable in the development workspace. No untested external package is claimed to be pinned, integrated or M-D certified. Before expanding scope, pin a dated upstream release or commit and run per-matchup comparisons with the Champions mode explicitly enabled. A new form, ability or move should stay outside the supported set until its own regression fixtures pass.

## Reproduce checks

Run `node --test engine.test.mjs` from the source folder. External data are fixed expected values, not a second call to the ZERO engine. The checks cover all 16 rolls in six independently published examples from earlier regulations, where the underlying mechanics are relevant. They exercise Life Orb, doubles screens, critical hits, weather, effective Attack after Huge Power, and a plain single-target hit. The Garchomp versus Tyranitar example also supplies independently reported spread damage extrema. Additional checks cover legal investments, form-specific stats, unsupported inputs, chip, conditional KO odds and the complete scenario matrix.

Those mechanics checks do not validate every possible effect or independently reproduce the showcase matchup on cartridge. They do not certify a full legality database. Mega evolution is modeled by the post-transformation stat profile, without simulating activation or its timing. The low-level kernel accepts already-resolved attack and defense, and does not implement a general ability activation system.

## API

`calculate(options)` returns raw damage rolls, min/max HP of damage, current and maximum target HP, conditional knockout and survival percentages, resolved conditions, and a printable explanation. `scenarios(options)` applies named variations to the baseline and returns the same records plus a name and classification. `stat(base, sp, nature, hp)` computes a level-50 stat. The public matchup adapter rejects unknown settings; the lower-level `rollsFor` helper is intended only for resolved, reviewed effect inputs.

Versions of fixtures: PoCham Lab 2026-11-24 snapshot, PokéSpread accessed 2026-12-07. No third-party engine source or artwork is embedded in this module.

## Independent check of the featured matchup

GameWith's [Gholdengo damage table](https://gamewith.ai/pokemon-champions/en/damage-table/1247) lists its Modest 32 SpA Choice Specs Gholdengo with 203 SpA before the item. Its [Mega Baxcalibur table](https://gamewith.ai/pokemon-champions/en/damage-table/1244) supplies the matching Jolly defender with 191 HP and 121 SpD (1 HP SP, 0 SpD SP), Thermal Exchange and Baxcalibrite. Against this single target, with no screen, weather modifier, stat change or critical, GameWith reports 338–402 damage. ZERO matches both endpoints and the guaranteed KO on hit. This comparison uses the single-target damage condition, which is identical in doubles with one remaining target and no screens. GameWith does not publish all 16 rolls for this row. Its result does not independently verify the doubles spread plus Veil cases for this exact pairing.

[Serebii's Champions Pokédex](https://www.serebii.net/pokedex-champions/baxcalibur/) separates the pre-Mega abilities (Thermal Exchange or Ice Body) from Mega Baxcalibur's sole ability, Thermal Exchange.
