# ZERO move profiles and threat evidence

ZERO 0.5 adds two M-D tournament samples. See [the 0.5 evidence audit](META05.md) for the historical 0.5 totals, source links, full-event usage tables and four-member scenario verification. See [the 0.7 evidence audit](META07.md) for the current sample, refresh workflow and sensitivity checks. The 0.2 snapshot below documents the historical baseline.

Snapshot 0.2.0 was collected December 7, 2026 for Regulation M-D doubles. The move catalog and curated threat sets ship with the application. No accounts, keys, or online requests are required to use them.

## Move profiles

There are 523 profiles, including 342 damaging attacks and 181 status moves. The 522 entries in the [PokéChamp Champions move directory](https://www.pokechamp.gg/database/moves) were compared against the [Serebii Champions table](https://serebii.net/pokemonchampions/moves.shtml). PP, listed power and base accuracy matched for all 522 after normalizing missing power and the internal accuracy sentinel 101. Splash, omitted from both summary tables, was checked against [its individual AttackDex entry](https://www.serebii.net/attackdex-champions/splash.shtml) and [Champions learnset coverage](https://www.battlenest.jp/en/dex/move/splash). Its individual AttackDex page labels its stats tentative. It is a non-damaging move.

The [December Nintendo patch](https://www.nintendo.com/en-gb/Support/Purchases-Subscriptions/Games/How-to-Update-Pokemon-Champions-3079895.html) verifies the new accuracy values for Screech, Rock Slide, Steel Wing, Metal Sound and Frost Breath. Gholdengo's [Make It Rain](https://www.serebii.net/attackdex-champions/makeitrain.shtml) is Steel, special, 120 power and 95% accuracy in Champions. It targets opposing adjacent Pokémon and lowers its user's Special Attack two stages after a successful use.

Each damaging attack was also looked up in its own Serebii Champions AttackDex page. Nine boolean flags describe contact, sound, punching, biting, slicing, bullet, wind, powder and whether Protect blocks the move. These are transcribed interaction flags. Individual interactions, exceptions, temporary abilities and battle-state requirements still need explicit implementation by the calculation engine.

| Field | Meaning |
| --- | --- |
| type, category | Listed type and Physical, Special or Status category. Effects can change the type or stat used during battle. |
| power, bp | Listed base power. A null value has no fixed listed power. Even a numeric value may be conditional, as with Dragon Energy. |
| accuracy | Listed accuracy percentage before battle modifiers. Null denotes no ordinary accuracy check. |
| target, targets | Original target label and normalized target grouping. Spread flags describe baseline targeting. Certain moves change targets on terrain or when the board changes. Own Side and Foe Side are grouped under field, so use target to distinguish them. |
| priority, pp | Baseline priority and listed PP. Abilities, terrain, team effects and current PP are separate. |
| multiHit | Hit range or null. Triple Axel and Population Bomb can end on a miss. Dragon Darts can divide its hits between opponents. Beat Up assumes a maximum of four selected teammates in doubles and requires party and condition data. |
| flags | Interaction fields for damaging attacks. Status records have null here. |

Move catalog coverage does not imply damage-mechanics coverage. In particular, a 95% accurate move with sixteen favorable damage rolls is not a guaranteed knockout from move selection. Engine reports conditioned on a hit must say so.

## Threat selection

The primary sample contains 144 individual Pokémon entries from the top eight open team sheets at each of three public Champions doubles tournaments. Events were selected as accessible early M-D examples.

| Event | Date | Entrants | Sheets included |
| --- | --- | ---: | ---: |
| [Friday Fight Night 84](https://play.limitlesstcg.com/tournament/6b0a89e0e0b5cca158bbf696/standings) | December 4, 2026 | 176 | 8 |
| [Fort Tournaments M-D](https://play.limitlesstcg.com/tournament/6b0c21f5e0b5cca158bc0217/standings) | December 5, 2026 | 62 | 8 |
| [Metal's Meteor Mash-Up 10](https://play.limitlesstcg.com/tournament/6b0ee268e0b5cca158bc19b8/standings) | December 5, 2026 | 34 | 8 |

Each included member stores its exact original Limitless team-sheet URL. For example, compare the [Life Orb Gholdengo sheet](https://play.limitlesstcg.com/tournament/6b0c21f5e0b5cca158bc0217/player/daredevilzz26/teamlist) with the [Choice Specs Gholdengo sheet](https://play.limitlesstcg.com/tournament/6b0a89e0e0b5cca158bbf696/player/zachk052510/teamlist). These are observed sets with materially different moves and items. They are not ladder prevalence estimates.

Duplicates with the same active form, item, nature, reported ability and four moves are merged. Case and move order are normalized. Separate observations retain their sheet links, event, date and placement. An event's entrant count and the number of sheets that contain one combination are distinct fields. Only the latter is the build's sampleSize. Sources are deliberately selected from top cuts. Neither this number nor the number of scenario variants estimates usage or win probability.

Every sheet discloses moves, item, nature and an ability. None publishes SPs. Each sheet-informed build is labeled plausible and receives a constructed legal spread. The first distinct observed combination for each threat also receives a second bulk allocation. Each build lists its assumptions. Never attribute these investments to a tournament player. Where a stone selects a Mega form, the modeled matchup assumes Mega Evolution occurred. The reported ability is preserved separately. If a sheet lists the resulting Mega ability and the base ability cannot be inferred, entryAbility is null.

The 48 forms supported by team sheets produce 150 modeled builds. Another eight explicitly hypothetical builds cover Mega Baxcalibur, Mega Raichu X, Pelipper and Archaludon. These reference a [current species-level summary](https://www.pikalytics.com/pokedex) or the [archived M-C Mega Baxcalibur page](https://pikalytics.com/pokedex/championstournamentsregmc/Baxcalibur-Mega). All four complete hypothetical sets, including their spreads, are constructed. M-C evidence never becomes current M-D usage. These additions bring the workspace to 52 threats and 158 builds.

## Provenance and maintenance

Only factual names, game variables, tournament observations and reference links are included. No third-party prose, rating system, sprites or graphics were copied into these modules. Each reference remains the work of its owner. Team and game data are presented for competitive analysis. This fan project has no affiliation with the listed sites or Pokémon rights holders.

Keep the source date, regulation and version together. To refresh, repeat the move comparison, confirm the latest official balance patch, select dated team sheets under the target regulation and validate every observed field against the dex snapshot. Run the profile tests before publishing. Source corrections should increase the data version. A live feed, unrestricted lookup of every possible team, verified hidden investments and a representative M-D ranked-ladder sample are outside this snapshot.


