# Campaign balance candidate (0.33.30)

Compared with published 0.33.29, tree `68d34f9b684a23daac981287d0c22e97eeb2a797`. This candidate deliberately does not bump the version or regenerate the web manifest; the integrated release build does that once all changes are accepted.

## Opening ownership

A new main Story encounter on 27 curated faction/mission pairs assigns one existing, connected peripheral village to its adjacent opposing realm. This happens after the authored map and road graph are built. No site positions, castle/tower roles, objective deadlines, roads, starting wallet, optional encounters or old in-progress saves are modified. The player's existing castle and mage towers are preserved. In the baseline, 181 of 192 layouts have one castle for each side, five have one player castle and two enemy castles, and six compact layouts start with a tower only; handing the only player castle to an opponent would break the requested viable opening rather than add an existing opposing settlement.

| Realm | Mission (1-based) |
|---|---|
| Kingdom of Dawn | 12, 23 |
| Frostveil Elves | 6, 12, 23 |
| Desert Scorpions | 3, 4, 6, 10, 12, 15, 21, 23 |
| The Forsaken | 3, 10, 12, 15, 23 |
| Ironpeak Hold | 3 |
| Tideborn Court | 10, 23 |
| Emberwing Clan | 11, 22, 23 |
| Astral Order | 13, 22, 23 |

Every selected map starts with exactly one fewer player-held village and one more hostile-held village. Before/after across the complete 192 layouts, all coordinates, road points and links, castle and tower roles, opening wallet, home indices and medal deadlines match the published baseline. Existing single-site compact encounters, tutorial/opening encounters, optional missions, home territories that would lose their lore majority, disconnected donor candidates, and failing play probes are kept intact. Candidate selection was tested with first and second eligible edge villages; every final pair passed the alternative-seed Normal and Hard probe. This is intentionally conservative rather than uniformly cutting player resources on difficult maps.

## Game AI and unit tuning

- Story AI on Normal and above (from mission 3) can use an already purchased, whole company instead of waiting at an empty keep. An urgent response prefers available, connected friendly sites and avoids taking a company from a threatened donor. No new resource grant, cooldown/frequency change, hidden unit bonus or map edit; Easy, tutorial, opening missions and Custom Battle retain existing behavior. The AI-only road-policy sampler kept 146/192 wins and 99 rather than 98 three-star results for the same test player.
- Audit covered 92 actual native/guild company profiles (all eight factions, including the support and siege roles at their minimum allowed training tiers). Guild skirmisher/newt/Lizardfolk role 4 had unusually high cost-normalized ranged output *and* durability. Price 120→140 coins per seven-member company; median attack per coin 0.3015→0.259, median HP per coin 1.1085→0.950. Both player and opponent purchase paths charge 140, no unit stats or group size changed for this role.
- Ironpeak Axeman attack 2→2.1, preserving HP 14, range 16, pace 29 and demolition specialization. A larger pace change caused previously winning probe regressions and was rejected. Tideborn Shellguard attack 5→5.3, retaining HP 33, range 19 and pace 21. Native prices, other stats, attack cadence and instantaneous squad recruitment remain unchanged. Saved soldiers keep their serialized stats; new recruits use the revised values.

## Evidence and limits

The headless deterministic game probes use the existing production map, unit, recruitment, construction, clock and battle logic. They intentionally omit full browser rendering, forest placement and audio, and are not a benchmark of actual human win rates.

- Published baseline, `road` policy, Normal, seed 0, all 192 main missions: 146 wins, 98 wins with 3 stars. Curated candidate: 153 wins, 103 wins with 3 stars, with no former winning case losing/ timing out under this same probe. A full pass on the final candidate with 29 provisional transfers was followed by exact retests of the two removed transfer cases; those are the only two altered cases in the result comparison.
- All 27 final transfers also won in Normal and Hard under a different seed and economy-oriented probe. 22 Normal and 20 Hard results earned 3 stars under that second probe; two additional Hard cases earned 3 stars with different seeds/route policy. Previously difficult encounters without evidence of viable revised ownership remained unchanged. This does not claim that every possible strategy or map is three-star capable.
- Actual Chromium browser, separately generated test-only DLC entitlement, no customer payments, no personal save access: Ice mission 6 on Normal 3★ (197 s), Forsaken mission 3 on Hard 3★ (87 s), Ironpeak mission 3 on Normal 3★ (177 s). Previous ownership (5 player sites) restored exactly from old battle save; new battle ownership (4) also survived save/reload. No browser page errors observed.
- `npm test`: 256/256 PASS. `node tests/frontiers.cjs`: 192 layouts. `node tests/roads.cjs`: 256/256 arrivals, no outside, missing, under, stuck or bad samples. The full integration must still rerun tests, current manifest, Chromium/WebKit, Windows and applicable release checks before publication. No physical mobile or installed Windows test was run for this isolated patch.

Reproduce the headless diagnostics:

```
node tests/wilds-balance-audit.cjs --root=/path/to/published-029 --road --all
node tests/wilds-balance-audit.cjs --road --all
node tests/wilds-balance-audit.cjs --layouts
node tests/wilds-balance-audit.cjs --profiles
node tests/wilds-balance-audit.cjs --hard --economy --seed=1 --faction=3 --mission=3
npm test
node tests/frontiers.cjs
node tests/roads.cjs
CHROMIUM_PATH=/path/to/chromium python tests/campaign-balance-browser.py
```
