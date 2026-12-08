# ZERO 0.5 competitive evidence audit

## Opposing profiles

ZERO now includes 59 opposing forms, 203 modeled builds and 40 public team sheets. There are 240 registered member observations across five events. The 0.5 addition covers all 16 top-eight sheets of the following two events. The registration count is distinct from the number of top-cut sheets sampled.

| M-D doubles event | Organizer date | Registered teams | Complete sheets added | Event-wide usage |
| --- | --- | ---: | ---: | --- |
| [Sketch Academy Sunday](https://play.limitlesstcg.com/tournament/6b0d27f1e0b5cca158bc099a/details) | Dec 6, 2026 | 69 | 8 | [74 species/form rows](https://play.limitlesstcg.com/tournament/6b0d27f1e0b5cca158bc099a/metagame) |
| [MetaVGC Arena #6](https://play.limitlesstcg.com/tournament/6b101d30ada8eea1c94d7699/details) | Dec 5, 2026 | 114 | 8 | [96 species/form rows](https://play.limitlesstcg.com/tournament/6b101d30ada8eea1c94d7699/metagame) |

Selections follow final standings. Each record includes its own player sheet URL and placement. Examples include [the Sketch Academy winning team](https://play.limitlesstcg.com/tournament/6b0d27f1e0b5cca158bc099a/player/altkyle/teamlist) and [the MetaVGC Arena winning team](https://play.limitlesstcg.com/tournament/6b101d30ada8eea1c94d7699/player/gabeeel/teamlist). No special access or private team data was used. Species, ability as reported, item, nature and four moves are observed. The sheets do not disclose SPs. ZERO assigns legal scenario spreads and flags them. For new slow-nature records, the primary spread uses zero Speed investment. Top-cut partners were registered together. Games played, which four were selected, which two led and when a stone was used cannot be inferred from an open sheet.

The new forms are Hisuian Arcanine, Regirock, Mega Chandelure, Mega Crabominable, Maushold, male Indeedee and Virizion. The expansion also adds alternative observed builds of existing forms. Duplicate observations contribute a new source link and sample count when they describe the same set. Distinct spreads are modeled variants, not additional independent observations. Persisted 0.4 indices remain stable. A regression test checks the original 158 sets against a fingerprint generated from the delivered 0.4 source.

The two usage tables are a separate dataset from the top-cut set sample. All counts reconcile to six times each event’s field size (414 and 684 registered members). All percentages round to the published two decimals. Rillaboom appears on 44 of 69 Sketch Academy rosters, or 63.77%. This does not describe ladder usage, item rate, Mega usage or win probability. An optional ranking by presence at these events would require a documented weighting scheme. Here, the two event tables remain separate.

## Four-member support survival

The Board Lab support test asks whether eliminating the defending partner before the other attacker moves changes damage to the protected slot. Both sides field two declared sets. One single-target hit is aimed at the support partner. Then the other attacking Pokémon uses its equipped reviewed move, originally aimed at the protected member. The second hit recomputes the number of opposing targets, conditional Friend Guard, and Follow Me eligibility on each first-hit branch.

The [Champions Friend Guard entry](https://www.smogon.com/dex/champions/abilities/friend-guard/) documents the ally damage modifier. [Champions Showdown battle scripts](https://github.com/smogon/pokemon-showdown/blob/master/data/mods/champions/scripts.ts) and the [shared battle actions](https://github.com/smogon/pokemon-showdown/blob/master/sim/battle-actions.ts) distinguish available targets, damage calculation and applying damage across a spread. [TrainerOps](https://trainerops.app/en/tools/damage-calculator) describes the Champions doubles spread modifier. The [Follow Me move reference](https://bulbapedia.bulbagarden.net/wiki/Follow_Me_(move)) describes single-target redirection. These are rule references. They do not independently verify the entire new double-action probability tree.

The regression suite checks a specific independent numerical endpoint. After Maushold faints to the opening blow and a 191 HP Jolly Mega Baxcalibur is alone, Modest Choice Specs Gholdengo's unscreened Make It Rain deals **338–402 HP**, exactly matching [the GameWith Gholdengo table](https://gamewith.ai/pokemon-champions/en/damage-table/1247) for the same target.

An internal branching fixture uses the 210 HP demo Bax, Veil, a modeled Friend Guard Maushold with 60 HP already lost, Regieleki’s Thunderbolt and Choice Specs Gholdengo’s Make It Rain. Maushold survives six first rolls. On those six branches, Bax ends at 60–83 HP. On the remaining ten branches it faints. This yields 96 of 256 landed-roll pairs leaving Bax alive. It is a controlled example rather than an externally reproduced turn.

## Explicit boundaries

The support workflow covers a single hit on the partner followed by a single strike on the protected member or its redirector. All-adjacent and variable-target moves, unreviewed abilities/items, random secondary effects, residuals and other intervening actions are excluded. Positive-priority competition that could precede Follow Me, speed ties, and unsupported target ordering stop the calculation. Guard and weather effects must already be resolved as displayed. The line checks available sets and native moves. It does not prove that the players chose those actions, that a prior switch was safe, or that both attacks will land. The display measures partner HP immediately after the first attack and target HP after the second. Separate branches are not labeled game-win probabilities.

## Acceptance checks

Run `node --test meta05.test.mjs profiles.test.mjs`. The tests reconcile source totals, verify every recorded move against its form and legal SP budget, preserve the 0.4 fingerprint, retain roster entry forms, resolve grounded partner-loss and redirection branches, reject invalid or unreviewed input, and restore the expanded scenario. This module did not ingest Fort M-D ninth- or tenth-place team sheets used by independent QA.
