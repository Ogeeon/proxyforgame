# Changelog

All notable changes to ProxyForGame are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
The site is deployed continuously and carries no version numbers, so a release is
identified by its date and by the id of the changelog entry users see in the sidebar.

Bullets marked `<!-- site -->` are the ones published to that in-app changelog:
new calculators and pages, new fields and options, imported game data, changes to
the calculations, visual changes, and fixes to bugs users could hit. Everything
else - refactoring, tooling, tests, docs, wording and translation fixes - stays in
this file only. The exact published Russian text is quoted at the end of each
release section; it is the source of truth for the other eleven translations.

## [Unreleased]

### Added

- SEO: the site answers on one address now - `www.proxyforgame.com` and both `proxyforgame.net`
  names redirect to `https://proxyforgame.com`, and every page tells search engines its single
  canonical address plus all thirteen language versions, so shared links with parameters
  (`?u=1&d=ru` and friends) no longer read as separate copies of the page. Cookies and saved
  profiles live per address: settings kept under `.net` or `www.` do not carry over, and the
  cookie notice appears there once again. <!-- site -->

### Fixed

- LF costs: a row of the "all items - multiple levels" tab whose "from" equals its "to" no
  longer charges a second of build time - it builds nothing, yet its time cell showed the
  one-second minimum of a real build, and the subtotals added those phantom seconds up.

- Profiles: the restore-game-values dialog now names the expedition resource booster with its
  full name and shows its values as percentages on every page - on other calculators the row
  was titled with the raw key `item.expeditionResources` and two bare numbers.

- Expeditions: a shared universe link no longer answers a server error - the page's universe
  data was fetched through a cache host that no longer exists, so naming any live universe
  (`?u=1&d=ru`) crashed the request. The speed and the top player's score now come from the
  game's own API with a local cache; when Gameforge cannot be reached the page simply opens
  with its manual inputs, as it always did for a dead universe. <!-- site -->

## [2026-12-11] - site entry 81

### Added

- LF costs: optional research effects with race and building amplification, category summaries across all three tabs, and the `ogame_lifeform_effects` MCP tool. <!-- site -->

- LF costs: the race levels behind the research amplifier are four permanent fields, one per life form race, with the planet's race marked and a hint explaining that the amplifier comes from the race chosen on the planet, not from the race of a technology. <!-- site -->

- Build: `make mail-move` moves messages of the feedback mailbox between Gmail labels - the
  mutating counterpart of the read-only `make mail`, and the only tool that changes the mailbox.
  Dry-run by default: it prints the exact plan (UIDs, dates, senders, subjects, source and
  destination label) and changes nothing until `--apply`, which an agent may run only on the
  user's explicit approval of that move (CLAUDE.md). Gmail's system folders are refused as
  source and destination, label names are accepted in any language, a missing destination label
  is created, and the IMAP client both mail tools share moved to `scripts/imap-lib.js`.

### Fixed

- Graviton, terraformer: the satellites offered are now the fewest whose energy, rounded down as the
  game rounds it, reaches the requirement; the old model could show a requirement met on a planet the
  game still reads a unit short, and the graviton lab then could not be started after all.

> **RU:** В калькуляторе стоимости ФЖ включается режим «Эффекты исследований»: добавьте исследования ФЖ в таблицы — и увидите бонус каждой технологии, суммарный эффект по категориям и что даст следующий уровень, с учётом усиления планеты. Уровни рас, дающие это усиление, задаются в четырёх отдельных полях; активная на планете раса помечена, а подсказка объясняет: усиление зависит от расы планеты, а не от расы технологии.

## [2026-11-29] - site entry 80

### Added

- Scrap Merchant calculator: out of beta - it joins the sidebar menu, the home page's card grid and the assistants page's list, where until now a visitor found every calculator but this one, reached only by the link handed to its testers. <!-- site -->

### Fixed

- Scrap Merchant: the two MSU rows follow the "full numbers" box like every other figure - they
  used to stay in millions with one decimal however the box was set; shortened, they now take the
  same three-decimal tiers as the resource rows, so a small fleet reads as a plain number instead
  of a rounded `0.2M`.
- Terraformer, Graviton: a target whose satellite need is beyond what a counter can reach no
  longer freezes the tab; it is reported the same way as satellites that yield nothing.

> **RU:** В меню калькуляторов появился новый — «Скупщик лома»: он считает, сколько скупщик заплатит за флот и оборону по вашему курсу — полные затраты, полученные металл, кристалл и дейтерий, итог в МСЕ, потерянные очки и сколько транспортов понадобится, чтобы вывезти полученные ресурсы. Отдельная панель ответит, продать сейчас или дождаться события скупщика: на сколько событийный курс добавит ценности каждому типу кораблей и сколько дейтерия сожгут мирные перелёты флота до этого дня.

## [2026-11-27] - site entry 79

### Added

- All calculators: the up and down arrow keys step the number in a numeric field, the way a native spinbox does - one step per press, Shift by ten and Ctrl by a hundred for the large numbers, integer fields moving by 1 and fractional ones by 0.1. An emptied field starts from its default, and a value stops at the field's minimum and maximum instead of wrapping. Holding the key repeats at the usual system rate; the page no longer scrolls while a field is being stepped. <!-- site -->

### Changed

- Scrap Merchant: pasting the API export no longer fills the ship and defense counts into the fields - the numbers appear as the clickable hints beside them, the way a player profile's planet counts do, and a click puts one in. Everything else the export carries still fills on import: the hyperspace technology, the three drives, the Collector box, the Collector Enhancement and the two cargo bonuses; a count typed by hand survives it.

### Fixed

- All calculators: the tooltip hint icons open on a tap on touch devices and by keyboard Tab - the icons used to be neither tappable nor focusable, so without a mouse a hint stayed out of reach.
- Flight, Expeditions, Scrap Merchant: the game renamed the Fleet page's export field (the old API 2 is now just API); our hints and error messages follow it.

> **RU:** Во всех калькуляторах стрелки ↑ и ↓ меняют число в поле, как обычный спиннер: одно нажатие — один шаг (1 для целых полей, 0,1 для дробных), с Shift шаг умножается на 10, с Ctrl — на 100. Значение останавливается на границах поля, пустое поле начинает от значения по умолчанию, страница при этом не прокручивается.

## [2026-11-23] - site entry 78

### Added

- Expeditions calculator: following the confirmed Orion rollout to all universes, economy speed now always scales resource and ship finds for every player class. The temporary checkbox and the MCP `orionEcoRewards` argument have been removed. Dark Matter remains unaffected. <!-- site -->

### Fixed

- Flight: the General's fuel-discount dropdown gains the 31% and 42% some universes carry alongside the 25%, 36% and 50% it held - among the Russian ones Mars, Nembus and Regulus take 42%. An import of those universes' data used to leave the choice it found, so a General's deuterium was counted with the wrong discount. The universe's own deuterium consumption dropdown needs no new values: all 370 open universes of the game set it between 50% and 100%, and the dropdown already carries every step.
- Flight: a universe figure no dropdown option carries is added to the list on the fly instead of being dropped - both on an import and when the saved settings come back after a reload - so the game's next novel value cannot silently leave a field at its old choice. A figure that reaches the page as float noise (0.7 * 10 arrives as 7.000000000000001) now lands on the integer option it nearly is instead of matching nothing.

> **RU:** В калькулятор экспедиций добавлена галочка «Скорость экономики повышает награды экспедиций» — она учитывает скорость экономики при расчёте находок ресурсов и кораблей для Генерала и Коллекционера, как во вселенных с активным Orion.

## [2026-11-21] - site entry 77

### Added

- Scrap Merchant calculator: what the Scrap Merchant pays for a fleet and a defense. Paste the API 2 export from the Fleet page, or type the counts in on the Fleet and Defenses tabs; set the merchant's rate (1-100%, fractions allowed, 35% on every visit) and see, under the tables, for the fleet and the defense apart and together, the full cost and the return in metal, crystal and deuterium, the total in MSU and the points lost. The small or large cargoes needed to haul the return away head a collapsible panel that holds what their holds take: Hyperspace Technology, a Collector box (the only class that raises these holds; unticked on a fresh page, so the holds start at 5,000 and 25,000), the Collector Enhancement and the life form cargo bonuses of the two ships - filled in by the API 2 import and, with a player profile active, taken from the profile and written back to it. The return is computed per resource and rounded down per unit, deuterium included; missiles take the same rate. With a player profile active, a planet select shows next to every field how many of that unit the chosen planet has - a click copies the number in. A second collapsible panel, "Sell now or wait for the event?", weighs each flying ship type: what the merchant's event rate (81% unless changed) adds to its value in MSU against the deuterium its fleet saves burn until the event (180 days unless changed). The fleet save is a peaceful flight of the whole fleet within a system, between systems or between galaxies, so many steps apart, at a speed step, so many times every so many days, with the three drives (filled in by the API 2 import too) and one fuel discount for the class and life forms - or, with a player profile, the drives bound to the profile and the class, the enhancements, every ship's life form speed and fuel bonus and the universe's fleet speed, deuterium consumption and size taken from it; the fuel is split between the ship types the way the game splits it. A table gives each type its deuterium a day, the number of days waiting pays for, the gain of waiting in MSU and the verdict, the header counts the verdicts, and a line says what following the advice gains over selling everything now; defenses, missiles, satellites and crawlers cost nothing to keep and are left out. The exchange rates are 1 : 1.5 : 3 unless changed. The "full numbers" option, the cargo settings and the sell-or-wait settings are saved; the counts and the rate start over. <!-- site -->
- MCP server: a fourteenth tool, `ogame_scrap`, prices ships, satellites, crawlers, defences and missiles at the Scrap Merchant's rate (35% unless given) with the scrap calculator's own `scrap-core.js`: full cost and return per resource, fleet and defence apart and together, points lost and the cargo ships to haul the return, with their holds - raised by `hyperspaceTechnology`, the Collector's `playerClass`, and `lifeforms.collectorClassBonus` and the two cargo ships' `shipBonuses`, the same arguments `ogame_build_cost` takes. An optional `sellTiming` block adds the calculator's sell-now-or-wait advice per flying ship type - the event rate and days, the fleet save's route, speed, frequency and drives, a fuel discount, the exchange rates and the universe's peaceful fleet speed and deuterium factor; with `playerClass`, `lifeforms.generalClassBonus` and every ship's `shipBonuses` speed and fuel as well - computed with the page's own `scrap-fleetsave.js` and `flight-core.js`; without it the answer is unchanged. `ogame_import_account` now hands each body's defences over for it under `defenses` - an export the Companion trimmed for AI carries none - and `tools/list` grows to just under 59 KB, under a budget raised from 56 to 59 KB; the `lifeforms` description every tool shares was shortened to make room.

### Changed

- All calculators: numbers are written the way the site language writes them, per CLDR, instead of with a dot between the thousands in every language. English groups with a comma (`1,234,567`), Russian, Polish, Portuguese and Slovak with a no-break space, French with a narrow no-break space, and German, Spanish, Italian, Dutch, Turkish and Bosnian keep the dot. A fraction now always takes the language's decimal separator, so a number like `12,345.678` (`12.345,678` in German) no longer reads as `12.345.678`; the compact form follows too (`1,5M` in comma languages, still `1.5M` in English), and so do the trade calculator's exchange rates and the limits under its sliders. Typing is unchanged: a group separator is still never part of a field, and a number copied off the page pastes back whole. Grouping stays three by three in every language. <!-- site -->
- Costs, LF costs, production, queue and scrap calculators: the compact form of a number gains a T tier for trillions. A value from 10¹² on is written as `1T`, `1.234T` (`1,234Т` in Russian) instead of stretching the G figure into `1,000G` or `1,234.567G`; as with M and G the figure is cut, not rounded, to three decimals. There is no tier above it: from 10¹⁵ the T figure simply grows past 999 (`1,234.567T`). Below a million and with "full numbers" ticked nothing changes. <!-- site -->
- Costs, LF costs, queue, production, graviton, terraformer and flight calculators: durations are written in a new format. A span under a day is a clock, `hh:mm:ss` (`00:45:00`, `05:49:42`), the same in every language, and an empty time cell reads `00:00:00` instead of `0s`. From one day to 364 days nothing changes (`3d 4h 5m`, `52w`). From a year on, a span is written in years, months and weeks only - a year counted as 365 days, a month as 30, anything under a week left out - so five years read `5y` instead of `260w 5d`, and 472 days `1y 3mo 2w`. <!-- site -->

### Fixed

- Costs calculator: the French page calculates again - the apostrophe of one of its messages ("n'est") broke the page script, so nothing was computed. All the page's texts are now handed to the script escaped, so no translation can break it this way. <!-- site -->
- Expeditions calculator: the life form bonus report pasted from a German game client (`52,38%`) is read with its decimals - the comma used to cut the value at the decimal separator, as only a dot was accepted.
- Flight calculator: the deuterium of a fleet of several ship types is rounded once, for the whole fleet, as the game does - each type's share used to be rounded on its own and then added up, which put a mixed fleet one unit off now and then. A type's share still counts as at least one unit. Checked against 96 readings of the game's own consumption figure; the MCP server's flight tool follows. <!-- site -->
- Production calculator: a life form building at level 1 draws its base energy, with no growth coefficient, as the game does - a level-1 Deuterium Synthesiser draws 90, not 99, a Planetary Shield 100, not 102. Every such building used to draw up to 10% too much, which lowered the production factor of an energy-short planet; from level 2 on the figures are unchanged. Checked against four different level-1 buildings of three life forms in the game's own energy column; the MCP server's production tool follows. <!-- site -->
- Production calculator: every row is rounded down, as in the game's own table, and the totals are formed from the unrounded amounts. Plasma, booster, Geologist, Engineer, commanding staff, class, alliance class, crawler and life form rows used to be rounded to the nearest unit, and the hourly total was the sum of those rounded rows, so a figure came out one to a few units off. Now the hourly, daily and weekly totals, the energy balance and the production coefficient are the rounded-down sums of the exact amounts, a bonus is taken from the mine's rounded-down output, and on a planet short of energy the mine is scaled from that whole number - which moves its rows by up to six units. The daily and weekly figures are no longer 24 and 168 times the hourly one. Checked against some 900 readings of the game's resource settings page on 21 planets of three accounts, with officers, boosters, the Collector class and crawlers at 80-150% among them. The costs, graviton and terraformer calculators read the same production formulas and follow, and so does the MCP server's production tool. <!-- site -->
- Translations: an audit of all 13 locale files against the Russian reference. The "how much will accumulate" and "when will it accumulate" headings of the production calculator were swapped in eight languages; the minimum and maximum field messages were swapped in Spanish; the "no save points found" message read as the opposite in Italian and Turkish; galaxy and system labels were swapped in German and Dutch; Slovak carried Slovenian text; the German cloning confirmation showed a raw `<br>`. Also fixed: untranslated English strings, lost diacritics (Polish, German, Italian, Bosnian, Portuguese) and typos, including in the Russian source.
- Production calculator: on a planet short of energy, a mine and a life form building now show the energy they draw the way the game does - scaled by the production factor, with the draw at full production rounded down first and the Disruption Chamber reduction applied without rounding in between. A building that also produces energy shows the net of its gain and that scaled draw. The planet's total draw and the production factor are unchanged. Checked against 33 cells from three deficit planets; crawlers are not scaled yet, as no capture confirms it. <!-- site -->

> **RU:** Числа во всех калькуляторах теперь записываются по правилам языка сайта: в русской версии разряды разделяются пробелом (1 234 567), дробь — запятой, в том числе в сокращённой форме (1,5М). Для триллионов добавлено сокращение Т (1,234Т).<br>Время меньше суток показывается часами — 05:49:42, а сроки от года — в годах, месяцах и неделях (1г 3мес 2нд) вместо сотен недель.<br>Французская версия Расчёта стоимости снова работает.

## [2026-11-19] - site entry 76

### Added

- Start page: every calculator has a card - its name, linking to it, and what it does - in the menu's order, so a visitor on a phone, where the menu is folded away, sees them all on landing. One column on a phone, two from 768px, three from 1200px; the AI assistants card moves below the grid and no longer tells the reader to pick a calculator in the menu. The names come from the sidebar menu and the descriptions from each calculator's meta description, so the grid needs no new text.
- Construction queue calculator: the life form Terraformer cost and build time reductions, as in the terraformer and cost calculators - each Terraformer level in the queue costs less by the cost reduction (up to 50%) and builds faster by the time one (up to 99%; left at 0, twice the cost one, with an "auto" hint), rounded down per level. Other buildings are not affected. A player profile fills both fields, and the MCP server's queue tool takes them under `lifeforms`, filled by the account import. <!-- site -->

### Fixed

- Costs calculator: a Control Centre component cannot be demolished in the game, so a target level below the start level on the "all items, several levels" tab now prices nothing for it, instead of the cost of a demolition as for an ordinary building, and its effect column shows a dash instead of the effect of that level.
- Terraformer and cost calculators: the life form Terraformer reduction is split in two fields, cost (up to 50%) and build time (up to 99%), as the game reports them. The single field used to apply the cost reduction, capped at 50%, to the build time too, while the game takes twice the cost reduction off the time - so at a 40% cost reduction the time was shown 40% shorter instead of 80%. A time field left at 0 follows the game's own pairing, twice the cost reduction up to 99%, and says so in an "auto" hint next to it, so saved settings give the right time without any change. A player profile fills both fields, and the MCP server's terraformer and cost tools take a `terraformerTimeReduction` next to the cost one, which the account import fills as well. <!-- site -->
- Costs calculator: the "Reset" button now clears the life form building reductions too - the Mineral Research Centre level and the Terraformer cost and time reductions - which it used to leave as they were. <!-- site -->

> **RU:** Скидка Форм Жизни на Терраформер разделена на два поля: стоимость (до 50%) и время постройки (до 99%), как в игре. Если поле времени оставить пустым (0), оно считается как удвоенная скидка стоимости — рядом показана подсказка «авто». Обе скидки теперь учитывает и Очередь строительства, а профиль заполняет их сам.

## [2026-11-18] - site entry 75

### Added

- Cost and queue calculators: the Interstellar Anomaly Scanner, the planet building of the Project Orion expansion now in beta on the test servers, is in the building lists - 90 metal, 45 crystal and 15 deuterium at level 1, each level 1.5 times the last, built in the usual building time with robotics and nanites and taking one planet field per level. The MCP server's cost and queue tools know it too, under id 45. Its name in every language is a draft until Orion leaves beta. <!-- site -->
- Costs calculator: the seven components of the Interstellar Anomaly Scanner's Control Centre have a tab of their own next to the buildings, on both "all items" tabs, and a group of their own in the list of the "one item" tab. Each level costs 1.5 times the last, from level-1 prices recorded in the game, rounded down; time follows the usual building formula with robotics and nanites, checked in game on the next level of all seven. A new "Effect" column shows what the component gives at the level entered (the target level on the several-levels tab): 0.2% per level and a 0.05% discount per level for the Catalytic Converter, as the game's own bonus tables show them. The name of each component has a tooltip with the game's own description of its effect, in every language, and the column header points to it. The "one item" tab shows a component in a table of its own, with the effect at each level. The components use no energy, so none of their tables has an energy column. The components count in the totals and the grand total. The MCP cost tool prices them as planet buildings and reports a component's effect at the level reached, under ids 46-52; the game's own ids, 4001-4007, are recorded next to them. <!-- site -->
- Production calculator: the "One planet" tab charges the Interstellar Anomaly Scanner's conversion into lithium to the planet. An "IAS" checkbox switches it on, and the gear beside it opens a dialog for the scanner level, the total conversion discount in percent, the resource converted (metal, crystal or deuterium) and the workload, 10-100%; it shows the lithium per hour too. The cost appears as a "Conversion" row above the totals, as on the game's resource settings page, and the hourly, daily and weekly totals, the resource accumulation and the fleet and defence counts all take it off. Lithium is 153.6 × level × 1.1^level per hour at full workload, rounded down, and costs 3 metal, 2 crystal or 1 deuterium a unit before the discount, as measured in the Orion beta; the economy speed is not applied, since whether the conversion scales with it is not known. When the conversion takes more of a resource than the planet makes, its stock stops at zero and the accumulation says the target cannot be reached. The settings are saved with a planet of the "All planets" tab, and with a player profile the scanner level is the game's (building 45) while the rest is kept with the profile's planet. <!-- site -->

### Changed

- Cost and LF costs calculators: with a profile active, the range tab's "to" level starts three levels above the level the profile knows instead of one, and follows when another technology or planet is picked as long as it was not raised by hand beyond that. A "to" the player planned above both levels stays.
- Production calculator: the rows of the "One planet" table follow the game's production overview, so a row is where a player looks for it: the anomaly scanner's "Conversion" comes right after the items ("Booster") instead of last before the totals, and the Engineer comes before the Geologist. The page fills the rows by name rather than by position, so the order is set in one place.

### Fixed

- MCP server: clients on protocol version 2026-07-28 - Claude's own connector (`Claude-User`) among them - can use it. Since 2026-11-08 every request of theirs was refused with 400 for its `MCP-Protocol-Version` header. The server now speaks that version next to the three 2025 ones: no `initialize`, the version, capabilities and client info read from `_meta` on every request, the new `server/discover`, `resultType` on every result, caching hints on `tools/list`, the server's info in each result's `_meta`, and the headers a 2026-07-28 request mirrors (`MCP-Protocol-Version`, `Mcp-Method`, `Mcp-Name`) checked against its body (`-32020`, 400). An unsupported version is answered with `-32022` and the list of supported ones, so a client can retry; a method 2026-07-28 does not have (`ping`, `initialize`) gets 404. A legacy `initialize` never negotiates 2026-07-28. Such a client has no session, so its rows in `mcp_event` carry no `session_id` but name the client on every row; `make mcp-stats` groups them by that name.
- Costs calculator: the tooltip of the Dark Matter column said "feet" where it meant "fleet", in eleven languages - "Füße", "pieds", "piedi", "voeten" and the like. It now says fleet in each of them; Russian was right all along.
- Costs, LF costs: the page no longer jumps sideways while it loads. The calculator panel is as wide as its content, so a first paint made while the HTML was still arriving showed a narrow box that then widened - now and then, on a slow connection, which PageSpeed Insights caught as a layout shift of 0.34 on costs. A `rel="expect"` link holds the first paint until the panel has been parsed (Chrome 124 and later; other browsers ignore it). The Nu Html Checker still rejects `blocking` on that link, so `scripts/validate-html.js` lets this one message through for these two pages.
- Production calculator: the settings above the "One planet" table take two lines instead of three. With a profile active the planet select stood on a line of its own, and the production factor and the "Extended view" switch were pushed to the far right of theirs, leaving a wide gap - wider still in the extended view. The planet, its life form and the anomaly scanner now share the first line with "Extended view"; the temperature, position and energy booster share the second with the production factor.

> **RU:** Добавлен Межпланетный сканер аномалий — новая постройка расширения Project Orion, которое пока в бете на тестовых серверах. Он есть в списке построек калькуляторов стоимости и очереди, а у семи компонентов его Центра управления в Расчёте стоимости своя вкладка: там видны стоимость, время и эффект каждого компонента на выбранном уровне.<br>В Калькуляторе производства на вкладке «Одна планета» можно учесть конвертацию ресурсов сканером в литий: включите «МСА» и задайте уровень, скидку, ресурс и загрузку.

## [2026-11-15] - site entry 74

### Added

- Monitoring: the MCP server records its usage in the site's own database (`mcp_event`, migration 0004) - one row per JSON-RPC message, plus one per request the transport refused: the method and tool, the outcome (`ok`, `invalid`, `tool_error`, `internal`, `rejected`), the HTTP status, the time it took, the body size, the client's `clientInfo` and user agent, the universe, the names of the top-level arguments and the schema paths that failed validation. Never an argument value, a request body or an IP address. An `initialize` answer now carries an `Mcp-Session-Id`, which the server neither stores nor checks, so one connection's calls group together; the watchdog and the addresses in `PFG_MCP_INTERNAL_IPS` are marked internal. The server posts batches to a new `mcpUsage` service over loopback, with a token both sides read from `.env`, and records nothing without it. The page `/<lang>/mcp`, which said the server stores nothing, and the privacy policy now describe the record. `make mcp-stats` prints a summary; columns and queries: `docs/mcp-usage.md`.
- Profiles: a profile can be carried to another device with a link or a QR code - "Transfer…" in the profile select, or the QR button of its row under "Manage profiles…". The link carries the account, the planets and moons, the values set by hand and the universe settings picked for its universe, but not the resources on the planets; it lives in the URL fragment, so nothing is sent to the server. Opened on the other device, on any calculator page, it adds the profile there (a profile of the same id asks to replace or skip, as a backup file does) and makes it active. A QR code is kept small enough for a phone to read off a screen (version 25 at most), so a larger profile goes as a series of up to ten codes, shown one at a time with arrows to page through them: each code opens a page of its own, scanned in any order, and the page of the last one takes the profile; the parts received so far wait in the browser for 30 minutes. A profile that needs more than ten codes is carried by the link or the backup file. The link to copy is always one. On proxyforgame.net the link points at proxyforgame.com, the main domain: profiles are stored per domain. <!-- site -->

### Fixed

- Topbar: on a screen narrower than 576px the language picker shows only the flag, so the topbar fits on one line instead of widening the page by some 40px. It matters only on a page that sets a viewport - the trade calculator, for now; the others still render a phone at 980px. The button keeps the language's name as its `aria-label`, and the flag's `alt` is empty since it only decorates.
- Start page, AI assistants page, privacy policy: on a phone the text is readable at its normal size. The pages set no viewport, so a phone laid them out 980px wide and zoomed them out to fit; they now set `width=device-width`, and all three fit a 320px screen without scrolling sideways. A new `mobile.spec.js` checks each phone-ready page at 360px with phone emulation; a calculator joins it once it is made to fit.
- Trade calculator: on an iPhone, tapping a field no longer zooms the page in. Safari zooms in on a field whose text is smaller than 16px and stays zoomed; below 576px the form fields now get 16px text (one rule in `common.css`, for every page laid out for a phone). The same file gains the pieces the other calculators will use to fit a phone - a `.pfg-scroll-x` wrapper a wide table scrolls sideways in, and `.pfg-sticky-col`, which keeps a table's first column in view while it scrolls - and `docs/patterns.md` a "Phone layout" section. `mobile.spec.js` now opens every tab and collapsible panel, and the page with results, and fails on anything but a `.pfg-scroll-x` wrapper that scrolls sideways.
- Queue calculator: on a phone the page is laid out at the screen's width instead of zoomed out from 980px. The buildings table and the queue table scroll sideways inside their own frame, so the settings, the tabs and the title stay put; the class choice and the two cargo fields wrap onto a second line, the start time field is wide enough for its "dd.mm.yyyy hh:mm:ss" hint at a phone's 16px text.
- Expeditions calculator: on a phone the page is laid out at the screen's width instead of zoomed out from 980px. The results table and the cargo bonus table scroll sideways inside their own frame; the results table wraps its headers, which leaves less of it to scroll, but the "can be found" and "found" columns still sit past the right edge of a 360px screen. The percent fields keep their "%" beside them.
- Expeditions calculator: the totals - expedition points, cargo capacity, the resources and the dark matter that can be found - are a table of their own under the fleet table, so on a phone they show in full without scrolling sideways with the ships. On a wider screen the two tables are one width and read as one.
- Production calculator: on a phone the page is laid out at the screen's width instead of zoomed out from 980px. Its eleven tables - production, amortization, accumulation, fleet and defense, for one planet and for all - scroll sideways inside their own frame, so the settings and the tabs stay put; on a 360px screen the resource columns of the production table sit past the right edge. The class choice wraps onto a second line and the percent fields keep their "%" beside them.
- Flight calculator: on a phone the page is laid out at the screen's width instead of zoomed out from 980px. The ships come in three groups (the three columns of the desktop grid) that stand side by side where there is room and wrap where there is not - two abreast on a phone held sideways, one under another on a phone - with each ship's speed right-aligned against its field; the arrival calculator goes under the flight times, the three save point tables stack, and the flight times table scrolls sideways inside its own frame. The ship count, date, flight time and tolerance fields are wider on a phone, so their values are not cut off at its 16px text.
- LF costs calculator: on a phone the page is laid out at the screen's width instead of zoomed out from 980px. The cost tables scroll sideways inside their own frame with the building or research name kept in view at the left, held to 8rem and wrapped so the numbers keep most of the screen. The class choice wraps onto a second line, and the building / research select is no wider than the screen.
- Costs calculator: on a phone the page is laid out at the screen's width instead of zoomed out from 980px. The cost tables and the range tables scroll sideways inside their own frame with the building (or level) column kept in view at the left; the class choice and the cargo capacity fields wrap, the percent fields keep their "%" beside them, and the life form research bonuses dialog wraps its headers and names so that little of it is left to scroll.
- Graviton calculator: on a phone the page is laid out at the screen's width instead of zoomed out from 980px. Below 768px each power plant takes two lines - its name, then its level, percentage and energy - and the bonuses one line each; the expenses list one resource after another (crystal: needed, available, to deliver; then deuterium; then time and transports), and the recycling panel one value a line. The class choice wraps onto a second line.
- Terraformer calculator: on a phone the page is laid out at the screen's width instead of zoomed out from 980px. Below 768px each power plant takes two lines, as do the terraformer levels (the label, then from - to); the expenses list the terraformer's and the satellites' crystal, deuterium and time one a line, and the totals one resource after another (needed, available, to deliver). The class choice wraps onto a second line.
- Graviton, terraformer: a result field grows with its number instead of letting it run out of the box - at a high terraformer level, or with a large satellite fleet, the energy, crystal, deuterium and time readouts held numbers wider than their fixed width, on the desktop too. Their old width is now a minimum. On a phone a long duration wraps at its spaces, and so does the unit of a power plant's energy ("283.935 / Энергия") when the line is too short for both.
- Moon calculator: on a phone the page is laid out at the screen's width instead of zoomed out from 980px. The fleet and defense units stand in three groups - the three columns they had - that sit side by side where there is room and wrap where there is not: one group under another on a phone, one unit a line. The "%", "km" and "systems" units stay beside their fields.
- Trade calculator: a URL fragment that carries no deal-link key - `#foo=bar`, or a profile share link's `#pfp=...` - is no longer read as a deal link, which used to reset the saved direction to forward and clear the moon checkbox. `_parseUrlParams` now returns nothing unless one of the keys in `TRADE_LINK_KEYS` is present.

> **RU:** Профиль теперь можно перенести на другое устройство без файла: выберите «Передать…» в списке профилей (или кнопку с QR-кодом в «Управлении профилями…») и откройте ссылку на другом устройстве либо отсканируйте QR-код камерой телефона. Большой профиль показывается серией из нескольких кодов — отсканируйте их все, в любом порядке. Переносятся аккаунт, планеты, луны, ручные правки и настройки вселенной; ресурсы на планетах — нет. На сервер ничего не отправляется: профиль передаётся внутри самой ссылки.

## [2026-11-09] - site entry 73

### Added

- The site tells its visitors about the MCP server: a new page, `/<lang>/mcp`, explains how to use the calculators from ChatGPT, Claude and other AI assistants - the server address with a copy button, short connection steps for ChatGPT, Claude and any other MCP client, example questions, what the server can calculate (each calculator, linked, and the account export), and that the server stores nothing and logs no request. The sidebar has an "AI assistants" panel under the calculators linking to it, on every page and in the mobile menu, and the start page a card that points to the menu for the calculators and to the page for the assistants. A browser that opens the server's own address, `https://proxyforgame.com/mcp`, is redirected to the page in the visitor's language instead of reading a JSON-RPC error; a client's GET still gets the 405. <!-- site -->

- Profiles: a profile follows its account's renaming in the game. Each import now keeps the name the game gave the account, and the next import that brings a different one renames the profile too - as long as its name is still the game's, so a name the player typed in the profile's properties stays. The import toast says so ("Account renamed in the game: A → B"), and a Companion sync that renames a profile in the background shows the same line on its own. A profile stored before this change has no game name yet: it is renamed only if its name is the player id, which an export without a name leaves; otherwise the first import just records the name. An ignored Companion account shows its new name on the ignore list.
- Profiles: the planets follow the order the player chose for their planet list in the game, in every calculator's planet select and in the MCP tool `ogame_import_account`. The order comes from PfG Companion's new `pfgCompanion.planetOrder` field (the game ids in the order of the game's planet list); each import applies it, so the game's order wins over one changed on the site, production's all-planets table included. Moons follow their planets. An export without the field, or with a broken one, falls back to coordinates as before; planets entered by hand that the export does not match go after the game's. Merging two profiles keeps the first profile's order and no longer re-sorts by coordinates. Not marked for the site yet: it shows only once a Companion release sends the field.
- Cost calculator: with a profile active, the research network dialog can add rows after the profile's planets again - a what-if for planets not colonised yet. The added rows take a lab level and can be the start planet, but never reach the profile, and they last while the page is open; the planets' own rows still cannot be taken out, so the planet count goes no lower than the profile's.

### Fixed

- Profiles: on a calculator page whose Bootstrap bundle (or the new `bootstrap-access.js` that every script now reaches it through) failed to load, the profile controller no longer throws a `ReferenceError` on top of the "reload the page" banner. It builds its tooltips as soon as `profiles-ui.js` runs, outside the page's inline guard, so it now stands down by itself when Bootstrap is unavailable.
- Profiles: in the dark theme, the "Game data as of ..." caption under the available resources no longer turns bright yellow once the reading is over an hour old. Bootstrap's dark warning text (#ffda6a) outshone everything around it; the caption now fades it 65% toward the page background, a muted ochre that still reads as a warning. The light theme keeps its colour.
- Costs: a research lab level changed in the research network dialog is marked as differing from the game straight away, with its restore button, while the dialog is still open. The level reaches the profile only once the dialog is confirmed (so Cancel can take it back), and the mark used to wait for that, showing only the next time the dialog opened; Cancel also left the rebuilt rows unmarked. The restore button in the dialog puts the game level back into the field, so Cancel undoes it too.

> **RU:** Калькуляторами теперь можно пользоваться прямо из ChatGPT, Claude и других ИИ-ассистентов: спросите своими словами, а ассистент сам посчитает стоимость построек, время полёта, производство и многое другое. Как подключить, рассказано на новой странице: ссылка на неё есть в меню, в разделе «ИИ-ассистенты», и на главной.

## [2026-11-07] - site entry 72

### Added

- Sidebar: the misspelling report dialog has a "This is a calculation error" switch, offered wherever the page has fields to attach. On it the dialog asks what the calculator shows and what the game shows (the game's value optional), and attaches the calculator's state to the e-mail so a report about a wrong number can be reproduced without a follow-up question: the tabs the number was read on, the result cell it was selected in, and every field that differs from its factory default - player-profile values included - as language-independent `key = value` lines. A selection containing a digit starts with the switch on; what will be attached is listed in a fold-out under the switch in the page's language, grouped under sub-headings, with yes/no for switches and a line saying how many fields the cap left out, and screenshots can be pointed at the Discord. Every calculator describes its own state: the tabs, every field that feeds the result - the parameter tabs included, radio groups as one line, the construction queue step by step - and a caption for the selected result cell. Should a page have no description of its own, or fail to produce one, its visible fields that differ from the defaults are attached instead, captioned by their label or aria-label. The resources available are never attached, on any calculator. The e-mail arrives under its own subject ("Calculation error from ProxyForGame site") with the field values in the body. <!-- site -->
- The universe pickers list the public test server universe as "Singularity (PTS)" (s808-en), so its settings and profile can be chosen.
- Monitoring: every page of the public site measures its field INP and sends one record per page load to the site's own database (`interaction_timing`, migration 0003): the INP picked as web-vitals picks it, its input delay, processing and presentation phases, the event and a selector for the element behind it, the time since navigation and since DOMContentLoaded, the interaction count, the pointer type and the CPU core count. The "INP slow" events Hawk received since 2026-11-02 are gone: they were 80% of its traffic, one group per element id, and had no denominator. A random per-load id lets a later beacon of the same page replace the earlier one; nothing is stored in the browser, rows are deleted after 90 days and the service caps itself at 1000 rows an hour. The privacy policy describes the record. Queries for reading it: `docs/interaction-timing.md`.
- Profiles: accounts Companion reports that have no profile yet are offered by a badge next to the profile select, which counts them; its dialog creates the profile - without switching to it - or puts the account on an ignore list, for good. The profile manager lists the ignored accounts, takes an account off the list again, and can create its profile while its export is still the payload the page loaded. The ignore list travels in the backup file, merged with the one already there.

### Fixed

- The daily universe-list job and the spy report import no longer call `curl_close()`, which PHP 8.5 deprecates; the job logged the deprecation on every run. A failed universe-list download now logs the HTTP status instead of the word "Array".
- Profiles: a Companion account without a profile could never be imported - choosing it from the profile select opened the import dialog filled with the site's own converted data, which the Origin Exporter check refused ("This is not account data from Origin Exporter"). The select no longer offers these accounts; the badge beside it does.

> **RU:** Теперь через диалог «Нашли ошибку?» можно сообщить не только об опечатке, но и об ошибке в расчётах. Выделите неверное число и нажмите Ctrl+Enter — в диалоге включится переключатель «Это ошибка в расчетах». Укажите, какое значение показывает игра (если знаете), и отправьте сообщение: к нему автоматически приложатся данные, нужные, чтобы воспроизвести расчёт, — открытая вкладка, ячейка, из которой взято число, и поля, значения которых отличаются от значений по умолчанию. Список приложенного можно посмотреть в диалоге перед отправкой; ресурсы в наличии не передаются. Скриншоты можно прислать в наш Discord.

## [2026-11-01] - site entry 71

### Added

- Profiles: a profile keeps the metal, crystal and deuterium of each planet and moon from the account export (PfG Companion's own readings first), and graviton, terraformer, costs, LF costs and production's one-planet tab fill their "resources available" fields from the body shown, with a "Game data as of ..." caption. A Sync never overwrites a field being typed in or edited. The readings are not game values and stay out of the backup file. The cost calculator's available-resource fields are wider, so nine-digit amounts fit.
- Graviton, terraformer: a Collector Enhancement field on the LifeForms tab, as in the cost and production calculators, takes the "Collector, Total" figure from the game's life form panel and raises the Collector's energy bonus and its small and large cargo hold bonus by it. It counts only when the Collector class is chosen, is filled from a player profile and is written back to it, and the MCP server's `ogame_graviton` and `ogame_terraformer` accept it as `lifeforms.collectorClassBonus` (which `ogame_import_account` now hands them). <!-- site -->

### Changed

- Profiles: the profile manager writes the time a profile was imported in the page's language, like the "Game data as of" caption, instead of the browser's.

### Fixed

- Graviton, terraformer: planet energy follows the production calculator's rules - every bonus is rounded on its own share of the base output (to the nearest unit, not down), the Engineer's 10% and the full crew's 2% are two bonuses, and the plants' power setting is applied before rounding. The disruption chamber's share of a new satellite's yield is no longer rounded down on its own: on a cold planet it vanished, and the satellites needed came out up to a quarter too many. The satellite count is now the fewest whose energy, rounded the way the planet shows it, reaches the requirement.
- Costs, expeditions: a ship's hold is rounded down per ship, as the flight calculator measured in the game, and the Collector Enhancement no longer leaves a fraction in the cost calculator's hold. Expeditions drop at most a unit per ship from fleets of light fighters or battlecruisers at odd hyperspace levels. Graviton, terraformer, moon, queue and trade show the same holds as before, now from the same formula.
- Queue: leaving a profile gives the queue its own economy speed back. With a profile active, every save stored the speed of the profile's universe as the queue's own, so "no profile" kept showing it.
- Costs, production, MCP server: the crawler, the reaper and the pathfinder now carry their game ids (217, 218, 219) in the site's own tech tables, which numbered them 218, 216 and 217 - 216 being no ship at all. Every profile, import and the flight and expedition calculators already used the game ids, so nothing needs translating between them any more, and the MCP account import reads its ship table from `costs-techs.json` instead of keeping its own copy. No cost or production figure changes; the last three rows of the fleet tables now follow the game order, crawler, reaper, pathfinder.
- MCP server: `ogame_build_cost` takes the Rock'tal Collector Enhancement as `lifeforms.collectorClassBonus`, as the cost calculator does, and raises a Collector's small and large cargo holds by it when counting the transports a build needs; `ogame_import_account` now hands it the value. It also reads the small and large cargos' own life form cargo bonus (`lifeforms.shipBonuses`), which the import now hands it too. The tool used to ignore both, so an imported account's transport count came out too high.
- Flight: a save point is always reached on a peaceful mission. Picking one switches the flight tab to the peaceful mission and builds its legs at the peaceful fleet speed the search used; with a war or moon destruction mission left selected, the legs ran at that mission's speed and the arrival shown no longer matched the save point's row. The search no longer adds the warrior alliance's holding-mission speed bonus either.
- Flight, moon, trade, MCP server: universes of up to 1000 galaxies and 1000 systems fit, as en300 and en301 have. The pages stopped at 12 galaxies and 550 systems and cut the coordinates of those universes short; the MCP server's `ogame_flight` and `ogame_phalanx` stopped at 50 galaxies and 999 systems. All of them now read one shared ceiling.
- Flight: the probe's hold takes 0 to 5, the values the game runs, and the galaxy and system counts stay within 1 to 1000 when the field is left. A probe hold above 5 was accepted and then quietly reset to 0 on the next visit. The MCP server's `ogame_flight` takes `probeCargo` up to 5 instead of 100.
- Expeditions: the class bonuses, the resource and ship finding bonuses and the dark matter discovery bonus have no upper limit, as in the other calculators; a class bonus above 999 was accepted and then reset to 0 on the next visit. The hyperspace technology level stops at 50, as everywhere else, instead of 999.
- Trade, MCP server: the two parts of a mixed return's proportion are no longer capped at 100. `ogame_trade` declares in its input schema that `split.receivePercent` and `split.sellPercent` are at most 100, instead of refusing a larger value only once it runs.
- Production, costs, graviton, terraformer, moon, LF costs, queue, MCP server: a field takes the same range on every page and in the MCP tools. A planet's maximum temperature starts at -134 °C everywhere (production saved values down to -272, the tools took -200), and a planet position stops at 15, since 16 is the expedition slot. The life form cargo bonus has no upper limit; it stopped at 999 or 1000 depending on the page. The graviton level starts at 1 and has no upper limit (the page took 0 to 100, `ogame_graviton` 1 to 10), the terraformer's target level starts at 1, and `ogame_moon_destruction` takes moons up to 10000 km, as the page does, instead of 20000.
- Shared: a calculator script that fails to load now shows the "reload the page" banner and is reported to Hawk once, by file name, instead of as a `pfNum is not defined` for every script that needed it. The banner's guard moved into `<head>`, ahead of the first script request, in every page.

> **RU:** В калькуляторах Гравитона и Терраформера на вкладке «Формы жизни» появилось поле «Бонус класса» в блоке «Коллекционер» — для значения «Коллекционер, всего» из панели форм жизни в игре. Оно учитывается для класса Коллекционер и повышает его бонус к энергии и к грузоподъёмности малых и больших транспортов.

## [2026-10-29] - site entry 70

### Added

- MCP server: a thirteenth tool, `ogame_import_account`, reads the account export a player copies out of the game - the Origin Exporter's, or several from PfG Companion - and answers with the account and every planet and moon under the other tools' argument names, so a model fills them from one paste instead of asking for every level and bonus. Player name and id, defences and stored resources are left out. The server now takes request bodies up to 256 KB (64 KB before), and `facilities`, like `lifeforms`, ignores the facilities a tool does not read.
- Trade: the calculation also runs the other way - name the amounts you want to receive and get the exact amount to sell, rounded up so it is never one unit short. A pair of radios above the panels switches the direction, and so does a click on the arrow between them, which turns to point the way the deal is worked out. The side you type in is editable and the other shows the answer, still selectable for copying; switching keeps the deal on screen. A reverse deal is saved and shared in the link (`dir=1`). It is not available while two resources are being sold, since the amount wanted can be paid with any split of them. <!-- site -->

### Fixed

- All calculators: a page whose scripts fail to load — a blocked or dropped request — now shows a "reload the page" banner instead of silently leaving a dead calculator that also reported one error per missing symbol to the error tracker. The versioned script and stylesheet URLs now carry a hash of the file's content instead of its modification time, so one URL can no longer serve two different file versions across a deploy; that mix is what had a stale cached page declare a moved constant twice and break every script after it.
- LF costs: the build or demolition time of a range of building levels is now the sum of its levels, each with the Megalith reduction and the universe speed applied to it alone and rounded down, as the game builds one level at a time. The range used to be reduced and divided by the speed as a whole and rounded once, which could come out a few seconds longer than the game - in any universe faster than 1, even without a Megalith. Every level of a building or research now also takes at least a second, as in the game, instead of only the whole range. A single level is unchanged. <!-- site -->
- LF costs: the multi-level table's totals no longer crash on a table that has lost its footer rows, and skip rendering instead.
- Trade: switching to a country that has no universe with the current number now selects that country's first universe. It used to fall back to universe 101, which no country has, leaving the universe list blank and the trade message without a universe name. <!-- site -->
- Costs: saved settings are now checked field by field when the page loads, as in every other calculator: a value the form would not accept - a negative level, a speed the list does not offer, a terraformer reduction above 50%, lab levels that are not a list - falls back to that field's default instead of landing in the form unchecked. The settings now go through the shared store (`saveToCookie`/`loadFromCookie`) under the same key, so what visitors have saved is read as it is. The planet position starts at 8 instead of 0, which the field itself never accepted.
- Flight: a saved fleet that only made it into the cookie fallback (storage full when it was saved) is now listed, and deleting a fleet removes its cookie copy too, so it cannot reappear later. The fleet list and the profile manager's conversion of old saved sets now find their keys through one shared helper, `listSavedKeys`, next to `removeSavedData`.
- Flight: with an active profile, choosing a body in the departure select no longer snaps back to the previous one without touching the coordinates — the profile select keeps its own change handler, and picking a body writes the model before the DOM so the recalculation sees the fresh coordinates.
- Profiles: with an imported profile, the fields of unbuilt life-form buildings and unresearched ones now carry the "as in game" mark like every other field, instead of showing their 0 unmarked. The import used to carry only the standing techs, so an unbuilt one had no game value to compare with; the import now fills in 0 for every building and research of every race the planet lacks, and the profiles stored before get the zeros on the next page load. <!-- site -->
- Flight, moon, expeditions: the life form class bonus fields now carry the same hint as in costs and production - enter the 'Total' from the game's class bonus table, row Collector, General or Discoverer, which already includes the technology bonus. The expedition fields are no longer capped at 999%, matching the other calculators. Flight now shows a fractional class bonus restored from saved settings or a profile with the language's decimal separator; on Russian it showed a dot.

> **RU:** Торговый калькулятор теперь считает и в обратную сторону: укажите, сколько ресурсов хотите получить, и он покажет, сколько нужно продать (с округлением вверх). Направление переключается кнопками над панелями или щелчком по стрелке между ними.

## [2026-10-25] - site entry 69

### Added

- Production: an "Amortisation of Life Form buildings and researches" table on the All planets tab ranks one more level of every Life Form building and research that raises resource production by its payback time - the question the plasma table answers, asked of the life forms. A building counts on its own planet, with the levels saved for it from the One planet tab and the Megalith discount for Rock'tal; a research counts on every planet. The gain is measured against the planets' current production, energy included. The Life Forms parameters tab gets the research levels, an "available" checkbox per research - a research slot holds one race's research, so the others in it are left out - the technology bonus that amplifies their gain and the research cost reduction. <!-- site -->
- MCP server: every calculator is available to LLM clients - ChatGPT, Claude and other Model Context Protocol clients - at `https://proxyforgame.com/mcp`, as twelve tools: flight, build cost, life form cost, build queue, production, expedition, moon destruction, moon creation, sensor phalanx, graviton, terraformer and trade. Most can read a live universe's settings. They compute with the calculators' own formulas.

### Fixed

- Profiles: an account export PfG Companion delivers while a calculator is open now shows in that calculator at once when it updates the active profile; until now the profile was updated in storage, but the page kept the old game values until it was reloaded.
- Profiles: a universe setting picked by hand instead of the game's — economy speed, debris shares, galaxy size and the like — now counts in the badge of values that differ from the game, and the badge's dialog lists it under "Universe" and restores it; until now only the profile's own values were counted, so the badge stayed hidden or undercounted while such a setting differed.
- Profiles: the production calculator's own settings — its display options such as the additional information and the one-planet view, and the economy speed of a profile with no universe — are now the same whether or not a profile is active, as in the other calculators; until now production kept a separate copy of them for profiles, so a change made with a profile active was not there under "no profile". That copy is taken over once, the first time a profile is shown.
- Costs: a range of levels under a life-form reduction - the research cost and time reductions, the Mineral Research Centre and the Terraformer reduction - is now the sum of its levels, each reduced and rounded down on its own, as the game charges one level at a time. The reduction used to be applied to the range's total and rounded once, which could come out a unit of resources or a second per level higher than the game, and a Terraformer range differed from the terraformer calculator (levels 4 to 7 by one second). A single level is unchanged.

> **RU:** В Калькуляторе производства на вкладке «Все планеты» появилась таблица «Окупаемость построек и исследований Форм Жизни». Она показывает, какие уровни построек и исследований Форм жизни, повышающих добычу, быстрее всего окупаются. Постройка учитывается на своей планете, для построек Рок’тал — со скидкой Мегалита. Исследование учитывается на всех планетах. Уровни исследований, доступность в слоте, технологический бонус и снижение стоимости исследований задаются на вкладке «Формы жизни» параметров.

## [2026-10-19] - site entry 68

### Added

- Production: player profiles. A selector in the top bar holds one profile per OGame account - several accounts in one universe included - and the production calculator reads its account data and planets from the active one and writes edits back to it. A profile is filled by importing the account data the Origin Exporter userscript - by the author of Antigame Reborn - copies out of the game (all planets and moons, researches, officers, classes and the life-form bonuses as the game totals them), or entered by hand. Each value keeps the imported game value and a hand-entered override apart: a field that differs from the game is marked and restores with one click, a list of every difference restores the ticked ones at once, and a re-import replaces the game values and clears only the overrides it brings a value for, so production percentages and exchange rates survive it. The economy speed comes from the profile's universe, and a speed picked by hand is kept until it is restored. The one-planet tab picks one of the profile's planets, "no profile" brings back the calculator's own settings unchanged, and the active profile is kept per browser tab. Profiles live in the browser only, so the manage dialog downloads and restores a backup file; the old production and flight saved sets are offered for conversion once and kept as they were. The design is ADR-0004. <!-- site -->
- Flight: player profiles. With a profile active, the drive researches, hyperspace technology, character and alliance class, the class boosters and the per-ship life-form bonuses come from it, and edits go back to it as overrides, marked and restorable as in production. The profile's universe is set in the universe picker and locked there. A new select next to the departure point lists the profile's planets and moons and copies the chosen one's coordinates, and "From the departure" fills the ship counts with the fleet stationed there at the last import. The flight's own fields - route, ships, times, universe settings - stay the calculator's. The old saved-set panel is gone; its sets are offered for conversion into profiles. A spy report imported while a profile is active no longer writes the spied player's research, class and bonuses into it: the import asks first whether to switch to "no profile" or to create a new profile for the report, on its universe and with the spied planet or moon. <!-- site -->
- Construction queue: player profiles. With a profile active, ion and hyperspace technology, the character class and the cargo bonuses of the small and large transporter come from it, and each tab shows one of the profile's planets or moons - picked in a select above its buildings - with that body's fields as the total and its building levels filled in as the start levels. Choosing a planet also shows its moon. Edits go back to the profile as overrides, marked and restorable as in production - except the start levels, which only save typing: changing one plans a queue and leaves the profile alone. The queues and their start times stay the calculator's, and a tab whose kind of body the profile does not have keeps the calculator's own values. The economy speed comes from the profile's universe, as in production. <!-- site -->
- LF costs: player profiles. With a profile active, ion and hyperspace technology, the character class, the cargo bonuses of the small and large transporter, the global life-form research cost and time reductions and the exchange rates come from it, and a select next to the title picks one of the profile's planets: its robotics and nanite factories, its life form and the life-form buildings that cut costs and times - the Megalith, the Mineral Research Centre and each race's research building - feed the calculation. Edits go back to the profile as overrides, marked and restorable as in production; the build tables and the available resources stay the calculator's, and a planet with no life form keeps the race chosen in the calculator. The planet's life-form building and research levels are filled in as the "from" levels of the multiple-levels tab - a research added there too - and on the one-item tab for whatever is picked there. A row whose "to" was left alone follows the new "from" - the same level, or the next one on the one-item tab - and is recalculated; a row whose "to" was changed by hand keeps both its levels when another planet is picked. They only save typing, so changing them leaves the profile alone. The economy speed comes from the profile's universe, as in production. <!-- site -->
- Graviton: player profiles. With a profile active, energy and hyperspace technology, the officers, the character and alliance class, the life-form energy bonus and the cargo bonuses of the small and large transporter and the recycler come from it, and a select next to the title picks one of the profile's planets: its shipyard and nanite factory, its maximum temperature, its solar and fusion plants, its solar satellites, its energy booster and its Disruption Chamber feed the calculation, along with the production percentages set for it in production. Edits go back to the profile as overrides, marked and restorable as in production; the graviton level and the available resources stay the calculator's. The economy speed, the share of a fleet that goes to the debris field and whether deuterium goes there too come from the profile's universe, a share no preset offers included; a value changed by hand is marked, kept for every profile of that universe and restorable, as the economy speed in production. <!-- site -->
- Terraformer: player profiles. With a profile active, energy and hyperspace technology, the officers, the character and alliance class, the life-form energy bonus and the cargo bonuses of the small and large transporter come from it, and a select next to the title picks one of the profile's planets: its robotics, shipyard and nanite factories, its maximum temperature, its solar and fusion plants, its solar satellites, its energy booster and its Disruption Chamber feed the calculation, along with the production percentages set for it in production. The terraformer's current level on that planet is filled in as the level the range starts from, and the level it goes to is raised one above it when it is not higher; both stay the calculator's, so changing them does not touch the profile. Edits to the other fields go back to the profile as overrides, marked and restorable as in production; the single-level switch and the available resources stay the calculator's too. The economy speed comes from the profile's universe; a value changed by hand is marked, kept for every profile of that universe and restorable, as the economy speed in production. <!-- site -->
- Trade: player profiles. With a profile active, hyperspace technology, the character class and the cargo bonuses of the small and large transporter come from it, and edits go back to it as overrides, marked and restorable as in production. The exchange rates are shared with production and carry no marks: changing them in one calculator shows in the other. The profile's universe is set in the universe picker and locked. A new select next to the title copies the coordinates of one of the profile's planets or moons into the location; the resources, the deal type and the coordinates stay the calculator's. A deal link opens with its own rates, universe and coordinates shown over the profile and writes nothing into it. <!-- site -->
- Expeditions: player profiles. With a profile active, the character class, hyperspace technology, the life-form bonuses of expeditions to resources and to ships, the collector and discoverer class boosters and the cargo bonus of every ship in the table come from it, and edits go back to it as overrides, marked and restorable as in production; the cargo bonuses read with the reader button become overrides the same way. The economy speed and the strongest player come from the profile's universe; a value changed by hand is marked, kept for every profile of that universe and restorable, as the economy speed in production. The fleet, the dark matter discovery bonus and the resource discovery booster stay the calculator's. A link with parameters opens with its own values shown over the profile and writes nothing into it. <!-- site -->
- Moon: player profiles. With a profile active, hyperspace technology, the character class (the general and the discoverer boxes), the life-form bonuses to the recycler's cargo, to the phalanx range and of the discoverer class come from it; a select in the title of the creation block picks one of the profile's planets, whose Supra Refractor feeds the calculation, and a select in the title of the sensor phalanx block picks one of its moons, whose sensor phalanx does. Choosing a planet also picks its moon. The moon's system is put into "your system" to save typing, and stays the calculator's, so changing it does not touch the profile. Edits to the other fields go back to the profile as overrides, marked and restorable as in production; the two resets of the creation and phalanx blocks are hidden while a profile is active, and a character class the boxes cannot show, a collector, is not taken for an edit. The shares of a fleet and of defenses that go to the debris field, whether deuterium goes there too, the number of systems and whether they form a ring come from the profile's universe; a value changed by hand is marked, kept for every profile of that universe and restorable, as the economy speed in production. The size of the moon and the Deathstars of the destruction block, the target system and the unit counts stay the calculator's. <!-- site -->
- Terraformer: a field for the life-form Terraformer cost reduction, as in the cost calculator. It lowers the crystal, the deuterium and the build time of every terraformer level, by up to 50%, and with a profile active it comes from the profile. <!-- site -->
- Player profiles: the backup file also keeps the universe settings picked by hand - the economy speed, and in graviton the debris share and whether deuterium goes to the debris field - for the universes of the profiles in it, and restoring a profile brings its universe's choices back. They are kept per universe rather than per profile, so a backup used to leave them behind. <!-- site -->
- Costs: player profiles. With a profile active, the researches (energy, plasma, ion, hyperspace, the research network), the officers, the character and alliance class, the life-form class boosters, the cargo bonuses, the Terraformer reduction and the research bonuses table come from it; a planet and a moon picked in two new selects next to the title supply the factories, the shipyard, the research lab, the temperature, the position and the Mineral Research Centre. Choosing a planet also picks its moon. The research network dialog lists the profile's planets by name with their research labs, and a lab edited there goes back to its planet; the start planet defaults to the best lab (the oldest planet on a tie), and the network is switched on by default when the account has researched it - both choices are remembered per profile. Edits go back to the profile as overrides, marked and restorable as in production. The levels the profile knows - the planet's and the moon's buildings and the researches - are filled in as the "from" levels of the multiple-levels tab, and on the one-item tab for whatever is picked there. A row whose "to" was left alone follows the new "from" - the same level, or the next one on the one-item tab - and is recalculated; a row whose "to" was changed by hand keeps both its levels when another planet or moon is picked. They only save typing, so changing them leaves the profile alone. The profile's universe is set in the universe picker and locked there, with its speeds. The build tables, the speeds and the booster stay the calculator's, and "no profile" brings back its own settings and research bonuses table unchanged. <!-- site -->
- The misspelling report and e-mail forms are protected against spam: a hidden honeypot field and a minimum time the dialog must stay open silently drop automated submissions, and one address can send at most 5 messages per 10 minutes and 20 per day. The privacy policy now says that a hash of the sender's IP is kept for up to 24 hours for this.

### Changed

- Moon: the share of destroyed defenses that goes to the debris field is set in a select of its own, next to the fleet's, instead of a checkbox that gave the defenses the fleet's share. It starts at 0%, as in most universes; settings saved with the checkbox switched on take the fleet's share, so their results stay the same. The Supra Refractor and the recycler cargo bonus move to a new "Life forms" tab of the creation parameters. <!-- site -->
- Graviton: the officers' energy bonus is set with a checkbox per officer, as in production, instead of a choice between none, the engineer and all officers; the engineer gives +10% and all five together +12%, as before. Settings saved with the old choice are read into the checkboxes. The solar and fusion plants and the solar satellites can also be set to 0%. <!-- site -->
- Terraformer: the officers' energy bonus is set with a checkbox per officer, as in production, instead of a choice between none, the engineer and all officers; the engineer gives +10% and all five together +12%, as before. Settings saved with the old choice are read into the checkboxes. The solar and fusion plants and the solar satellites can also be set to 0%. <!-- site -->
- Costs: the research lab field is always one planet's lab now, and the research network has a checkbox of its own next to it, kept with the other settings. Switched on, it shows the level the network reaches, followed by the button of the dialog where the network is set up; switched off, research uses the lab field alone - a lab of 0 included, which used to be quietly made up from the dialog's table. With the network on, only the table counts: when none of its labs meets a research's requirement, that research cannot run, rather than falling back to the lab field, and with no start planet ticked the network starts on the best lab, in the dialog and on the page alike. Confirming the dialog no longer writes the network's combined level into the lab field, where after a reload it passed for a single lab. <!-- site -->

### Fixed

- Expeditions: a link naming a universe picks the "strongest player" entry the universe's top score falls into. The limits read from 1.000.000 on were ten times the ones the entries show, so a top score of 5.000.000 picked "< 1.000.000" and anything up to 1.000.000.000 stayed below "> 100.000.000". <!-- site -->
- Costs: the note on building the Robotics or Nanite Factory no longer opens for a row of the multiple-levels tab whose "from" and "to" levels are the same, since such a row builds nothing. <!-- site -->
- Construction queue: the finish time readout is named by its label, so a screen reader announces what it shows.
- LF costs: every input of the page has a name a screen reader announces - the crystal and deuterium exchange rates, the level fields of the build tables, the available resources and the technology selects - and the note at the bottom is no longer laid out as a table.
- Moon: the captions of the results, expenses, recycling and phalanx readouts and the per-unit "units for the maximum chance" counts are no longer form labels with nothing to label, and the fleet and defense grids are marked as layout rather than data tables.
- Graviton: the percentage selects of the solar plant, the fusion plant and the solar satellites and the available deuterium field have a name a screen reader announces, the captions and energy readouts are no longer form labels with nothing to label, and the plant, result, expense and recycling grids are marked as layout rather than data tables.
- Construction queue: the confirmations and warnings of the profile dialogs are headed in the page language instead of the English "Attention" - the profile dialogs now bring their heading with them rather than relying on the page to set it.
- Flight: a two-digit planet position no longer loses its edges in the coordinate fields, and the three-digit system no longer loses a pixel - the fields keep their width but take a narrower inner padding. <!-- site -->
- Flight: importing an alliance class from the API 2 export or a spy report now reads the game's ids as 1 warrior, 2 trader, 3 researcher. The importer had the warrior and the researcher swapped, so a warrior alliance arrived as none and a researcher alliance as warriors - quoting holding missions 10% fast. <!-- site -->
- LF costs: demolishing a Rock'tal building now gets the Megalith and Mineral Research Centre discount, as in the game; it used to cost the full price. The energy a life-form building needs no longer drops with the ion technology, which in the game only discounts a demolition. A building or research under a cost reduction could also come out one unit cheaper than in the game, because the base cost was rounded down before the discount was applied; the reduced cost is now rounded once, as the game does. <!-- site -->
- Costs: the build-time warning shown when a Robotics or Nanite factory is planned now points at the hint icon in the first cell of those two rows, and shows the icon itself; it used to refer to "the note in the first row of the table", which no row carries.
- Tooling: `scripts/new-calculator.js` no longer fails to sync the new calculator's translations when run from outside the repository root; it starts its helper scripts with the running node binary instead of looking `node` up on `PATH` through a shell.
- Flight: deleting a saved profile whose name contains a quote no longer fails; the entry is removed like any other. A name carrying a quote - an export pasted into the name field, say - broke the option lookup, which passed the stored key into a CSS selector.
- Sidebar: the wiring that runs on `DOMContentLoaded` returns when the Bootstrap bundle is missing, instead of throwing a `ReferenceError` out of the handler. The bundle is served from our own origin, so this only covers a request that failed; nothing in the handler works without the bundle anyway, so the step only keeps the failure off Hawk. The click handler above it already carried the same guard.

> **RU:** Во всех калькуляторах появились профили игрока. Профиль хранит данные аккаунта OGame — планеты и луны, исследования, офицеров, классы, бонусы форм жизни — и заполняется импортом из скрипта Origin Exporter или вручную. Калькуляторы берут из него нужные значения и уровни выбранной планеты; изменённое поле помечается и одним щелчком возвращается к игровому значению. Профили хранятся в браузере, их можно сохранить в файл и восстановить.<br>Терраформер: добавлено снижение стоимости от Терраформера форм жизни. Луны: доля обороны в обломках задаётся отдельно. Гравитон и Терраформер: бонус офицеров — флажок на каждого. Стоимость: у сети исследований свой флажок.

## [2026-10-13] - site entry 67

### Fixed

- Costs and LF costs: the points a build or research awards no longer drop with life-form cost reductions (the Megalith, the Mineral Research Centre and the research cost reductions). The game counts points from the full cost, so the points total now ignores the discount, as the points refunded on a demolition already did. <!-- site -->

> **RU:** Калькулятор стоимости и калькулятор стоимости для Форм жизни: очки за постройки и исследования больше не уменьшаются от скидок на стоимость (Мегалит, Центр исследования минералов, снижение стоимости исследований). Игра начисляет очки по полной стоимости, и теперь калькуляторы считают так же.

## [2026-10-11] - site entry 66

### Changed

- Flight: the parameters are regrouped so each tab holds one kind of setting. The universe's deuterium consumption factor and the General's fuel discount moved from "General" to "Universe", next to the other values the server data fills in; the first is now labelled "Universe deuterium consumption" so it no longer reads like a life-form bonus. The manual fleet-speed override moved from "Universe" to the Ships section, above the ship grid whose speeds it replaces. The two mutually exclusive alliance-class checkboxes - "Traders" under the parameters and "Warriors" above the results table - are one radio group on "General": none, Traders or Warriors. The saved-settings selector above the tabs, in flight and in production, is now labelled "Profile" instead of a third "Universe", and its prompts and confirmations speak of a profile. <!-- site -->

- Site: Bootstrap 5.3.8 and Bootstrap Icons 1.11.0 are served from the site itself (`www/vendor/`) instead of cdn.jsdelivr.net. PageSpeed Insights put the render-blocking CSS at 1.2 s of a mobile first visit, half of it the two jsdelivr stylesheets, which each first visit had to open a second origin for - DNS and TLS included; on our own HTTP/2 connection they ride along with the page. The files are committed copies of the versions `package.json` now pins, made by `make vendor` (`scripts/vendor-assets.js`), and `make check` fails when the two disagree; Dependabot proposes new versions monthly. Every page head takes them from one include, `www/vendor_bs.tpl`, instead of four tags repeated in eleven templates, and the e2e fixture that cached the CDN files is gone.

### Fixed

- Sidebar: a first visit no longer opens the changelog. Without a saved "last seen" release the code assumed entry 42, so every new visitor - and every PageSpeed Insights run, where the dialog came out as the largest paint at 4.8 s on mobile - was greeted with two dozen past releases. Now a first visit only records the current release, and the dialog keeps showing returning visitors what they missed.

- Site: pages render sooner and repeat visits no longer re-request every stylesheet and script. The Apache host that took over both domains on 2026-10-10 sent no `Cache-Control` or `Expires` for static files - the old nginx account had sent a day - so every page view revalidated some 27 files over HTTP/1.1. `www/.htaccess` now has stamped CSS and JS (every one carries `?v=<mtime>`) kept for a year as `immutable` and images for a month, in an `IfModule` block that is a no-op where `mod_expires`/`mod_headers` are not loaded. The page scripts load with `defer`, and the inline blocks that read their globals are `type="module"`, which runs them after those scripts in the same order as before, so a parser-blocking script no longer holds up the first paint - on a throttled mobile profile that delay was 1.1 s of a 1.3 s LCP. The icon font is preloaded instead of being discovered only once its stylesheet has loaded. The new-calculator generator emits the same head. Because the first paint now comes before the scripts initialize the form, a page a little taller than the window could lose its scrollbar when initialization collapsed a section and jump sideways (CLS 0.14 on flight with classic Windows scrollbars); `html { scrollbar-gutter: stable }` in `common_bs.css` keeps the scrollbar width reserved, bringing it back to 0.02.

> **RU:** В Калькуляторе полётов перегруппированы параметры. На вкладку «Вселенная» переехали расход дейтерия во вселенной и бонус Генерала к потреблению дейтерия — это настройки сервера, они заполняются вместе со скоростями флота. Поле «Задать скорость флота» теперь в разделе «Корабли», над списком кораблей. Классы альянса «Скупщики» и «Воины» объединены в одну группу «Класс альянса» на вкладке «Общие».<br>В калькуляторах полётов и производства селектор сохранённых настроек называется «Профиль».

## [2026-10-10] - site entry 65

### Added

- Monitoring: browser errors on every page are reported to Hawk (hawk.so), so a script failure a visitor hits no longer goes unseen. The tracker loads only where the host's `.env` sets `HAWK_TOKEN` - production and the standby - and reports only errors our own scripts are involved in, tagged with the deployed commit, the host and the page language. The tracker script loads `async`, so the CDN never holds up rendering; errors thrown before it arrives are buffered and handed over once it is up. Each page load gets a throwaway user id, so Hawk stores nothing in the visitor's browser and needs no cookie consent. The privacy policy describes what a report contains.

- Site: short calculator addresses. Every calculator now lives at `/<lang>/<calc>` - `https://proxyforgame.com/ru/costs` instead of `https://proxyforgame.com/ru/ogame/calc/costs.php` - and the sidebar, the language menu and the in-page links use them. The old `.php` addresses keep working forever: they answer with a permanent redirect to the new one, keeping the language prefix and the query string, so bookmarks, forum links and the spy-report `SR_KEY` links all still land on the right page. An address without a language prefix (`/costs`) is sent to the visitor's own language, and a trailing slash is dropped. The built-in PHP server behind `make serve`, Docker and CI now runs `scripts/dev-router.php`, which does what `www/.htaccess` does on Apache, so the `/<lang>/` addresses work locally too. <!-- site -->

### Changed

- Site: the cookie notice and the Yandex Metrica counter now run on `proxyforgame.net` as well as on `proxyforgame.com`; before, the standby showed visitors no cookie notice at all and was missing from the statistics. Both hosts are listed in one place, `www/hosts.inc.php`, and local development, CI and the e2e suite still run without either. The notice now says what the cookies are for - the values entered in the calculators, and Yandex Metrica's visit statistics - instead of a vague "personalize content", and the privacy policy describes Yandex Metrica in place of Google Analytics, which the site no longer runs, and names `https://proxyforgame.net` as the Service.

### Fixed

- Site: the costs, flight and trade pages answer about half a second sooner on production. Each page view read the country and universe lists from the database with one query per country - some 28 round trips to a database that sits on another machine on production - and costs joined flight and trade in doing so when its universe picker went live on 2026-10-04, which Yandex Metrica shows as its time to first paint doubling that day. The lists are now read in two queries for every language at once and kept in a file cache in the system temp directory for an hour, so a page view normally does not query them at all; `trade.php` uses the same loader as the other two instead of its own copy of the query.

- Site: CSS and JS updates now reach visitors of `proxyforgame.net` as soon as they are deployed. Every page stamps its stylesheets and scripts with the file's modification time so the browser fetches a fresh copy after a change, but the templates found the files through a hardcoded Windows path on any host other than `proxyforgame.com` - so on the standby, under `make serve` and in Docker every stamp came out empty or `0`, and a browser could keep running a stale script against a newer page. The path is now taken from where the template itself sits - in the page templates, the sidebar and the new-calculator generator.

- Deploy: `pfg-sync` no longer rolls a host back when GitHub's runs API misreports the tip. Now and then the API answers "no successful run" for a commit that has one, and since 2026-09-28 every such answer reset the host to the previous commit until the next run put it back - production several times a day for an hour, the standby for five minutes at a time. Green mode now stops its walk at the commit already deployed and takes it without asking, so it only ever rolls forward (going back is the rollback pin's job) and an idle reconcile makes no API call at all. The watchdog asks twice before it counts a commit as not green, after the same false answer failed its run on 2026-10-05.

> **RU:** Калькуляторы получили короткие адреса: например, proxyforgame.com/ru/costs вместо proxyforgame.com/ru/ogame/calc/costs.php. Старые ссылки и закладки продолжают работать и сами ведут на новые адреса.

## [2026-10-04] - site entry 64

### Added

- Build: a Docker Compose stack for local development. `docker compose up -d` (or `make docker-up`) serves the site on `http://localhost:8000` with a MariaDB seeded from `schema.sql` and the changelog fixture and migrated by `deploy/pfg-migrate` - the same files the deploy uses. The PHP container runs the built-in server, exactly as `make serve` and CI do. WAMP stays supported and unchanged; the production hosts and CI keep their own setup. See `docs/adr/0002-docker-local-dev.md`.

- Costs: a country and universe picker on the Common tab, which fills in both speeds. A universe's research speed is its economy speed multiplied by the research divisor - Buzz DE runs at 5 x 3 = 15, not 10 - and nothing on the page said so, so a player there was quoted research times half again too long while his building times were right. Both speed fields stay editable; the picker only spares the player working the number out, and a hint beside the research speed now spells the rule out. While a universe's settings are being fetched, the settings panel is covered with a "Fetching data..." overlay, as on the flight calculator, so a speed cannot be changed only to be overwritten by the answer. The settings come from the same service the flight calculator already uses, and the universe lists the two pages build are now one include. <!-- site -->

### Fixed

- Build: a real environment variable now overrides a value of the same name in `.env` (`www/db.connect.inc.php`), which is the 12-factor order, so `docker compose` can point the app at its `db` service without the bind-mounted `.env` winning. Inert on the hosts and in CI, where nothing sets a conflicting variable. `make serve` also honours a customised `.env` again, because the Makefile no longer exports the `DB_*` defaults globally - only `db-seed` and `db-migrate` do.

- Flight: the deuterium column now matches the game for a general with life forms. Two things were wrong. The Mechan General Enhancement deepened the general's discount by a fifth of the percentage entered - speed and cargo were moved onto the full scale when the enhancement was added, the fuel column kept the old one. And the class discount and the ship's own life form discount were multiplied together, where the game adds the two percentages and stops the sum at 90%. A player with a 62,88% enhancement was quoted 6.530 deuterium against the game's 1.708 on a recycler run; that run now reads 1.708. Pinned against three flights he measured in-game and the published server settings of his universe, which supply the two dropdowns the page cannot know on its own.

- Flight: the deuterium column now matches the game to the unit on every flight the reporter measured, not just the first. Two roundings were off. A ship whose fuel falls below one unit after the universe factor and the discounts was flying free, where the game charges it a whole deuterium - the espionage probe and the death star both sit on a base consumption of 1, and a fleet carries them in tens of thousands. And the ship types were summed as fractions and rounded once at the end, where the game settles each type on a whole number of its own first and never below one, so a single ship beside a million is a unit rather than a rounding error. His whole fleet now reads 690.814 against the game's 690.814, and his two-ship experiment 1.141 against 1.141.

- Flight: importing an account whose alliance runs the warrior class now ticks that bonus. Both importers - the API 2 export and the spy report - only ever looked for the trader, so a warrior alliance arrived as no alliance at all and the fleet was quoted 10% slow. The two boxes also follow the import now rather than being left as they were found.
- Flight: a spy report import no longer blanks the general's deuterium discount. The value was scaled by ten instead of a hundred, and 2,5 matches none of the options the select carries, so the field came out of the import showing nothing.
- Flight: the warrior alliance bonus now survives a page reload. The checkbox was read on every recalculation but never written to the stored settings, so it came back cleared and the fleet was quoted 10% slower than the one that had been set up; the trader box beside it has always been kept.
- Flight: an import no longer empties a dropdown it cannot fill. The universe settings were assigned straight to the select, and a select holds only the values the page put into it, so a figure with no matching option - a spy report that gives the deuterium consumption factor as 0, say - left the field blank instead of the choice that was already there. The import now picks an option only when the list carries it.
- Flight: the cargo hold of a big fleet is no longer overstated. The fraction left over after the hyperspace technology, class and life form bonuses was dropped once from the fleet total, where the game drops it from each ship's hold before multiplying by the count - so the error grew with the fleet: 66.664 recyclers were credited with 53.330 units of cargo the game does not give them. All three fleets a player sent in now match the game to the unit.
- Trade: the exchange rates now survive a page reload. The settings store in `www/js/utils.js` serialized to a `key;value,` string that never escaped the comma, so the nested `rates` object was split on the commas inside its own JSON, `JSON.parse` threw on load (a `SyntaxError` in the console on every visit), and the rates silently fell back to their defaults. `saveToCookie` now writes a JSON document and `loadFromCookie` reads either format - the pre-JSON payload still in a returning visitor's storage keeps working. Phase 1 of `.claude/plans/settings-serialization.md`; no calculator changed.
- Costs: the reset button now also clears the table of life form research bonuses. The table is kept in the browser apart from the other settings, and the reset never touched it, so the bonuses stayed in place and kept discounting research costs and times - and survived a reload even after being cleared by hand from the fields.
- Build: `scripts/read-mail.js` now validates the host, address and port before opening the IMAP socket - the connection target must be a dotted-quad IPv4, the certificate name a plausible host name, the port in range. Closes an SSRF path SonarCloud flagged from `IMAP_ADDR` / `IMAP_HOST` / `IMAP_PORT` and the DoH response into `tls.connect()`.
- Deploy: `pfg-sync` retries `git fetch` before giving up. GitHub intermittently answered an unauthenticated fetch with a 401 for about an hour on 2026-08-31, and both hosts mailed a deploy-failure alarm for a blip that fixed itself by the next run. The fetch now gets three attempts with a short backoff, and `GIT_TERMINAL_PROMPT=0` turns the credential prompt a 401 provokes into an immediate error rather than a hang.
- Deploy: `pfg-sync` (and `cutover-prod.sh`) force the `git fetch` onto HTTP/1.1. From 2026-09-02 the HTTP/2 `POST .../git-upload-pack` to GitHub started hanging from production - the GET that advertises the refs still succeeds over h2, the POST that negotiates the pack resets, and git falls through to a credential prompt and reports `could not read Username for 'https://github.com'`. So the hourly reconcile mailed a deploy-failure alarm every run even though the site was already on `main`'s tip. It is old libcurl (git 2.30.2, no root to upgrade) against GitHub's current edge; `curl` and the standby's newer git are both unaffected. Pinning HTTP/1.1 sidesteps the broken h2 upload.
- Deploy: `pfg-sync` no longer mails a cascade of alarms when one connection to GitHub stalls. On 2026-10-03 a standby run hung on a network call for over ten minutes - neither `git fetch` nor the API `curl` had a deadline - so the next two five-minute runs gave up waiting for the lock and each mailed "another pfg-sync held the lock", and a third mailed "GitHub API unreachable" for a single unanswered request. The site was never affected. Every network call is now bounded (`timeout 60` on the fetch, `--max-time 20` on the API), API requests get the same three attempts as the fetch, and a timer run that finds the lock taken steps aside quietly - whoever holds it is doing the same job, and a host that stays stuck still shows up as drift in the watchdog. A `--sha` or `--check` run still waits and fails loudly.

- Costs: the life form research bonuses now import from a German game client. The paste parser accepted only a dot as the decimal separator, but the separator follows the game's language, not the site's, and the German client writes "52,38%" - so every fractional value arrived cut off at the comma, and a 0,2% bonus came in as 0. Both separators are read now; neither can be a thousands separator here, because every value on that panel is a percentage below 1000.

- Costs, Production: the character class bonus is now entered as the game shows it. Both calculators multiplied the figure by the life form experience level - 57,35% became 63,09% at level 100 - on the premise that the game's class panel printed the raw research total. It does not: "Discoverer, Total: 57.35%" is the amplified figure, and every bonus listed under it is the base bonus times 1,5735, the level included. The reduction was therefore counted twice, and a research came out several percent too fast. Checked against a measured research rather than reasoning: Laser Technology 13 in a German player's account in Undae, 17 labs totalling level 340, research speed 20, -52,382% from the life form researches, technocrat and Discoverer - the game says 2m 20s, the calculator now says 2m 20s, and the old reading said 2m 17s. The "Lifeform level" field existed only to carry that amplification and is gone from both pages; the hint beside the class bonus now says which value from the game belongs there. The flight calculator was always right and is unchanged. <!-- site -->

- Site: the German and Bosnian versions take a comma as the decimal separator, the way both languages write numbers. Both were configured with a dot, so a German player could not type a fractional value into any field on any of the ten calculators - a comma was swallowed and 57,35 became 5735 - and every number the site printed back carried the wrong separator. The other nine comma languages were always right, so this only puts the two of them on the path the rest already use. Stored settings are unaffected: they have always been written with a dot, independently of the language.

- Costs: astrophysics now costs what the game asks for. Its price was rounded to the nearest hundred, a rule from an old version of the game, while the game floors it to the unit like every other research - level 5 on en-1 costs 37.515 metal, 75.031 crystal and 37.515 deuterium, where the calculator said 37.500, 75.000 and 37.500. The error grows with the level and adds up over a range. The special case is gone, and astrophysics goes through the same formula as the rest, with the 1,75 growth factor it already carried.

- Flight: the warrior alliance bonus now speeds the fleet up only on a holding mission, as in the game. With the box ticked, every mission - attack, transport, moon destruction's speed column included - was quoted 10% faster than it flies; the box can stay ticked now and only the holding mission picks it up.
> **RU:** Калькулятор стоимости: на вкладке «Общие» теперь можно выбрать страну и вселенную — скорость экономики и скорость исследований подставятся автоматически.<br>Калькуляторы стоимости и производства: бонус класса теперь вводится как значение «Всего» из таблицы OGame, поле уровня формы жизни убрано — раньше бонус учитывался дважды.

## [2026-09-01] - site entry 63

### Added

- Trade: a fifth way of splitting a mixed purchase - a percentage of the resource being *sold*, rather than of what comes back. Selling 1.000.000 deuterium at 50% now buys what 500.000 deuterium of metal and 500.000 of crystal are worth, which is how the split is usually thought about; the existing percentage and proportion modes divide the resources received. Shares in the link as `msrc`. <!-- site -->
- Build: `make mail` reads the mailbox the contact forms deliver to, so feedback can be gone through without opening Gmail. Read-only over IMAP - the mailbox is only ever examined, never modified - with filters for the messages the forms send, a date, a Gmail search, or one message by id. Credentials are an app password in `.env`.
- Deploy: versioned database migrations. SQL files in `db/migrations/` are applied to both hosts by `pfg-sync` before the smoke test and tracked in a `schema_migrations` table; a failed migration rolls the deploy back. Replaces applying every schema change by hand over SSH.
- Deploy: the watchdog now catches `webhook.php` drifting on production. The GitHub receiver lives outside the checkout, so a deploy never updates the running copy and a change to it had to be reinstalled by hand with nothing warning when that was forgotten. `ajax.php?service=health` publishes the sha256 of the installed receiver - the digest only - and the watchdog compares it against `deploy/webhook.php` at the commit that host reports as deployed, so a rollback does not read as drift.

### Fixed

- Moon, expeditions, graviton, queue and terraformer: the label on a blue sub-panel was wrapped in `<b>` and rendered heavier than the grey section header above it. The wrapper is gone and both now render at the same weight, matching the cost calculators.
- Deploy: a dispatched rollback no longer undid itself. Both hosts also reconcile against `main` on a timer, and that walk climbed straight back to the newest green commit - within five minutes on the standby, and on production at the next hourly run, so the rollback lever held for at most 59 minutes there. A rollback now pins both hosts to the commit it names, and the pin lapses by itself once `main` moves, so landing the fix is all it takes to resume rolling forward.

> **RU:** Калькулятор торговли: покупку теперь можно разделить по проценту от продаваемого ресурса, а не от получаемого. При продаже 1 000 000 дейтерия с долей 50 % металл и кристалл считаются как половины по 500 000 дейтерия.

## [2026-08-30] - site entry 62

### Changed

- Sidebar: the full changelog dialog now shows ten entries per page with a previous/next pager instead of one long scroll. The pager is hidden when everything fits on one page, so the "something changed since your last visit" popup is unaffected.

### Fixed

- Flight: the "Destruction" mission showed the single 100% row of the flight-times table. The fixed speed of 310 that OGame 12.9.0 gave the mission is its speed at 100%, and the fleet can still be sent at a lower percentage, so the table holds all of its speed steps again and the deuterium follows the throttled trip. 
- Production: the crawler production bonus grew without limit; in the game it is capped at 50% of a mine's base production, regardless of crawler count or the 150% overload. The calculator now applies that ceiling, so it no longer over-states production for a Collector running crawlers at 150% with high mines. <!-- site -->

> **RU:** Калькулятор производства: бонус Гусеничников к добыче теперь ограничен 50 % производства шахты, как в игре.

## [2026-08-16] - site entry 61

### Added

- Flight: the flight-times table now says why it has nothing to show instead of standing empty - either that no ships have been entered, or that the coordinates are out of range. The message links to the field to fill in, opening the section it is on when that section is collapsed.
- Flight: a "Moon destruction" mission type (labelled "Destruction" on the page), flying at the fixed speed of 310 that OGame 12.9.0 introduced for that mission - a Death Star with hyperspace drive 7 in a 1x universe. Drive levels, the player class, the alliance and life form bonuses and the universe fleet speed no longer change the flight time, the deuterium is charged at that same speed, and the speed percentage cannot be picked, so the table holds the single 100% row and the manual speed override is greyed out. <!-- site -->

### Fixed

- Expeditions, Flight: pasting text into the API 2 field that is not an export from the game, but happens to be JSON carrying a "ships" or "researches" block, counted as a successful import. In the expeditions calculator it cleared the whole cargo-bonus table and kept a bonus report pasted alongside it from being read; in the flight calculator it cleared every ship count and bonus field. Both now recognize an export by the ships and researches they have a field for, and report anything else as unreadable without touching what is on the page.

> **RU:** Калькулятор полётов: добавлен тип миссии «Уничтожение луны» (на странице — «Уничтожение»). С версии OGame 12.9.0 флот в такой миссии летит с фиксированной скоростью 310 — уровень привода, класс игрока и скорость вселенной на время полёта больше не влияют.

## [2026-08-10] - site entry 60

### Added

- Costs: the Common tab now has an "Alliance class is 'Traders'" checkbox, so the +5% alliance mine output bonus is included in the hourly production shown on the "One item, multiple levels" tab, matching the production calculator. <!-- site -->

### Fixed

- LF costs: the Humans research "Supercomputer" used a cost growth coefficient of 1.3, while the game grows it by 1.2; every level above the first was overcharged (level 10 alone by more than 25M metal).
- Costs: a research the Research Lab level is too low for is reported as impossible, but the Discoverer class still saw the 750 Dark Matter minimum in the DM column of such a row; the column now stays at 0 when there is nothing to speed up.
- English locale: four spelling mistakes in the English text, in the ship-bonus reader error ("Couln't"), in the misspelling-report and e-mail dialogs ("Lets correct it") and in the production table header ("Enchanced").

> **RU:** В калькуляторе стоимости на вкладке «Общие» появился флажок «Класс альянса — "Скупщики"». Бонус +5% к добыче шахт теперь учитывается в почасовой добыче на вкладке «Один элемент - неск. уровней» — так же, как в калькуляторе добычи.

## [2026-08-07] - site entry 59

### Added

- Costs: the Life Forms tab now has a field for the Rock'tal Collector Enhancement and a life form level beside it, so the Collector class bonus is no longer stuck at its base 25%. It feeds both the Small and Large Cargo capacity behind the "Transports needed" row and the hourly production on the "One item, multiple levels" tab. The Discoverer class bonus got its own Kaelesh life form level in the same way. <!-- site -->

### Changed

- Flight: alerts and confirmations (spy report import, own API import, universe and fleet save/load/delete) now show as an in-page dialog instead of the browser's native alert/confirm popup.
- Production: alerts and confirmations (planet add/remove, universe save/load/delete, cloning planet data) now show as an in-page dialog instead of the browser's native alert/confirm popup.
- Costs: the Life Form research bonuses import error now shows as an in-page dialog instead of the browser's native alert popup.
- Expeditions: the cargo-bonus import error now shows as an in-page dialog instead of the browser's native alert popup.
- LF costs: a corrupted settings cookie now reports the error as an in-page dialog instead of the browser's native alert popup.
- Trade: startup and settings-load exceptions now report as an in-page dialog instead of the browser's native alert popup.
- Costs: asking for a research the entered Research Lab level is too low for now raises that level to what the research requires and says so in a notification, instead of only reporting that the research is impossible. A lab level computed from the Intergalactic Research Network is left untouched and still reports the requirement. <!-- site -->
- Costs: the Discoverer class bonus is no longer capped at 100%, matching the production calculator, and its tooltip now names the research it comes from.



### Fixed

- Production: the "Crawlers boost" tooltip named the lifeform research in English regardless of locale; it now uses the translated tech name.
- Flight: clicking the spy report import button with an empty code field sent a request to the server anyway; it now shows a notification asking for a code instead.
- Costs, Flight, Expeditions: modal dialogs (Life Form research bonuses, own API import) now consistently place the Cancel button on the left, matching every other dialog on the site.
- Flight, Costs: the captions of the Class, Circular universe and Mission speed groups dropped onto a line of their own instead of staying beside the controls they label.
- Flight: in the Ships panel the names, speeds and count fields of the fifteen ships no longer lined up in columns, and in the parameters panel the SR_KEY field stretched across the whole panel instead of ending where the universe row above it does.

> **RU:** В калькуляторе стоимости на вкладке «Формы жизни» добавлены поля для исследований, усиливающих классы игрока: «Улучшение Рок’тал для Коллекционера» и «Улучшение Кэлиш для Исследователя», у каждого свой уровень формы жизни. Бонус класса Коллекционер теперь учитывается во вместимости МТ и БТ в строке «Для доставки требуется» и в почасовой добыче на вкладке «Один элемент - неск. уровней».<br>Там же: если для выбранного исследования не хватает указанного уровня Лаборатории, калькулятор теперь сам поднимает её до нужного уровня и сообщает об этом, вместо того чтобы просто отказать в расчёте. Уровень, рассчитанный через Межгалактическую исследовательскую сеть, при этом не меняется.

## [2026-08-03] - site entry 58

### Added

- Build: the database schema validator compares the column types and nullability in `schema.sql` against the live database.
- Flight: when the universe settings or the map of populated systems cannot be loaded, a notification now says so; until now the panel silently kept its default values and the flight was computed from them. <!-- site -->

### Fixed

- Production: the "Crawlers boost" field only increased crawler production; in the game the same percentage (from the Ion Crystal Modules lifeform research) also reduces crawler energy consumption, which the calculator now applies as well. <!-- site -->
- Build: the database schema validator looked for `schema.sql` under `www/` and matched `SqlQuery` where the helper is `sqlQuery`, so it found neither the schema nor a single query and never validated anything.

- Sidebar: the changelog now loads for Bosnian, which the language whitelist rejected outright.
- `schema.sql`: `population_data` was missing `population_all` and `updated_at`, the two columns `get_population.php` has been writing and `ajax.php` reading, so on any database built from the schema the populated-systems query failed outright.
- Sidebar: when a message could not be sent, the dialog went blank with both buttons hidden and no way to tell whether it had gone out; the misspelling and e-mail forms now say that sending failed and let you try again.
- `schema.sql`: `change_descriptions.description` is `varchar(1024)`, the width production has.
- Flight, Production: an unterminated `<` in a saved universe or planet name passed the tag stripper untouched and reached the page as markup; the name now keeps its text and loses the `<`.
- Sidebar: the two failure messages of the misspelling and e-mail dialogs were English in all thirteen locales and are now translated; the English of "sending failed" also names what could not be sent, which the report dialog got wrong in three locales and vaguely right in the rest.

> **RU:** Калькулятор полёта: теперь показывается предупреждение, если не удалось загрузить настройки вселенной или карту заселённых систем — раньше расчёт молча использовал значения по умолчанию.<br>Калькулятор производства: бонус гусеничников (технология «Модули ионизированных кристаллов») теперь снижает их энергопотребление на тот же процент, что и раньше давал только прирост добычи.

## [2026-08-02] - site entry 57

### Added

- Production: fields for the bonus of the 18th Rock'tal technology. <!-- site -->

> **RU:** В Калькулятор производства добавлены поля для учёта бонуса от 18й технологии Рок'тал.<br> Если калькулятор всё ещё считает неправильно, пожалуйста, напишите мне в Discord или через форму обратной связи на сайте, указав ваш email.

## [2026-07-30] - site entry 56

### Added

- Moon: the Supra Refractor, the moon size details and the creation chance in the moon creation section. <!-- site -->
- Moon: a section for the Sensor Phalanx calculations. <!-- site -->
- Expeditions: import the ships' cargo capacity bonuses from the API 2 string on the Fleet page. <!-- site -->

### Changed

- Moon: migrate to the new framework. <!-- site -->
- Expeditions: migrate to the new framework. <!-- site -->

> **RU:** Калькулятор лун переведен на новый фреймворк. В раздел расчета создания луны добавлены учёт Рефрактора Супра и вывод подробностей о размере и шансе на создание. Создан новый раздел с расчётами, относящимися к Сенсорной Фаланге.<br>Калькулятор экспедиций также переведен на новый фреймворк. Там добавлена возможность импорта бонусов к грузоподъёмности кораблей из строки API 2 со страницы "Флот".

## [2026-07-27] - site entry 55

### Added

- Flight: search for save spots with a one-way flight only. <!-- site -->
- Flight: a fleet recall tab in the arrival time panel. <!-- site -->

### Changed

- Flight: migrate to the new framework. <!-- site -->

> **RU:** Калькулятор времени полёта переведён на новый фреймворк. В него добавлена возможность поиска точек сейва с полётом только в одну сторону. На панель расчета времени прибытия добавлена вкладка с расчётом отзыва флота.

## [2026-07-24] - site entry 54

### Added

- Graviton and Terraformer: Life Form bonuses. <!-- site -->

### Changed

- Graviton and Terraformer: migrate to the new framework. <!-- site -->

> **RU:** Калькуляторы Гравитационной технологии и Терраформера переведены на новый фреймворк. Теперь они учитывают бонусы Форм Жизни.

## [2026-07-22] - site entry 53

### Added

- Production: Life Form bonuses. <!-- site -->
- Production: priority mine upgrades on the All planets tab. <!-- site -->

### Changed

- Production: migrate to the new framework. <!-- site -->

> **RU:** Калькулятор производства переведен на новый фреймворк. Теперь он учитывает бонусы Форм Жизни. Также на вкладке "Все планеты" там добавлен раздел с приоритетными апгрейдами шахт.

## [2026-07-17] - site entry 52

### Added

- Flight: import API 2 data from the Fleet page, from a button next to the espionage report import. <!-- site -->

> **RU:** В Калькулятор полётов добавлена возможность импорта данных API 2 со страницы "Флот". Кнопка для открытия окна импорта размещена справа от кнопки импорта шпионского доклада.

## [2026-07-16] - site entry 51

### Added

- Costs: a field for the Life Form bonus to research speed of the Researcher class. <!-- site -->
- Costs: the bonuses that reduce research cost and time, listed in the Full table on the Lifeforms tab. <!-- site -->

> **RU:** В калькулятор стоимости добавлено поле для учёта бонуса Форм жизни к ускорению исследований для класса Исследователь. Также в этот калькулятор добавлен учёт различных бонусов для снижения стоимости и времени исследований, см. "Полная таблица" на вкладке "Формы жизни" в параметрах калькулятора.

## [2026-07-11] - site entry 50

### Added

- Trade: fields for the Life Form bonuses to transport cargo capacity. <!-- site -->

### Changed

- Queue: migrate to the new framework. <!-- site -->

> **RU:** В торговый калькулятор добавлены поля для учёта бонусов Форм Жизни к грузоподъёмности транспортов.<br>Калькулятор очереди строительства переведен на новый фреймворк.

## [2026-06-27] - site entry 49

### Added

- Costs: fields for the Life Form bonuses to transport cargo capacity. <!-- site -->

> **RU:** В Калькулятор стоимости добавлены поля для ввода бонусов Форм Жизни к грузоподъёмности транспортов.

## [2026-05-05] - site entry 48

### Added

- LF costs: the third building of each Life Form in the parameters panel. <!-- site -->
- LF costs: a tooltip with the construction energy next to the second building's name. <!-- site -->

### Changed

- LF costs: migrate to the new framework. <!-- site -->
- LF costs: pick a single research into the table from a dropdown instead of listing them all; the dropdown on the third tab holds the researches of every Life Form. <!-- site -->

### Removed

- LF costs: the Energy column from the tables - energy is not required for construction or research. <!-- site -->

> **RU:** Калькулятор стоимости для Форм жизни переведен на новый фреймворк. Также в нём внесены следующие изменения:<br>-на панель параметров добавлены третьи здания каждой Формы жизни<br>-из таблиц убран столбец "Энергия", т.к. для строительства и исследования энергия не требуется; исключение - второе здание, для него возле названия в таблице добавлена подсказка с указанием необходимой для строительства энергии<br>-на вкладках с исследованиями вместо отображения всего списка для выбранной в параметрах Формы жизни добавлены выпадающие списки, позволяющие выбрать и добавить в таблицу конкретное исследование; на третьей вкладке в выпадающем списке одновременно присутствуют все исследования всех Форм жизни

## [2026-05-04] - site entry 47

### Added

- Costs: exchange rate inputs; the cost in standard units now takes them into account. <!-- site -->

> **RU:** В Калькулятор стоимости добавлены поля для ввода курсов обмена. Стоимость в стандартных единицах теперь рассчитывается с учётом этих курсов.

## [2026-04-30] - site entry 46

### Added

- Costs: a column with the cost in standard units. <!-- site -->

> **RU:** В таблицы Калькулятора стоимости добавлен столбец со стоимостью в стандартных единицах.

## [2026-04-12] - site entry 45

### Added

- Costs: parameters for the Life Form bonuses. <!-- site -->
- Costs: a resource delivery calculation that accounts for the resources already at the destination. <!-- site -->
- Costs: fields for the cost of several copies of the same building. <!-- site -->

### Changed

- Costs: migrate to the new framework. <!-- site -->
- Costs: split the parameters panel into tabs. <!-- site -->

> **RU:** Калькулятор стоимости переведен на новый фреймворк. Также в нём сделаны следующие изменения:<br>-панель параметров разделена на вкладки;<br>-добавлены параметры для учёта бонусов от Форм Жизни;<br>-добавлен расчёт доставки ресурсов с учётом уже имеющихся в месте назначения;<br>-добавлены поля для расчёта стоимости нескольких копий одной и той же постройки.<br>Пожалуйста, дайте мне знать, если что-то рассчитывается не так, как нужно, или есть параметры, которые калькулятор не учитывает.

## [2026-01-30] - site entry 44

### Added

- Flight: country and universe selectors that fetch the universe population data from the public API for the servers where fleets skip empty and inactive systems. <!-- site -->
- Flight: a setting to adjust the empty system count, because the public population data updates once a week. <!-- site -->

### Changed

- Flight: take the total bonus of the 18th Life Form researches instead of the Mechan General's and Rock'tal Collector's enhancement levels. <!-- site -->
- Flight: split the universe speed setting into peaceful, war and holding. <!-- site -->

> **RU:** Калькулятор времени полета был обновлен:<br>1) Вместо уровней Улучшения Мех для Генерала и Улучшения Роктал для Коллекционера, в калькулятор теперь нужно вводить общие бонусы от исследований 18-й формы жизни соответственно.<br>2) Настройка скорости вселенной теперь разделена на мирные, боевые скорости и скорость удержания.<br>
3) Чтобы учесть игнорирование флотом пустых/неактивных систем на некоторых серверах, теперь есть селекторы стран и вселенных. Если выбранный сервер поддерживает пропуск систем, калькулятор будет получать и использовать данные о населении вселенной из общедоступного API.<br>4) Поскольку данные о населении в общедоступном API обновляются раз в неделю, фактическое расстояние между начальной и конечной системами в одной галактике может отличаться. Чтобы учесть это, теперь есть настройка для корректировки количества пустых систем.

## [2025-12-09] - site entry 43

### Added

- Sidebar: a link to the project's code on GitHub. <!-- site -->

### Changed

- Trade: migrate to a modern framework - the first calculator to get the new look, which also renders better on mobile devices. <!-- site -->

> **RU:** Я начал переход на современный фреймворк, чтобы было проще вносить изменения и сайт стал лучше выглядеть на мобильных устройствах. Первым обновление получил Калькулятор торговли. Пожалуйста, попробуйте новую версию и при необходимости дайте мне обратную связь.<br>Кроме того, в боковую панель добавлена ссылка на код проекта на GitHub.

## [2025-11-22] - site entry 42

### Added

- Costs: the Full Numbers setting. <!-- site -->

### Fixed

- LF costs: save the cost and research time reduction settings correctly. <!-- site -->

> **RU:** В Калькулятор стоимости добавлена настройка "Числа полностью". Калькулятор стоимости Форм жизни теперь корректно сохраняет настройки уменьшения стоимости и времени исследований.

## [2025-11-14] - site entry 41

### Added

- Feedback: a link to the Discord server. <!-- site -->

> **RU:** В раздел "Обратная связь" добавлена ссылка на Discord-сервер.

## [2025-11-01] - site entry 40

### Added

- Expeditions: several more Life Form technologies and the resource finder booster. <!-- site -->

### Fixed

- Expeditions: the universe speed setting. <!-- site -->

> **RU:** Калькулятор экспедиций теперь учитывает ещё несколько технологий Форм Жизни, а также бустер поиска ресурсов. Кроме того, в этом калькуляторе исправлена ошибка, связанная с учётом скорости вселенной.

## [2025-10-08] - site entry 39

### Added

- The Expeditions calculator, from an original idea by Vesselin Bontchev. <!-- site -->

> **RU:** Калькулятор экспедиций (исходная идея Весселина Бонтчева) теперь интегрирован на наш сайт

## [2025-10-04] - site entry 38

### Added

- Graviton and Terraformer: the total Life Form bonus to energy production. <!-- site -->

> **RU:** Калькуляторы Терраформера и Гравитационной технологии теперь учитывают суммарный бонус Форм Жизни к производству энергии.

## [2025-10-02] - site entry 37

### Added

- Graviton and Terraformer: the level of the Disruption Chamber. <!-- site -->
- Graviton: set the desired technology level. <!-- site -->

> **RU:** Калькуляторы Терраформера и Гравитационной технологии теперь учитывают уровень Камеры Разрыва. В Калькуляторе Гравитационной технологии теперь можно задать желаемый уровень технологии.

## [2025-02-11] - site entry 35

### Changed

- Flight: rework the Life Form bonuses - copy the ship bonus table out of OGame and paste it into the calculator. <!-- site -->

> **RU:** Переработан учёт бонусов Форм Жизни в Калькуляторе полётов: теперь можно скопировать в OGame таблицу со значениями бонусов кораблей и вставить её в калькулятор.

## [2023-02-22] - site entry 34

### Added

- LF costs: the bonus from the Mineral Research Centre. <!-- site -->

> **RU:** В калькулятор стоимости для Форм жизни добавлен учёт бонуса от Центра исследования минералов.

## [2023-02-16] - site entry 33

### Added

- LF costs: the Megalith bonus. <!-- site -->

> **RU:** В калькулятор стоимости для Форм Жизни добавлен учёт бонуса Мегалита

## [2023-04-26] - site entry 32

### Added

- The cost calculator for Life Form buildings and technologies. <!-- site -->

> **RU:** Добавлен калькулятор стоимости зданий и технологий Форм жизни

## [2023-03-17] - site entry 31

### Added

- Flight: a setting to force the fleet speed, for example from a Sensor Phalanx report. <!-- site -->

> **RU:** В Калькулятор полётов введена настройка, позволяющая принудительно задать скорость флота (например, из отчёта Сенсорной Фаланги)

## [2022-12-02] - site entry 30

### Added

- Flight: the cargo space of Espionage Probes. <!-- site -->
- Flight: save and load the universe settings and the fleet ship list. <!-- site -->
- Flight: Life Form bonuses. <!-- site -->

> **RU:** Доработан калькулятор времени полёта: добавлен учёт грузоподъёмности Шпионских Зондов; добавлена возможность сохранять и загружать настройки Вселенной и список кораблей во флоте; добавлен учёт бонусов Форм жизни.

## [2022-11-26] - site entry 29

### Added

- Trade: mark that the resources have to be delivered to a moon. <!-- site -->

> **RU:** Теперь в Торговом калькуляторе можно указать, что ресурсы нужно доставить на луну.

## [2022-04-14] - site entry 28

### Added

- Costs: the Dark Matter cost of a one-time construction or research time reduction, calculated per row. <!-- site -->

> **RU:** В Калькулятор стоимости добавлен вывод затрат Тёмной Материи на однократное сокращение времени строительства/исследования. Стоимость ускорения постройки зданий и проведения исследований рассчитывается по каждой строке отдельно, а стоимость ускорения строи

## [2022-04-11] - site entry 27

### Fixed

- Trade: restore the automatic update of the universe list from the OGame website. <!-- site -->

> **RU:** Восстановлена работа автоматического обновления списка Вселенных (для Торгового калькулятора) с сайта OGame. Дайте мне знать, если вашей вселенной по-прежнему нет в списке.

## [2022-03-17] - site entry 26

### Added

- The Bosnian translation. <!-- site -->

> **RU:** Добавлен перевод на боснийский.

## [2021-11-11] - site entry 25

### Added

- Production and Flight: a setting for the Traders alliance class bonus. <!-- site -->

> **RU:** В калькулятор производства и калькулятор времени полета добавлен учёт бонуса альянса "Скупщики".

## [2021-11-05] - site entry 24

### Added

- Flight: a setting for the Warriors alliance class bonus. <!-- site -->

> **RU:** В калькулятор времени полета добавлен учёт бонуса альянса "Воины".

## [2021-03-18] - site entry 23

### Added

- Production: the payback calculation for mines and Plasma Technology. <!-- site -->

> **RU:** В Калькулятор Производства добавлен расчёт окупаемости шахт и Плазменной технологии.

## [2021-03-06] - site entry 22

### Fixed

- Production: enter data directly on the All planets tab again. <!-- site -->

> **RU:** В Калькуляторе Производства на вкладке "Все планеты" снова можно вводить данные напрямую.

## [2021-02-24] - site entry 21

### Added

- Production: clone the entered data to all planets. <!-- site -->

> **RU:** В Калькуляторе Производства теперь можно склонировать введённые данные на все планеты. В следующем обновлении будет возвращена возможность прямого редактирования данных на вкладке "Все планеты".

## [2021-02-03] - site entry 20

### Added

- Production: save all settings separately for each universe. <!-- site -->

> **RU:** Калькулятор производства теперь позволяет сохранять все настройки отдельно для каждой вселенной.

## [2021-01-25] - site entry 19

### Added

- Production: set every parameter per planet on the All planets tab. <!-- site -->

> **RU:** Калькулятор производства теперь позволяет указывать все параметры для каждой из планет на вкладке "Все планеты".

## [2020-10-12] - site entry 18

### Added

- Production: the metal production bonus on big planets and the Crawler overload. <!-- site -->

> **RU:** Калькулятор строительства теперь учитывает бонус производства металла на больших планетах и перегрузку Гусеничников.

## [2020-10-05] - site entry 17

### Added

- Flight: the 5% speed increments of the General class. <!-- site -->

> **RU:** Калькулятор времени полёта теперь учитывает 5% шаг скорости для Генерала.

## [2020-08-08] - site entry 16

### Added

- Costs: 20x research speed. <!-- site -->

> **RU:** Добавлена 20-кратная скорость исследования.

## [2020-06-21] - site entry 15

### Added

- The Platinum production boosters. <!-- site -->
- Costs: 18x research speed. <!-- site -->

> **RU:** Добавлены платиновые бустеры производства и 18-кратная скорость исследования.

## [2020-06-02] - site entry 14

### Added

- The energy boosters. <!-- site -->

> **RU:** Добавлены бустеры энергии.

## [2020-04-28] - site entry 13

### Changed

- Costs: raise the maximum research speed to 14. <!-- site -->

> **RU:** Максимальная скорость исследований в Калькуляторе стоимости увеличена до 14.

## [2020-04-05] - site entry 12

### Changed

- A notice on how to report a calculation error; no product change. <!-- site -->

> **RU:** Это не запись об изменении. Я хочу высказать просьбу. Когда вы сообщаете об ошибке в расчетах, пожалуйста, приложите скриншот калькулятора. Если вы видите в OGame одно, а в моём калькуляторе другое, приложите и скриншот из игры. Это не обязательно, но оче

## [2020-03-14] - site entry 11

### Changed

- Production: store an unrealistically large number of planets. <!-- site -->

> **RU:** Калькулятор производства теперь позволяет сохранять неправдоподобно большое количество планет.

## [2020-02-15] - site entry 10

### Changed

- Costs: raise the maximum research speed to 12. <!-- site -->

> **RU:** Максимальная скорость исследований в Калькуляторе стоимости увеличена до 12.

## [2020-01-31] - site entry 9

### Changed

- Production: update for OGame 7. <!-- site -->

> **RU:** Калькулятор производства обновлен для версии 7.

## [2020-01-16] - site entry 8

### Changed

- Costs: update for OGame 7. <!-- site -->

> **RU:** Калькулятор стоимости обновлен для версии 7.

## [2020-01-12] - site entry 7

### Changed

- Graviton and Terraformer: update for OGame 7. <!-- site -->

> **RU:** Калькуляторы Терраформера и Грав. технологии обновлены для версии 7.

## [2020-01-11] - site entry 6

### Changed

- Moon: update for OGame 7. <!-- site -->

> **RU:** Калькулятор лун обновлен для версии 7.

## [2020-01-10] - site entry 5

### Changed

- Flight: update for OGame 7. <!-- site -->
- Flight: the deuterium consumption of the General class is unreliable because of an OGame bug. <!-- site -->

> **RU:** Калькулятор времени полёта обновлен для версии 7.</br>Расчёт затрат дейтерия для класса Генерал ненадежен из-за бага OGame.

## [2020-01-05] - site entry 4

### Added

- Feedback: a link to our Stomt page. <!-- site -->

> **RU:** В раздел "Обратная связь" добавлена ссылка на нашу страницу в Stomt.

## [2020-01-04] - site entry 3

### Added

- Costs: the universe research speed and the increased research speed event. <!-- site -->

### Changed

- Start implementing the changes introduced in OGame 7.0. <!-- site -->

> **RU:** В Калькулятор стоимости добавлен учёт скорости исследования во вселенной и события, ускоряющего исследования.</br>Начаты работы по учёту изменений, введённых версией 7.0.

## [2019-10-20] - site entry 2

### Changed

- The donation widget now accepts USD. <!-- site -->

> **RU:** Виджет пожертвований теперь принимает доллары.

## [2019-10-11] - site entry 1

### Changed

- Raise the maximum allowed number of systems to 550. <!-- site -->

> **RU:** Максимальное допустимое количество систем увеличено до 550.

## [2019-10-05] - site entry 0

### Added

- Start keeping a changelog. <!-- site -->

> **RU:** Начато ведение журнала изменений.
