# ZERO regulation data

Snapshot 2026.12.07.1 was collected on December 7, 2026 for Champions Regulation M-D, game update 1.3.0. Data browsing needs no server. Images are requested by the browser.

## Coverage

384 named species/form records share 254 National Pokédex numbers. The catalog includes 88 Mega records and six temporary in-battle states. Form records are not a count of distinct legal team slots. Some cosmetic differences are consolidated. The 178 held item names come directly from the official regulation list. The move and ability selectors contain 523 move names and 228 ability names. All 384 records have types, six intrinsic stats, associated abilities, a learnset and an artwork ID. A catalog entry alone does not certify team legality or establish competitive usage.

## Data provenance

| Data | Source and processing |
| --- | --- |
| Regulation dates, one Mega activation per battle, duplicate item rule and new Mega permissions | [Official M-D notice](https://news.pokemon-home.com/en/page/878.html) and [official item list](https://web-view.app.pokemonchampions.jp/battle/pages/events/rs179440087330payxlf/en/item.html). |
| Roster and battle forms | [Official eligibility page](https://web-view.app.pokemonchampions.jp/battle/pages/events/rs179440087330payxlf/en/pokemon.html), with [Bulbapedia’s regulation list](https://bulbapedia.bulbagarden.net/wiki/Regulation_Set_M-D) as a text-readable roster reference. Explicitly mapped region, alternate and Mega forms. |
| Types, stats and learnsets | [PokeChamp species directory](https://www.pokechamp.gg/database/pokemon) and individual Champions species profiles. Its table gives untrained level-50 stats. Subtract 75 HP and 20 for each other stat to recover intrinsic base values. Across the 320 identically named forms also present in [PchamDB](https://pchamdb.com/en/pokemon/), all six recovered stats matched. Use numbers from the current form. |
| Abilities and move names | [PokeChamp abilities](https://www.pokechamp.gg/database/abilities), [moves](https://www.pokechamp.gg/database/moves), species profiles and PchamDB. Factual names are bundled. No commentary, usage data, suggested sets or damage estimates were copied. |
| Patch reconciliation | [Nintendo update history](https://www.nintendo.com/en-gb/Support/Purchases-Subscriptions/Games/How-to-Update-Pokemon-Champions-3079895.html). Added the explicit 1.3.0 learnset changes, including Psych Up and Slack Off, and excluded withdrawn 1.2.0 moves on Politoed and Archaludon. |
| Form IDs and artwork | [PokéAPI IDs](https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/pokemon.csv) and [PokéAPI sprites](https://github.com/PokeAPI/sprites). Artwork is linked, including Mega Baxcalibur at image ID 10325. Item sprite and artwork coverage can vary upstream. |

## Interpretation and rights

Official regulation dates and item names have primary-source support. Species profiles and learnsets are community transcriptions with patch corrections. No item-use frequency, tournament sample size, rank prevalence or battle win rate is available in this snapshot. The data is versioned, with no silent live refresh. Legality disagreements should be checked in the current game. A Mega's listed ability describes the active Mega form. A starting team may have a different base ability. Storage and battle calculations must preserve that distinction.

Pokémon names, designs and underlying art are owned by The Pokémon Company, Nintendo, Creatures and GAME FREAK. This is an unofficial fan tool. PokéAPI hosts the community sprite collection. No ownership, affiliation, blanket commercial license or redistribution rights to Pokémon artwork are claimed. API lookups and asset requests require no paid keys.

## Maintenance

Update the official regulation metadata and held item table first, review the current Nintendo patch, then refresh species profiles by form. Reconcile names against National Pokédex and form IDs, and compare base stats against a second source. Keep research data separate from the calculation kernel. Run the catalog tests after updates. Review moved or missing image URLs separately because art is external.

