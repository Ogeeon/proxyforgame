# Production calculator vs. OGame — known numeric differences

Findings from comparing the Production calculator (one-planet tab) against a live
OGame resource-settings page, 2026-07-21 (Human) and 2026-07-22 (Rock'tal).

## Reference case A — Human

Human life form, planet position 10, max temperature 41, universe speed 8,
Discoverer, alliance class "Traders", energy tech 15, plasma tech 9.

Buildings: Metal Mine 26, Crystal Mine 28, Deuterium Synthesizer 31, Solar Plant 30,
Fusion Reactor 15, 304 solar satellites, 0 crawlers.
Life form: level 2.19; Research Centre 13, Academy of Sciences 12,
Neuro-Calibration Centre 10, High Energy Smelting 3, Food Silo 18,
Fusion-Powered Production 6, Skyscraper 16, Biotech Lab 6, Metropolis 5,
Planetary Shield 1.
Life form research bonuses entered: metal 4.17 %, crystal 3.35 %, deuterium 4.59 %,
energy 1.02 %, crawlers 0 %.

Mine output matched exactly (87 012 / 64 606 / 60 740), so every difference below is
in a bonus row, not in the base production formula.

## Reference case B — Rock'tal

Same account, different planet: Rock'tal life form, level 0, universe speed 8,
Discoverer, alliance class "Traders", energy tech 15, plasma tech 9.

Buildings: Metal Mine 26, Crystal Mine 26, Deuterium Synthesizer 29, Solar Plant 30,
Fusion Reactor 15, 343 solar satellites, 0 crawlers.
Life form: Rune Technologium 6, Rune Forge 12, Oriktorium 7, Magma Forge 4,
Disruption Chamber 8, Megalith 6, Crystal Refinery 6, Deuterium Synthesiser 3,
Mineral Research Centre 5, Advanced Recycling Plant 1.
Life form research bonuses entered: metal 4.18 %, crystal 3.35 %, deuterium 4.59 %,
energy 1.02 %.

Mine output again matched exactly (91 474 / 49 579 / 48 873). This case is what
surfaced section 4 below.

## Reference cases C and D — Mechas and Kaelesh

Same account, two more planets, captured 2026-07-22. Both are notable because their
12th life form building is at **level 2**, which is what settled section 3.

* **Mechas**, position 10, universe speed 8, energy tech 15, plasma tech 9.
  Metal Mine 26, Crystal Mine 27, Deuterium Synthesizer 29, Solar Plant 27,
  Fusion Reactor 15, 194 satellites. Life form: Robotics Research Centre 5,
  Update Network 12, Quantum Computer Centre 9, Automatised Assembly Centre 3,
  High-Performance Transformer 4, Microchip Assembly Line 13,
  Production Assembly Hall 9, High-Performance Synthesiser 3,
  Chip Mass Production 5, Nano Repair Bots 2.
* **Kaelesh**, position 8, universe speed 8, energy tech 15, plasma tech 9.
  Metal Mine 26, Crystal Mine 26, Deuterium Synthesizer 30, Solar Plant 29,
  Fusion Reactor 13, 315 satellites. Life form: Vortex Chamber 5,
  Halls of Realisation 12, Forum of Transcendence 6, Antimatter Convector 10,
  Cloning Laboratory 7, Chrysalis Accelerator 12, Bio Modifier 6,
  Psionic Modulator 3, Ship Manufacturing Hall 5, Supra Refractor 2.

All 20 life form buildings matched `floor(base × level × coeff^level)` exactly, and the
summed consumption matched OGame's own total to the unit (21 572 and 23 835).

## 1. Life form tech bonus was counted twice — FIXED

| Resource | OGame | Calculator (before fix) |
|---|---|---|
| Metal | 3 634 | 3 799 |
| Crystal | 2 164 | 2 266 |
| Deuterium | 2 791 | 2 919 |
| Energy | 271 | 283 |

All four rows were off by the same factor, 1.0469, which is exactly the calculator's
`lfTechMult`:

* life form level 2.19 → +2.19 %
* Metropolis level 5 → `lfBonus[1011].tech = [0.5, 1, 1]` → 0.5 × 5 = +2.5 %

`calculateProduction` multiplied the percentages entered on the LifeForms panel by
that factor. Dividing OGame's own numbers by the mine output shows the entered
percentages are already the final ones:

| | entered | OGame effective |
|---|---|---|
| Metal | 4.17 % | 3634 / 87012 = 4.176 % |
| Crystal | 3.35 % | 2164 / 64606 = 3.3495 % |
| Deuterium | 4.59 % | 2791 / 60740 = 4.595 % |
| Energy | 1.02 % | 271 / 26522 = 1.0218 % |

The percentages OGame shows on the life form research panel already include the
technology bonus, so applying `lfTechMult` on top double-counted it.

**Fix:** the research percentages are used as entered (`production-core.js`). The
technology bonus is still collected in `lfBuildingEffects` — it is what OGame's own
panel applies to the displayed percentages — but the calculator no longer re-applies
it.

Side effect: the technology bonus no longer changes production at all. The *Lifeform
level* input existed only to feed it, so the field was removed from the UI along with
its stored value (planet slot 37 of `aPS`), its validation case and its tests — the
version had not shipped yet, so no storage migration was needed. The `tech` kind was
dropped from `$lfBuildingBonus` and from `lfBuildingEffects` as well: Metropolis, Chip
Mass Production and High-Performance Transformer keep their rows and their energy draw,
but the technology bonus is no longer modelled anywhere.

Two Playwright tests that asserted the old amplification were inverted to assert the
bonus stays put; the three tests covering the removed field were dropped.

Residual difference in the reference case: metal 3 628 vs. 3 634 and deuterium 2 788 vs.
2 791, purely because the entered percentages were truncated to two decimals (4.17
instead of 4.176, 4.59 instead of 4.595). Crystal and energy match exactly.

**Confirmed by case C.** Case A had a technology bonus of only 4.69 %, all but 2.19 of
it from a single Metropolis. The Mechas planet has two technology-bonus buildings —
High-Performance Transformer 4 (+1.2 %) and Chip Mass Production 5 (+2.0 %), i.e.
+3.2 % — and OGame's metal row is 3 637, exactly 4.18 % of the 87 012 mine output. With
the multiplier it would have been 3 753. The implied percentages are stable across all
four planets (4.180 / 3.352 / 4.599 / 1.0220), as expected for account-wide research.

## 2. OGame floors bonus rows and forms its totals from the unrounded amounts — FIXED

The first finding was a floor-vs-round mismatch in the bonus rows; four further captures
(2026-11-21, issue #87) showed that the totals follow a different rule from the rows, and
settled which base the bonuses use.

### The rows

Every bonus row is the amount **rounded down**:

| Row | OGame | Calculator (before) | Exact value |
|---|---|---|---|
| High Energy Smelting (metal) | 3 915 | 3 916 | 87012 × 4.5 % = 3915.54 |
| Fusion-Powered Production (crystal) | 5 814 | 5 815 | 64606 × 9 % = 5814.54 |
| Plasma technology (crystal) | 3 837 | 3 838 | 64606 × 5.94 % = 3837.6 |
| Plasma technology (deuterium) | 1 803 | 1 804 | 60740 × 2.97 % = 1803.98 |
| Alliance class (metal) | 4 350 | 4 351 | 87012 × 5 % = 4350.6 |
| Metal booster +30 % | 34 302 | 34 303 | 114342 × 30 % = 34302.6 |
| Geologist | 10 876 | 10 877 | 108765 × 10 % = 10876.5 |
| Collector class (energy) | 1 782 | 1 783 | 17825 × 10 % = 1782.5 |
| Crawlers (crystal), 87 at 150 % | 2 120 | 2 121 | 54173 × 3.915 % = 2120.9 |

The same holds for plasma, boosters, Geologist, Engineer, the commanding staff, the
Collector and alliance class, the life form tech bonus, the life form buildings and the
crawlers: five captures, 21 planets and some 900 cells, floor in every one where floor and round differ.

### The base of a bonus is the mine's rounded-down output

A mine makes `floor(basePR × speed)` at 100 % production; every bonus row is that whole
number times its percentage (plasma 1 % / 0.66 % / 0.33 % per level, booster 10 % per step,
Geologist and Engineer 10 %, the commanding staff 2 %, the class 25 % and the alliance class
5 %, the crawlers `count × 0.0002 × multiplier × percent`). The test is a planet at 100 %
production, where the unrounded mine output is known exactly: Ogeeon's Gamma, hourly metal
178 948, rounded mine as the base 178 948.6, unrounded as the base 178 950.2.

### With an energy deficit the mine is scaled as a whole number

The energy coefficient and the mine's own percentage scale the **rounded** output, and the
result is rounded down again: Zeta's metal mine makes 92 961.78 at 100 %, `92961 × 0.78224
= 72717.8`, the game shows 72 717 (scaling the unrounded figure gives 72 718). Bonuses of a
mine at less than 100 % are taken from that scaled output.

### The totals

The totals — production per hour, the energy produced, the energy used — are **not** the
sum of the displayed rows. They are the floor of the sum of the unrounded amounts:

```
Mechas, energy produced:  19 638 (base) + 1 963.8 (Engineer) + 392.76 (staff)
   + 981.9 (Traders) + 200.7 (life form) + 785.52 (Transformer) = 23 962.68  ->  23 962
   the rows as shown add up to 23 959
```

The per-day and per-week figures multiply the unrounded hourly amount (Cradle metal:
hourly 34 611, daily 830 675, not 24 × 34 611). The production coefficient is the unrounded
energy produced over the unrounded energy used, which is what makes the mine rows of a
planet with an energy deficit land on the game's numbers (Epsilon: 80 220 against 80 214
with the sums of the shown rows). The page shows the coefficient rounded down to a whole
percent.

### Floating point

A product such as `0.29 * 100` is `28.999999999999996`, and the crawler draw
`76 × (1 + 0.4 × 2) × 50` is `6839.999999999999` although the game shows 6 840 (`1.4 − 1` is
`0.3999999999999999`). Every floor goes through `floorExact` (`ogame-production.js`), which
adds a tolerance of 1e-9 first; the amounts are whole numbers times percentages with at most
four decimals, so no real fraction is that close to a whole number.

### What changed in the code

* `ogame-production.js`: `getProductionRateExact` returns the unrounded rows,
  `getProductionRateSplit` the rounded-down ones, `getProductionRate` the floored sum.
* `production-core.js`: `calculateProduction` shows every row rounded down and keeps the
  unrounded amounts for the totals, the energy and the coefficient.
* The costs, graviton and terraformer calculators read the production through the same
  functions, so their hourly figures follow the game too (a few units out of 100 000).
* `planetEnergy` — the graviton and terraformer planet model — now follows the same two
  rules: every bonus row is floored, and the total is the floor of the exact sum, not the
  sum of the rounded rows. It had kept the old round-each-bonus model, which let
  `satellitesForEnergy` accept a satellite count whose in-game energy sits 1–2 below the
  requirement: the user builds the recommended satellites and the game still reads the
  graviton lab as unaffordable. A seeded sweep of the shipped core lands in that gap in
  47 of 200 000 random parameter sets (~1 in 4 300).

### Not covered by a capture

The life form tech bonus on **crawlers** (Ion Crystal Modules) — the crawler part of the row
is taken from the shown crawler row; no account had a crawler bonus from research. The
amplified Collector class bonus of section 6 was captured with the research at 0. The
50 % crawler ceiling was not reached. Whether the crawler row is scaled on a deficit planet
is not confirmed either (no capture has crawlers and a deficit together).

### The draw of a consumer on a deficit planet — FIXED (#89)

On a planet whose energy production is below its draw, the game shows the draw of **every**
consumer scaled by the production factor:

```
shown = floor( floor(draw at 100 %) × production factor × (1 − Disruption Chamber) )
```

with the factor unrounded (`energy produced / energy used`). It held on all 33 cells of
three Rock'tal deficit planets (factors 0.89, 0.78 and 0.66). Two details were pinned by
single rows: the draw is floored **before** the reduction (Mineral Research Centre 5 with
−4 %: 2 227 × 0.96 = 2 137, the game shows 2 137, not 2 138), and the reduction is **not**
floored before the factor (Deuterium Synthesiser 1: 90 × 0.895017 × 0.965 = 77.7 → 77).
The planet's total draw and the factor stay unscaled. `calculateProduction` returns the
shown draws of the three mines and of every life form building as its last element
(`scaleConsumerRows`); a building that also produces energy shows the net of its gain and
the scaled draw. Crawlers are left as they were.

## 3. Level-1 buildings draw base energy, without the growth coefficient — FIXED

The energy formula `floor(base × level × coeff^level)` (`lfBuildingEnergy`) matches
OGame for every building at level 2 or above:

| Building | Level | Formula | OGame |
|---|---|---|---|
| Research Centre | 13 | 10 × 13 × 1.08^13 = 353.5 | 353 |
| Academy of Sciences | 12 | 15 × 12 × 1.25^12 = 2619.3 | 2619 |
| Neuro-Calibration Centre | 10 | 30 × 10 × 1.25^10 = 2794.0 | 2793 |
| High Energy Smelting | 3 | 40 × 3 × 1.1^3 = 159.7 | 159 |
| Fusion-Powered Production | 6 | 80 × 6 × 1.1^6 = 850.3 | 850 |
| Skyscraper | 16 | 50 × 16 × 1.02^16 = 1098.2 | 1098 |
| Biotech Lab | 6 | 60 × 6 × 1.03^6 = 429.9 | 429 |
| Metropolis | 5 | 90 × 5 × 1.05^5 = 574.3 | 574 |
| Rune Technologium | 6 | 15 × 6 × 1.1^6 = 159.4 | 159 |
| Rune Forge | 12 | 20 × 12 × 1.35^12 = 8794.6 | 8794 |
| Oriktorium | 7 | 60 × 7 × 1.3^7 = 2635.5 | 2635 |
| Magma Forge | 4 | 40 × 4 × 1.1^4 = 234.2 | 234 |
| Megalith | 6 | 80 × 6 × 1.3^6 = 2316.9 | 2316 |
| Crystal Refinery | 6 | 90 × 6 × 1.1^6 = 956.6 | 956 |
| Deuterium Synthesiser | 3 | 90 × 3 × 1.1^3 = 359.4 | 359 |
| Mineral Research Centre | 5 | 120 × 5 × 1.3^5 = 2227.8 | 2227 |
| Planetary Shield | **3** | 100 × 3 × 1.02^3 = 318.4 | 318 |
| Robotics Research Centre | 5 | 13 × 5 × 1.08^5 = 95.5 | 95 |
| Update Network | 12 | 10 × 12 × 1.2^12 = 1069.9 | 1069 |
| Quantum Computer Centre | 9 | 40 × 9 × 1.2^9 = 1857.5 | 1857 |
| Automatised Assembly Centre | 3 | no energy | 0 |
| High-Performance Transformer | 4 | 40 × 4 × 1.05^4 = 194.5 | 194 |
| Microchip Assembly Line | 13 | 40 × 13 × 1.01^13 = 591.8 | 591 |
| Production Assembly Hall | 9 | 80 × 9 × 1.04^9 = 1024.8 | 1024 |
| High-Performance Synthesiser | 3 | 60 × 3 × 1.1^3 = 239.6 | 239 |
| Chip Mass Production | 5 | 70 × 5 × 1.05^5 = 446.7 | 446 |
| **Nano Repair Bots** | **2** | 100 × 2 × 1.05^2 = 220.5 | **220** |
| Vortex Chamber | 5 | 10 × 5 × 1.08^5 = 73.5 | 73 |
| Halls of Realisation | 12 | 15 × 12 × 1.3^12 = 4193.7 | 4193 |
| Forum of Transcendence | 6 | 30 × 6 × 1.3^6 = 868.8 | 868 |
| Antimatter Convector | 10 | no energy | 0 |
| Cloning Laboratory | 7 | no energy | 0 |
| Chrysalis Accelerator | 12 | 30 × 12 × 1.03^12 = 513.3 | 513 |
| Bio Modifier | 6 | 40 × 6 × 1.02^6 = 270.3 | 270 |
| Psionic Modulator | 3 | 140 × 3 × 1.05^3 = 486.2 | 486 |
| Ship Manufacturing Hall | 5 | 90 × 5 × 1.04^5 = 547.5 | 547 |
| **Supra Refractor** | **2** | 100 × 2 × 1.05^2 = 220.5 | **220** |

(The Rock'tal figures are the pre-reduction values; see section 4 — OGame displays
them multiplied by 0.96.)

The formula is also confirmed by
[sidian.app/s/ogame-wiki/lifeforms/formulas](https://sidian.app/s/ogame-wiki/lifeforms/formulas).

Every level-1 observation we have, however, comes out at exactly the base energy, with
no growth coefficient applied:

| Building | Level | Formula | OGame |
|---|---|---|---|
| **Planetary Shield** | **1** | 100 × 1 × 1.02 = 102 | **100** |
| **Advanced Recycling Plant** | **1** | 100 × 1 × 1.1 = 110 | **100** (96 after −4 %) |
| **Robotics Research Centre** | **1** | 13 × 1 × 1.08 = 14.04 | **13** (on four planets, 2026-11-21) |
| **Deuterium Synthesiser** | **1** | 90 × 1 × 1.1 = 99 | **87** after −3 %, at 100 % production (90 × 0.97 = 87.3; the formula would give 96) |

The first two buildings share a base of 100, which left room for a coincidence; the
Robotics Research Centre (base 13, coefficient 1.08) and the Deuterium Synthesiser
(base 90, coefficient 1.1) do not. Four buildings, four different base/coefficient
pairs, all landing on the base — so this is not rounding noise. OGame simply does not
apply the coefficient at level 1:

```
f(1) = base
f(L) = floor(base × L × coeff^L)   for L >= 2
```

**Retracted:** an earlier revision of this document concluded that the energy
coefficient of the *12th building of each race* was wrong and should be `1.0`. That is
dead twice over:

| Observation | formula | coeff = 1.0 | exponent L−1 | OGame |
|---|---|---|---|---|
| Planetary Shield 3 | **318** | 300 | 312 | **318** |
| Nano Repair Bots 2 | **220** | 200 | 210 | **220** |
| Supra Refractor 2 | **220** | 200 | 210 | **220** |

The same building slot obeys the standard formula at levels 2 and 3, so
`lf-techdata.inc.php` is correct — do not change it. What is special is the *level*, not
the building.

**Fix:** `lfBuildingEnergy` (`production-core.js`) returns the base at level 1 and the
formula from level 2 (issue #88). A level-1 building used to over-draw by
`base × (coeff − 1)`, which is small on one planet but shifts the production factor of
an energy-short planet: on Epsilon the level-1 Deuterium Synthesiser made the
factor 0.8948 against the game's 0.8950, 19 metal on the mine row.

One prediction is still untested: a level-1 Rune Forge (base 20, coeff 1.35) should draw
20, where the formula says 27. It does not block the rule.

## 4. Disruption Chamber energy-consumption reduction was not shown per row — FIXED

Disruption Chamber (`production.php:52`) has two effects: `enP` +1.5 %/level on energy
production and `enR` −0.5 %/level on energy consumption. At level 8 that is +12 % and
−4 %.

The production part is displayed correctly — the building's own row shows 3 241
(OGame 3 240) = 12 % of the 27 006 base output (Solar Plant 10 469 + Fusion Reactor
6 933 + 343 satellites 9 604).

The consumption part used to be applied to the total only — `production-core.js`
multiplied `totalEnergyUsed` after the rows were already built — so every consumer row
in the table showed its unreduced draw. OGame reduces each row instead:

| Row | Calculator | × 0.96 | OGame |
|---|---|---|---|
| Metal Mine 26 | 3 098 | 2974.08 | 2 974 |
| Crystal Mine 26 | 3 098 | 2974.08 | 2 974 |
| Deuterium Synthesizer 29 | 9 200 | 8832.00 | 8 832 |
| Rune Technologium 6 | 159 | 152.64 | 152 |
| Rune Forge 12 | 8 794 | 8442.24 | 8 442 |
| Oriktorium 7 | 2 635 | 2529.60 | 2 529 |
| Magma Forge 4 | 234 | 224.64 | 224 |
| Megalith 6 | 2 316 | 2223.36 | 2 223 |
| Crystal Refinery 6 | 956 | 917.76 | 917 |
| Deuterium Synthesiser 3 | 359 | 344.64 | 344 |
| Mineral Research Centre 5 | 2 227 | 2137.92 | 2 137 |
| Advanced Recycling Plant 1 | 110 | 105.60 | 96 (see section 3) |

Ten of eleven match exactly under `floor` — the maths was already right, only the
presentation differed. The eleventh is the section 3 level-1 case.

**Fix:** when `enR > 0`, `calculateProduction` now also floors each consumer row by the
same factor — the three mine rows, the crawler row and every life form building row.
`totalEnergyUsed` keeps being derived from the unreduced sum, so the production
coefficient and the totals are untouched, and the rows can add up to slightly less than
the total. That mismatch is not a defect: OGame does exactly the same (its rows sum to
31 844 against a stated total of 31 849).

Energy totals confirm both readings:

* Calculator: produced 31 872, used floor(33 186 × 0.96) = 31 858 → balance **14**,
  which is what the total row shows.
* OGame: 31 849 used / 31 873 produced → balance **24**.
* The 10-unit gap is entirely the Advanced Recycling Plant (10 × 0.96 ≈ 9.6). With
  section 3 fixed the calculator lands on floor(33 176 × 0.96) = 31 848 and the same
  balance of 24.

## 5. Where a building's energy-production bonus is displayed — FIXED in the game

The calculator always shows a life form building's `enP` gain in the building's own
row, net of that building's own draw. In July OGame did that only when the building drew
no energy at all; for a building that both produces and consumes it showed the draw and
folded the production bonus into the Lifeform Tech Bonus row. Captured again on
2026-11-21 (s1-en, Mechas planet, energy base 19 638), the game now shows the net in the
building's own row, exactly as the calculator does:

| Row | July | 2026-11-21 |
|---|---|---|
| High-Performance Transformer 4 (`enP` +4 %, draws 194) | 194 (its draw) | **591** = floor(19 638 × 0.04 = 785.5) − 194 |
| Lifeform Tech Bonus, energy | 986 = (1.022 + 4) % of 19 638 | **200** = 1.022 % of 19 638 |

Case B (Rock'tal, Disruption Chamber 8, `enP` +12 %, draws 0) was always shown in its own
row: 3 240 = 12 % of 27 006. Case D (Kaelesh) has no `enP` building and its Lifeform Tech
Bonus energy is 230 = 1.022 % of 22 507, which pins the research percentage independently.

Totals are unaffected — this is purely which row the number lands in.

## 6. The Collector class bonus is taken as the game's panel prints it — FIXED

Section 1 removed the technology-bonus multiplier because the percentages on OGame's
life form research panel already include it. The character-class panel turned out to
work the same way — its "Total" is already amplified too — but that was measured only
later, and the first fix here went the other way.

Reference case E — Rock'tal, universe speed 8, plasma 16, all officers, Collector +
Traders, max temperature −17, position 11, Metal Mine 42 / Crystal Mine 34 /
Deuterium Synthesizer 36 / Solar Plant 25, 6 567 satellites, 985 crawlers at 150 %.
Rock'tal Collector Enhancement level 1 → 0.2 % raw research value. Entering 0.2 left
the Class and Crawler rows below OGame's by more than the ±1 of section 2:

| Row | OGame | 0.2 % entered | 0.2086 % entered |
|---|---|---|---|
| Class (metal) | 138 292 | 138 281 | 138 292 |
| Class (crystal) | 34 817 | 34 814 | 34 817 |
| Class (deuterium) | 33 633 | 33 631 | 33 634 |
| Class (energy) | 13 704 | 13 703 | 13 704 |
| Crawler (metal) | 244 852 | 244 845 | 244 852 |
| Crawler (crystal) | 61 645 | 61 644 | 61 645 |
| Crawler (deuterium) | 59 549 | 59 548 | 59 550 |

The two deuterium rows keep their +1 for the reason in section 2 — OGame floors, the
calculator rounds — but every other row lands exactly on OGame's number.

0.2086 = 0.2 × 1.043, and 4.3 % is this account's life form technology bonus. It is
the only value in [0, 12 %] that makes every floored cell match *and* leaves the three
research percentages (54.6115 / 44.6821 / 55.1123 entered, i.e. 52.36 / 42.84 / 52.84
raw) decomposable into the 0.02 %-per-level steps the researches actually grow by.
4.3 % is also exactly life form experience level 43 at the 0.1 %/level rate that
replaced the original 1 %/level in the December 2022 Artefacts Update.

**First fix (507d350, 2026-08-02):** took the premise above — the class panel shows
the *raw* research value — at face value: it brought the *Lifeform level* input back
as a plain experience level (0–100), next to the class bonus on the LifeForms tab,
and had `collectorClassBonusPct()` in `production-core.js` multiply the entered class
bonus by `1 + level × 0.001`, feeding the result to the four consumers (mines,
satellites, the energy balance and crawlers).

**Corrected (9c4ebb2, 2026-09-27):** screenshots of a German player's life form panel
settled the premise — the panel's "Total" *is* the amplification itself, already
carrying the technology bonus: every bonus line listed under a class is the base
value times 1 + Total/100. The 0.2086 % that matched case E is therefore what the
game prints, not something the calculator has to derive. The *Lifeform level* input
is gone again (with `lfExpLevel`, `lfKaeleshLevel` and `lfRocktalLevel`), and the
class-bonus field takes the panel value verbatim: the hint beside it names the game
figure it wants — "Total", row "Collector" in the table of life form bonuses.
`collectorClassBonusPct()` now returns the entered percent unchanged and feeds it to
the same four consumers; a player who enters what the game shows is correct at once,
so nothing had to be migrated in the cookies. Nothing else is amplified: the research
and building percentages stay exactly as entered, so section 1 still holds. Test
anchor: `unit-tests/production-core.test.js:223-230`.

## 7. Crawler energy consumption was not reduced by the lf-crawler-bonus research — FIXED

The percentage entered in the "Crawlers boost" field (`lf-crawler-bonus`) comes from the Human
life form research **Ion Crystal Modules**, which — per its OGame description and forum
discussion of the technology (players reporting the production side capped at the 50 % crawler
ceiling while the energy side kept scaling) — gives the *same* percentage on two effects at once:
extra crawler production **and** reduced crawler energy consumption. The calculator only applied
the percentage to production (`applyLfTechProductionBonus`); `computeCrawlersEnergyConsumption`
ignored it entirely.

**Fix:** `computeCrawlersEnergyConsumption` (`production-core.js`) now scales the raw crawler
energy draw by `1 - lfCrawlerBonus / 100` (capped at 100 %, same pattern as `enR` in section 6)
before it is added to `totalEnergyUsed` — so, like in OGame, a lower crawler energy draw also
raises the planet-wide production coefficient, not just the crawler row. It stacks with the
Disruption Chamber's `enR` reduction (applied afterwards in `applyLfEnergyReduction`), which is
an independent, building-side source.

Unlike every other section in this file, this one is **not** confirmed against a live-account
reconciliation: every reference case above (A, B, C, D, E) was captured with a 0 % crawler bonus,
so the energy side of this mechanic was never exercised in the numbers matched here. Re-verify
against a live account with a non-zero crawler bonus and non-zero crawlers if one becomes
available.

## 8. Crawler production bonus was not capped at 50 % — FIXED

`applyCrawlerProductionBonus` (`production-core.js`) computed the crawler bonus
purely linearly:

```
bonus = round(mineProduction × crawlerCount × 0.0002 × crMult × crawlerPercent/100)
```

OGame caps the total crawler bonus at **50 % of each mine's base production**. The
ceiling is flat — neither the crawler count nor the 150 % overload raises it;
overload only reaches it faster (and doubles the energy draw). Sources: the OGame
Wiki Crawler / Collector pages and the community formula write-ups, e.g. *"the
collector class limit is obtained with a total of 126 levels of mines, after which
additional crawlers provide no benefit even at 150 % overload"* — 126 is exactly
where `floor(8.8 × sum) × 0.0002 × 1.5 × 1.5 = 0.5` for a Collector with a
Geologist at 150 %.

When the linear bonus exceeds 50 %, the calculator over-stated production. In
practice this needs either a Collector at 150 % overload with a high mine sum
(≈ 126 levels with a Geologist, ≈ 208 without), or — without the class — a mine sum
above ~312.

**Fix:** the per-crawler factor is now `Math.min(rawFactor, 0.5)` before it is
multiplied by the mine row. The cap tracks `results[i][x]` (mine production already
scaled by the energy coefficient), matching how OGame scales both the bonus and its
ceiling. The Ion Crystal Modules production add-on (`applyLfTechProductionBonus`,
row 15) is unchanged: it is computed from the already-capped crawler row, which
matches the player reports quoted in section 7 (*"the production side capped at the
50 % crawler ceiling"*).

Like section 7, this is **not** confirmed against a live-account reconciliation:
every reference case above (A–E) had a crawler bonus below 50 % (case E ≈ 44 %), so
the ceiling was never exercised in the numbers matched here.

### Crawler *count* limit (8 / 8.8 per mine level) — no change needed

Checked while fixing the above. `maxCrawlers` (`production-orchestration.js`) uses
`8` per summed mine level, `8.8` with a Geologist (Geologist = +10 % working
crawlers). Both match the Wiki and forum worked examples (mine sum 120 → 960, or
1 056 with a Geologist). The Collector class *"can operate additional crawlers
beyond the normal class limit"* per Gameforge's own page, but no open source gives
a number, and once the 50 % ceiling exists any crawlers past the count limit are
irrelevant anyway. Case E (a Collector account with all officers, mine sum 112,
exactly `floor(8.8 × 112) = 985` crawlers, rows matching the game) indicates the
count limit is not doubled for a Collector — or the effect is negligible. Left as
is; revisit only with a live Collector measurement above `8.8 × sum` crawlers whose
bonus is still under 50 %.

## Note on OGame's own totals

OGame floors every displayed row but sums the *unrounded* values, so its total can
exceed the sum of the rows it shows. Example from case C: the metal rows read
280 + 87 012 + 7 831 + 4 350 + 3 637 = 103 110, while the total row says 103 111.
Do not treat a 1-unit gap between a total and its rows as a defect.

Note also that the calculator's total energy column shows the balance while OGame shows
`used / produced`. That is a display convention, not a defect.
