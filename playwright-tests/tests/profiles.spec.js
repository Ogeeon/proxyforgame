import { test, expect, tooltipBubble, openDialog, openNonProfileDialog, dialogHeader, dialogFooter, toasts } from './base';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Player profiles (ADR-0004) on the production calculator, the first one wired
// to them: importing an account export, editing a profile-owned field and
// restoring the game value, falling back to "no profile", converting an old
// saved set, the backup file and the per-tab active profile; then flight, the
// second: account fields, the locked universe, the departure body and its fleet;
// then the queue and costs: a planet and a moon of the profile as the start
// levels, or as the factories, the lab and the temperature; then the LF costs,
// one planet with its life form and life-form buildings; then graviton, one
// planet with its power plants and satellites.
// The model itself is covered by unit-tests/profiles-core.test.js.

const EXPORT = readFileSync(join(__dirname, '../fixtures/account-export-v1.json'), 'utf8');

test.beforeEach(async ({ context }) => {
    await context.addInitScript(() => {
        localStorage.setItem('lastChange', 'key-value;true,value;99999');
    });
});

/** Pick an action from the profile select (import, create, manage). */
async function chooseAction(page, value) {
    await page.locator('#pf-select').selectOption(value);
}

/** Import the fixture export, picking the first country and universe offered. */
async function importExport(page, text = EXPORT) {
    await chooseAction(page, '__import');
    await expect(page.locator('#pf-import-modal')).toBeVisible();
    await page.locator('#pf-import-text').fill(text);
    await page.locator('#pf-import-go').click();
    // Schema 1 carries no universe: the dialog asks for it.
    const box = page.locator('#pf-import-universe-box');
    if (await box.isVisible()) {
        const country = page.locator('#pf-import-country');
        const codes = await country.locator('option').evaluateAll((o) => o.map((x) => x.value).filter(Boolean));
        if (codes.length > 0) await country.selectOption(codes[0]);
        await page.locator('#pf-import-go').click();
    }
    await expect(page.locator('#pf-import-modal')).toBeHidden();
}

/** @type {Record<string, string> | null} The pfg_* keys an import of EXPORT leaves, once per worker. */
let importedStorage = null;

/**
 * Open `url` as a returning player whose profile is the fixture export: its
 * storage is in place before the page loads, as if imported on an earlier visit.
 * The keys come from one real import per worker, so they are whatever the
 * import writes rather than a copy of the format. A test about the import
 * itself, or about what the calculator holds before one, uses importExport().
 */
async function openWithProfile(page, url) {
    if (!importedStorage) {
        const context = await page.context().browser().newContext({
            baseURL: test.info().project.use.baseURL,
            reducedMotion: 'reduce',
        });
        await context.addInitScript(() => localStorage.setItem('lastChange', 'key-value;true,value;99999'));
        const source = await context.newPage();
        await source.goto('/production');
        await importExport(source);
        importedStorage = await source.evaluate(() => Object.fromEntries(
            Object.keys(localStorage).filter((k) => k.startsWith('pfg_')).map((k) => [k, localStorage.getItem(k)])));
        await context.close();
    }
    // Once per page: a reload, or a test that has already changed the profile,
    // must find what it left behind. The active profile is read from
    // localStorage by a tab that has none of its own.
    await page.addInitScript((entries) => {
        if (localStorage.getItem('test_profile_seeded')) return;
        localStorage.setItem('test_profile_seeded', '1');
        for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
    }, importedStorage);
    await page.goto(url);
    await expect(page.locator('#pf-select'), 'the seeded profile is the active one').not.toHaveValue('');
}

/**
 * The stored profile currently active in this tab: its own choice, otherwise
 * the last one made in any tab - ProfileStore.getActiveId()'s rule.
 */
async function activeProfile(page) {
    return page.evaluate(() => {
        const own = sessionStorage.getItem('pfg_active_profile');
        const id = JSON.parse(own ?? localStorage.getItem('pfg_active_profile') ?? '""');
        return id ? JSON.parse(localStorage.getItem('pfg_profile_' + id) || 'null') : null;
    });
}

function metalMineInput(page) {
    return page.locator('#one-planet-prod tr:not(.lf-row)').nth(2).locator('input');
}

test('the selector starts on "no profile" with the actions listed', async ({ page }) => {
    await page.goto('/production');
    await expect(page.locator('#pf-select')).toHaveValue('');
    await expect(page.locator('#pf-select option[value="__import"]')).toHaveCount(1);
    await expect(page.locator('#pf-planet-row')).toBeHidden();
});

test('importing an export fills the calculator from the profile', async ({ page }) => {
    await page.goto('/production');
    await importExport(page);

    await expect(page.locator('#energy-tech-level')).toHaveValue('14');
    await expect(page.locator('#plasma-tech-level')).toHaveValue('15');
    await expect(page.locator('#geologist')).toBeChecked();
    await expect(page.locator('#is-trader')).toBeChecked();
    await expect(page.locator('#pf-planet option')).toHaveCount(3);
    await expect(page.locator('#max-planet-temp')).toHaveValue('41');
    await expect(metalMineInput(page)).toHaveValue('30');
    await expect(page.locator('#planetsSpin')).toHaveValue('3');
    // Production's own reset would turn every default into an edit of the profile.
    await expect(page.locator('#reset')).toBeHidden();
});

test('an edit becomes an override that can be restored', async ({ page }) => {
    await openWithProfile(page, '/production');

    await metalMineInput(page).fill('31');
    await metalMineInput(page).blur();
    await expect(metalMineInput(page)).toHaveClass(/pf-differs/);
    await expect(page.locator('#pf-overrides')).toHaveText('1');
    let profile = await activeProfile(page);
    expect(profile.planets[0].values['building.1']).toEqual({ game: 30, override: 31 });
    // The edit shows in the all-planets table too.
    await expect(page.locator('#all-planets-prod tr').nth(1).locator('td').nth(4).locator('input')).toHaveValue('31');

    await page.locator('#one-planet-prod .pf-reset').first().click();
    await expect(metalMineInput(page)).toHaveValue('30');
    await expect(page.locator('#pf-overrides')).toBeHidden();
    profile = await activeProfile(page);
    expect(profile.planets[0].values['building.1']).toEqual({ game: 30 });
});

test('the restore button has a Bootstrap tooltip that goes with it', async ({ page }) => {
    await openWithProfile(page, '/production');
    await metalMineInput(page).fill('31');
    await metalMineInput(page).blur();

    const reset = page.locator('#one-planet-prod .pf-reset').first();
    await reset.hover();
    await expect(tooltipBubble(page)).toContainText('In game: 30');
    await reset.click();
    await expect(tooltipBubble(page)).toHaveCount(0);
});

test('the buttons of the manage dialog have a tooltip that goes with the row', async ({ page }) => {
    await openWithProfile(page, '/production');
    await chooseAction(page, '__manage');

    const del = page.locator('#pf-manage-rows tr').first().locator('button').nth(1);
    await del.hover();
    await expect(tooltipBubble(page)).toContainText('Delete');
    await del.click();
    await expect(tooltipBubble(page)).toHaveCount(0);
    await openNonProfileDialog(page).locator('.btn-primary').click();
    await expect(page.locator('#pf-manage-rows tr')).toHaveCount(0);
    await expect(tooltipBubble(page)).toHaveCount(0);
});

test('the overrides badge restores only the ticked values', async ({ page }) => {
    await openWithProfile(page, '/production');
    await page.locator('#param-researches-tab').click();
    await page.locator('#plasma-tech-level').fill('20');
    await page.locator('#plasma-tech-level').blur();
    await metalMineInput(page).fill('31');
    await metalMineInput(page).blur();
    await expect(page.locator('#pf-overrides')).toHaveText('2');

    await page.locator('#pf-overrides').click();
    const rows = page.locator('#pf-reset-rows tr');
    await expect(rows).toHaveCount(2);
    // The account comes first, named and valued as the page shows them.
    await expect(rows.nth(0)).toContainText('Account');
    await expect(rows.nth(0).locator('td').nth(3)).toHaveText('15');
    await expect(rows.nth(0).locator('td').nth(4)).toHaveText('20');
    await expect(rows.nth(1).locator('td').nth(2)).toHaveText('Metal mine');
    await rows.nth(0).locator('input').uncheck();
    await expect(page.locator('#pf-reset-all')).toHaveJSProperty('indeterminate', true);
    await page.locator('#pf-reset-go').click();

    await expect(page.locator('#pf-reset-modal')).toBeHidden();
    await expect(metalMineInput(page)).toHaveValue('30');
    await expect(page.locator('#plasma-tech-level')).toHaveValue('20');
    await expect(page.locator('#pf-overrides')).toHaveText('1');
});

test('a select from the game is marked, and a radio group as a whole', async ({ page }) => {
    await openWithProfile(page, '/production');
    await expect(page.locator('#one-pln-race')).toHaveClass(/pf-bound/);
    await expect(page.locator('#class-0').locator('xpath=ancestor::fieldset')).toHaveClass(/pf-bound/);
    // The first radio is not necessarily the chosen one: it carries no mark.
    await expect(page.locator('#class-0')).not.toHaveClass(/pf-bound/);
});

test('the economy speed is the game\'s, and a changed one survives a reload', async ({ page }) => {
    await page.route('**/ajax.php?*service=serverdata*', (route) => route.fulfill({
        status: 200, contentType: 'application/json', body: JSON.stringify({ speed: '5' }),
    }));
    await openWithProfile(page, '/production');
    const speed = page.locator('#universe-speed');
    await expect(speed).toHaveValue('5');
    await expect(speed).toHaveClass(/pf-bound/);
    // Values only the player sets have nothing to differ from: no mark.
    await expect(page.locator('#exchange-rates-m')).not.toHaveClass(/pf-bound/);
    // The boosters come from the planet's buffs: none active there is a game value of 0.
    await expect(page.locator('#energy-boost')).toHaveValue('0');
    await expect(page.locator('#energy-boost')).toHaveClass(/pf-bound/);

    await speed.selectOption('7');
    await expect(speed).toHaveClass(/pf-differs/);
    await page.reload();
    await expect(speed).toHaveValue('7');
    await expect(speed).toHaveClass(/pf-differs/);

    await page.locator('#universe-speed + .pf-reset').click();
    await expect(speed).toHaveValue('5');
    await expect(speed).not.toHaveClass(/pf-differs/);
    await page.reload();
    await expect(speed).toHaveValue('5');
});

test('a changed universe setting counts in the overrides badge and is restored there', async ({ page }) => {
    await page.route('**/ajax.php?*service=serverdata*', (route) => route.fulfill({
        status: 200, contentType: 'application/json', body: JSON.stringify({ speed: '5' }),
    }));
    await openWithProfile(page, '/production');
    const speed = page.locator('#universe-speed');
    await expect(speed).toHaveValue('5');
    await expect(page.locator('#pf-overrides')).toBeHidden();

    await speed.selectOption('7');
    await expect(page.locator('#pf-overrides')).toHaveText('1');
    await page.reload();
    await expect(page.locator('#pf-overrides')).toHaveText('1');

    await page.locator('#pf-overrides').click();
    const rows = page.locator('#pf-reset-rows tr');
    await expect(rows).toHaveCount(1);
    await expect(rows.nth(0).locator('td').nth(1)).toHaveText('Universe');
    await expect(rows.nth(0).locator('td').nth(3)).toHaveText('5');
    await expect(rows.nth(0).locator('td').nth(4)).toHaveText('7');
    await page.locator('#pf-reset-go').click();

    await expect(page.locator('#pf-reset-modal')).toBeHidden();
    await expect(speed).toHaveValue('5');
    await expect(speed).not.toHaveClass(/pf-differs/);
    await expect(page.locator('#pf-overrides')).toBeHidden();
    await page.reload();
    await expect(speed).toHaveValue('5');
    await expect(page.locator('#pf-overrides')).toBeHidden();
});

test('loading a profile writes no override by itself', async ({ page }) => {
    await openWithProfile(page, '/production');
    await page.reload();
    await expect(page.locator('#energy-tech-level')).toHaveValue('14');
    const profile = await activeProfile(page);
    const overrides = [profile.account, ...profile.planets]
        .flatMap((e) => Object.values(e.values))
        .filter((v) => 'override' in v);
    expect(overrides).toHaveLength(0);
});

test('"no profile" shows the calculator\'s own settings, untouched', async ({ page }) => {
    await page.goto('/production');
    await page.locator('#param-researches-tab').click();
    await page.locator('#energy-tech-level').fill('3');
    await page.locator('#energy-tech-level').blur();
    await importExport(page);
    await expect(page.locator('#energy-tech-level')).toHaveValue('14');

    await page.locator('#pf-select').selectOption('');
    await expect(page.locator('#energy-tech-level')).toHaveValue('3');
    await expect(page.locator('#pf-planet-row')).toBeHidden();
    await expect(page.locator('.pf-bound')).toHaveCount(0);
    const own = await page.evaluate(() => JSON.parse(localStorage.getItem('options_production')).energyTechLevel);
    expect(own).toBe(3);
});

/** What production keeps in options_production. */
function storedProduction(page) {
    return page.evaluate(() => JSON.parse(localStorage.getItem('options_production') || '{}'));
}

test('a production calculator field changed with a profile active is kept with "no profile"', async ({ page }) => {
    await openWithProfile(page, '/production');
    await page.locator('#tabtag2').click();
    await page.locator('#all-pln-addtnl-info').check();
    await expect.poll(async () => (await storedProduction(page)).showAddInf).toBe(true);
    // The profile's values stay out of the calculator's own settings.
    expect((await storedProduction(page)).energyTechLevel).toBe(0);
    expect(await page.evaluate(() => localStorage.getItem('options_production_profile'))).toBeNull();

    await page.locator('#pf-select').selectOption('');
    await expect(page.locator('#all-pln-addtnl-info')).toBeChecked();
    await expect(page.locator('#energy-tech-level')).toHaveValue('0');
});

test('production takes the calculator fields once from the key they had with a profile', async ({ page }) => {
    await openWithProfile(page, '/production');
    await expect(page.locator('#all-pln-addtnl-info')).not.toBeChecked();
    // What an earlier version kept apart while a profile was active.
    await page.evaluate(() => localStorage.setItem('options_production_profile', JSON.stringify({
        universeSpeed: 1, maxTempEntered: false, onePlnExtView: false, showAddInf: true, inclSats: 0,
    })));

    await page.reload();
    await expect(page.locator('#all-pln-addtnl-info')).toBeChecked();
    expect(await page.evaluate(() => localStorage.getItem('options_production_profile'))).toBeNull();
    expect((await storedProduction(page)).showAddInf).toBe(true);

    // Taken over, not lost with the old key: a reload and "no profile" still show it.
    await page.reload();
    await expect(page.locator('#all-pln-addtnl-info')).toBeChecked();
    await page.locator('#pf-select').selectOption('');
    await expect(page.locator('#all-pln-addtnl-info')).toBeChecked();
    await expect(page.locator('#energy-tech-level')).toHaveValue('0');
});

test('another planet is picked in the one-planet tab and remembered', async ({ page }) => {
    await openWithProfile(page, '/production');
    await page.locator('#pf-planet').selectOption({ label: 'Beta [2:150:12]' });
    await expect(page.locator('#max-planet-temp')).toHaveValue('-50');
    await expect(page.locator('#one-pln-race')).toHaveValue('2');
    await expect(page.locator('#storage-met')).toHaveValue('12');
    await page.reload();
    await expect(page.locator('#pf-planet option:checked')).toHaveText('Beta [2:150:12]');
});

test('the anomaly scanner level comes from the game, the conversion settings stay with the planet', async ({ page }) => {
    const raw = JSON.parse(EXPORT);
    Object.values(raw.planets)[0].buildings['45'] = 18;
    await page.goto('/production');
    await importExport(page, JSON.stringify(raw));

    await expect(page.locator('#ias-level')).toHaveValue('18');
    await expect(page.locator('#ias-level')).toHaveClass(/pf-bound/);
    await page.locator('#ias-enabled').check();
    await page.locator('#ias-settings').click();
    await page.locator('#ias-workload').selectOption('50');
    await page.locator('#ias-modal .modal-footer button').click();
    await expect.poll(async () => {
        const values = (await activeProfile(page)).planets[0].values;
        return [values['ias.on']?.override, values['ias.workload']?.override];
    }).toEqual([1, 50]);

    // Another planet has a conversion of its own; the first keeps its settings.
    await page.locator('#pf-planet').selectOption({ label: 'Beta [2:150:12]' });
    await expect(page.locator('#ias-enabled')).not.toBeChecked();
    await expect(page.locator('#ias-level')).toHaveValue('0');
    await page.locator('#pf-planet').selectOption({ index: 0 });
    await expect(page.locator('#ias-enabled')).toBeChecked();
    await expect(page.locator('#ias-workload')).toHaveValue('50');
    await expect(page.locator('#ias-conversion-row')).toBeVisible();
});

test('a new empty profile gains a planet only once it is edited', async ({ page }) => {
    await page.goto('/production');
    await chooseAction(page, '__create');
    await page.locator('#pf-props-name').fill('Alt');
    await page.locator('#pf-props-go').click();
    await expect(page.locator('#pf-select option:checked')).toHaveText('Alt');
    expect((await activeProfile(page)).planets).toHaveLength(0);

    await metalMineInput(page).fill('5');
    await metalMineInput(page).blur();
    await expect.poll(async () => (await activeProfile(page)).planets.length).toBe(1);
    // A manual profile has no game layer: no field has a game value to mark.
    await expect(page.locator('.pf-bound')).toHaveCount(0);
});

/** Every override the profile holds, as `<entity>:<key>`. */
function overrideKeys(profile) {
    return [['account', profile.account], ...profile.planets.map((p) => [p.name, p])]
        .flatMap(([name, e]) => Object.entries(e.values).filter(([, v]) => 'override' in v).map(([key]) => name + ':' + key));
}

test('an account field edited on production goes to the account, and nothing else is written', async ({ page }) => {
    await openWithProfile(page, '/production');
    await page.locator('#param-researches-tab').click();
    await page.locator('#plasma-tech-level').fill('20');
    await page.locator('#plasma-tech-level').blur();
    await expect.poll(async () => (await activeProfile(page)).account.values['research.122']).toEqual({ game: 15, override: 20 });
    expect(overrideKeys(await activeProfile(page))).toEqual(['account:research.122']);
});

test('a save that changes no profile value writes nothing, a class the profile lacks included', async ({ page }) => {
    // The fixture profile: class, rates and storage levels are taken as they are.
    await openWithProfile(page, '/production');
    await page.locator('#tabtag2').click();
    await page.locator('#all-pln-addtnl-info').check();
    await expect.poll(async () => (await storedProduction(page)).showAddInf).toBe(true);
    expect(overrideKeys(await activeProfile(page))).toEqual([]);

    // A manual profile has no class, which production shows as collector, and no rates.
    await chooseAction(page, '__create');
    await page.locator('#pf-props-name').fill('Alt');
    await page.locator('#pf-props-go').click();
    await expect(page.locator('#pf-select option:checked')).toHaveText('Alt');
    await page.locator('#all-pln-addtnl-info').uncheck();
    await expect.poll(async () => (await storedProduction(page)).showAddInf).toBe(false);
    const profile = await activeProfile(page);
    expect(profile.account.values).toEqual({});
    expect(profile.planets).toHaveLength(0);
});

/** Open the one-planet tab's resource accumulation, where the storage levels are. */
async function openStorageLevels(page) {
    await page.locator('[data-bs-target="#one-pln-acc-accum"]').click();
    await expect(page.locator('#storage-met')).toBeVisible();
}

test('a storage level goes to the planet shown, and after a switch to the new one only', async ({ page }) => {
    await openWithProfile(page, '/production');
    await openStorageLevels(page);
    await expect(page.locator('#storage-met')).toHaveValue('14');
    await page.locator('#storage-met').fill('15');
    await page.locator('#storage-met').blur();
    await expect.poll(async () => (await activeProfile(page)).planets[0].values['building.22']).toEqual({ game: 14, override: 15 });

    await page.locator('#pf-planet').selectOption({ label: 'Beta [2:150:12]' });
    await expect(page.locator('#storage-met')).toHaveValue('12');
    await page.locator('#storage-crys').fill('20');
    await page.locator('#storage-crys').blur();
    await expect.poll(async () => (await activeProfile(page)).planets[1].values['building.23']).toEqual({ game: 11, override: 20 });
    const profile = await activeProfile(page);
    expect(profile.planets[0].values['building.22']).toEqual({ game: 14, override: 15 });
    expect(profile.planets[0].values['building.23']).toEqual({ game: 13 });
    expect(profile.planets[1].values['building.22']).toEqual({ game: 12 });
    expect(overrideKeys(profile)).toEqual(['Alpha:building.22', 'Beta:building.23']);
});

test('the storage level typed on an empty profile goes to the planet its first edit creates', async ({ page }) => {
    await page.goto('/production');
    await chooseAction(page, '__create');
    await page.locator('#pf-props-name').fill('Alt');
    await page.locator('#pf-props-go').click();
    await expect(page.locator('#pf-select option:checked')).toHaveText('Alt');

    // A storage level alone does not make the blank planet a planet of the profile...
    await openStorageLevels(page);
    const capacity = await page.locator('#storage-cap-met').textContent();
    await page.locator('#storage-met').fill('3');
    await page.locator('#storage-met').blur();
    // Recalculated, and saved with it.
    await expect(page.locator('#storage-cap-met')).not.toHaveText(capacity);
    expect((await activeProfile(page)).planets).toHaveLength(0);

    // ...but it is not lost: the edit that creates the planet takes it along.
    await metalMineInput(page).fill('5');
    await metalMineInput(page).blur();
    await expect.poll(async () => (await activeProfile(page)).planets.length).toBe(1);
    const planet = (await activeProfile(page)).planets[0];
    expect(planet.values['building.1']).toEqual({ override: 5 });
    expect(planet.values['building.22']).toEqual({ override: 3 });
});

/** Planet i of production's all-planets table: the header first, then a planet row and its info row each. */
function allPlanetsRow(page, i) {
    return page.locator('#all-planets-prod tr').nth(i * 2 + 1);
}

test('a planet row added to or removed from the table is added to or removed from the profile', async ({ page }) => {
    await openWithProfile(page, '/production');
    const ids = (await activeProfile(page)).planets.map((p) => p.id);
    expect(ids).toHaveLength(3);
    await page.locator('#tabtag2').click();

    await page.locator('#planetsSpin-up').click();
    await expect.poll(async () => (await activeProfile(page)).planets.length).toBe(4);
    const added = (await activeProfile(page)).planets[3];
    expect(added.coords).toEqual({ galaxy: null, system: null, position: 8 });
    // An edit of the new row goes to the planet it became, not to yet another one.
    const metal = allPlanetsRow(page, 3).locator('input[type=text]').nth(2);
    await metal.fill('7');
    await metal.press('Tab');
    await expect.poll(async () => (await activeProfile(page)).planets[3]?.values['building.1']).toEqual({ override: 7 });
    expect((await activeProfile(page)).planets.map((p) => p.id)).toEqual([...ids, added.id]);

    await allPlanetsRow(page, 0).locator('.control-delete').click();
    // The planet has levels in it: production asks first.
    await openDialog(page).locator('.btn-primary').click();
    await expect.poll(async () => (await activeProfile(page)).planets.map((p) => p.id)).toEqual([ids[1], ids[2], added.id]);
});

test('a planet moved in the table or given another position is moved in the profile', async ({ page }) => {
    await openWithProfile(page, '/production');
    const before = (await activeProfile(page)).planets;
    await page.locator('#tabtag2').click();

    const position = allPlanetsRow(page, 1).locator('input[type=text]').nth(1);
    await position.fill('5');
    await position.press('Tab');
    await expect.poll(async () => (await activeProfile(page)).planets[1].coords.position).toBe(5);
    const moved = (await activeProfile(page)).planets[1];
    expect(moved.coords.galaxy).toBe(before[1].coords.galaxy);
    expect(moved.coords.system).toBe(before[1].coords.system);

    await allPlanetsRow(page, 0).locator('.control-move-down').click();
    await expect.poll(async () => (await activeProfile(page)).planets.map((p) => p.id))
        .toEqual([before[1].id, before[0].id, before[2].id]);
});

test('an old production saved set is offered for conversion', async ({ page, context }) => {
    await context.addInitScript(() => {
        if (localStorage.getItem('prod_uni_main')) return;
        const planet = [20, 7, 0];
        for (let j = 1; j < 8; j++) planet.push(j === 1 ? 25 : 0, j === 7 ? 150 : 100, 0);
        planet.push(0, ...new Array(12).fill(0));
        localStorage.setItem('prod_uni_main', JSON.stringify({
            energyTechLevel: 12, plasmaTechLevel: 10, geologist: true, playerClass: 0, rates: [1, 1.5, 3], ratesFmt: 2,
            currPlanetsCount: 1, aPS: [planet], aPNames: ['Homeworld'],
        }));
    });
    await page.goto('/production');
    await expect(page.locator('#pf-migrate-modal')).toBeVisible();
    await expect(page.locator('#pf-migrate-list')).toContainText('main');
    await page.locator('#pf-migrate-go').click();
    await expect(page.locator('#pf-migrate-result')).toBeVisible();
    // Converted: "Not now" has nothing left to postpone, and saving the backup
    // is the last step, so it closes the dialog.
    await expect(page.locator('#pf-migrate-later')).toHaveText('Done');
    const download = page.waitForEvent('download');
    await page.locator('#pf-migrate-backup').click();
    await download;
    await expect(page.locator('#pf-migrate-modal')).toBeHidden();

    await page.locator('#pf-select').selectOption({ label: 'main' });
    await expect(page.locator('#energy-tech-level')).toHaveValue('12');
    await expect(page.locator('#pf-planet option')).toHaveText(['Homeworld']);
    await expect(metalMineInput(page)).toHaveValue('25');
    // The original set is kept, and the offer does not come back on its own.
    expect(await page.evaluate(() => localStorage.getItem('prod_uni_main') !== null)).toBe(true);
    await page.reload();
    await expect(page.locator('#pf-migrate-modal')).toBeHidden();
});

test('the backup file restores the profiles', async ({ page }) => {
    await page.route('**/ajax.php?*service=serverdata*', (route) => route.fulfill({
        status: 200, contentType: 'application/json', body: JSON.stringify({ speed: '5' }),
    }));
    await openWithProfile(page, '/production');
    // A universe setting picked by hand lives beside the profiles, not in them.
    await expect(page.locator('#universe-speed')).toHaveValue('5');
    await page.locator('#universe-speed').selectOption('7');
    const universeKey = await page.evaluate(() => Object.keys(localStorage).find((k) => k.startsWith('pfg_universe_')));
    expect(universeKey).toBeTruthy();
    await chooseAction(page, '__manage');
    const download = page.waitForEvent('download');
    await page.locator('#pf-backup-download').click();
    const file = await (await download).path();

    // Delete the profile, then restore it from the file.
    await page.locator('#pf-manage-rows tr').first().locator('button').nth(1).click();
    // The confirm dialog is the one shown modal that is not ours.
    await openNonProfileDialog(page).locator('.btn-primary').click();
    await expect(page.locator('#pf-manage-rows tr')).toHaveCount(0);
    // As on another device: the universe was never seen here.
    await page.evaluate((key) => localStorage.removeItem(key), universeKey);
    await page.locator('#pf-backup-restore').setInputFiles(file);
    await expect(page.locator('#pf-manage-rows tr')).toHaveCount(1);
    await expect(page.locator('#pf-manage-rows')).toContainText('Tester');
    const entry = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || 'null'), universeKey);
    expect(entry.overrides).toEqual({ speed: 7 });
    // The game's values are fetched again, the choice stays on top of them.
    await page.reload();
    const id = await page.evaluate(() => JSON.parse(localStorage.getItem('pfg_profiles') || '[]')[0].id);
    await page.locator('#pf-select').selectOption(id);
    await expect(page.locator('#universe-speed')).toHaveValue('7');
    await expect(page.locator('#universe-speed')).toHaveClass(/pf-differs/);
});

test('the delete confirmation is headed in the page language', async ({ page }) => {
    // The queue sets no dialogAttentionLabel of its own, so the heading has to
    // come with the profile dialogs.
    await openWithProfile(page, '/ru/queue');
    await chooseAction(page, '__manage');
    await page.locator('#pf-manage-rows tr').first().locator('button').nth(1).click();
    const dialog = openDialog(page);
    await expect(dialogHeader(dialog)).toHaveText('Внимание');
    await dialog.locator('.btn-secondary').click();
    await expect(page.locator('#pf-manage-rows tr')).toHaveCount(1);
});

test('editing a profile returns to the manage dialog', async ({ page }) => {
    await openWithProfile(page, '/production');
    await chooseAction(page, '__manage');
    const edit = page.locator('#pf-manage-rows tr').first().locator('button').first();

    await edit.click();
    await expect(page.locator('#pf-props-modal')).toBeVisible();
    await dialogFooter(page.locator('#pf-props-modal')).locator('.btn-secondary').click();
    await expect(page.locator('#pf-props-modal')).toBeHidden();
    await expect(page.locator('#pf-manage-modal')).toBeVisible();

    await edit.click();
    await expect(page.locator('#pf-props-go')).toHaveText('Save');
    await page.locator('#pf-props-name').fill('Renamed');
    await page.locator('#pf-props-go').click();
    await expect(page.locator('#pf-manage-modal')).toBeVisible();
    await expect(page.locator('#pf-manage-rows')).toContainText('Renamed');
});

test('each tab keeps its own active profile', async ({ page, context }) => {
    // Imported here rather than seeded: the first tab has to have made its own choice.
    await page.goto('/production');
    await importExport(page);
    const second = await context.newPage();
    await second.goto('/production');
    // A new tab starts on the last choice...
    await expect(second.locator('#energy-tech-level')).toHaveValue('14');
    await second.locator('#pf-select').selectOption('');
    await expect(second.locator('#energy-tech-level')).toHaveValue('0');
    // ...and its own choice does not switch the first tab.
    await page.reload();
    await expect(page.locator('#energy-tech-level')).toHaveValue('14');
});

// ---------------------------------------------------------------------------
// Flight
// ---------------------------------------------------------------------------

async function openFlightParams(page) {
    const section = page.locator('#accordion-prm');
    if (!(await section.evaluate((el) => el.classList.contains('show')))) {
        await page.locator('[data-bs-target="#accordion-prm"]').click();
    }
    await expect(page.locator('#cmb-drive')).toBeVisible();
}

test('flight takes the account from the profile and locks its universe', async ({ page }) => {
    await openWithProfile(page, '/flight');
    await openFlightParams(page);

    await expect(page.locator('#cmb-drive')).toHaveValue('16');
    await expect(page.locator('#imp-drive')).toHaveValue('12');
    await expect(page.locator('#hyp-drive')).toHaveValue('9');
    await expect(page.locator('#hypertech-lvl')).toHaveValue('8');
    await expect(page.locator('#class-0')).toBeChecked();
    await expect(page.locator('#trader-bonus')).toBeChecked();
    await expect(page.locator('#lf-rocktal-collector-enh')).toHaveValue('2.15');
    await expect(page.locator('[class~="202-speed"]')).toHaveValue('0.45');
    await expect(page.locator('[class~="202-cargo"]')).toHaveValue('1.23');
    await expect(page.locator('#cmb-drive')).toHaveClass(/pf-bound/);

    const profile = await activeProfile(page);
    await expect(page.locator('#country')).toHaveValue(profile.universe.country);
    await expect(page.locator('#country')).toBeDisabled();
    await expect(page.locator('#universe')).toBeDisabled();
    await expect(page.locator('#reset')).toBeHidden();

    // Three planets and the moon, after the dash; the departure moves to the first planet.
    await expect(page.locator('#pf-departure option')).toHaveCount(5);
    await expect(page.locator('#pf-departure')).toHaveValue(profile.planets[0].id);
    await expect(page.locator('#departure-g')).toHaveValue('2');
    await expect(page.locator('#departure-s')).toHaveValue('148');
    await expect(page.locator('#departure-p')).toHaveValue('8');
    // Loading wrote nothing back.
    await expect(page.locator('#pf-overrides')).toBeHidden();
});

test('a flight edit becomes an override that can be restored', async ({ page }) => {
    await openWithProfile(page, '/flight');
    await openFlightParams(page);

    await page.locator('#cmb-drive').fill('17');
    await page.locator('#cmb-drive').blur();
    await expect(page.locator('#cmb-drive')).toHaveClass(/pf-differs/);
    await expect(page.locator('#pf-overrides')).toHaveText('1');
    let profile = await activeProfile(page);
    expect(profile.account.values['research.115']).toEqual({ game: 16, override: 17 });

    await page.locator('#cmb-drive + .pf-reset').click();
    await expect(page.locator('#cmb-drive')).toHaveValue('16');
    await expect(page.locator('#pf-overrides')).toBeHidden();
    profile = await activeProfile(page);
    expect(profile.account.values['research.115']).toEqual({ game: 16 });
});

test('flight copies a moon\'s coordinates and its fleet', async ({ page }) => {
    await openWithProfile(page, '/flight');
    await openFlightParams(page);
    const profile = await activeProfile(page);

    await page.locator('#pf-departure').selectOption(profile.moons[0].id);
    await expect(page.locator('#departure-s')).toHaveValue('148');
    // The ships section is the accordion's other half: opening it closes the parameters.
    await page.locator('[data-bs-target="#accordion-ships"]').click();
    await expect(page.locator('#pf-take-fleet')).toBeVisible();
    await page.locator('#pf-take-fleet').click();
    await expect(page.locator('#small-cargo')).toHaveValue('1000');
    await expect(page.locator('#large-cargo')).toHaveValue('2000');
    await expect(page.locator('#recycler')).toHaveValue('150');
    await expect(page.locator('#pathfinder')).toHaveValue('3');
    // Ship counts are the flight's own: nothing went into the profile.
    await expect(page.locator('#pf-overrides')).toBeHidden();

    // A departure typed by hand that matches no body clears the select.
    await openFlightParams(page);
    await page.locator('#departure-p').fill('9');
    await page.locator('#departure-p').blur();
    await expect(page.locator('#pf-departure')).toHaveValue('');
    await expect(page.locator('#pf-take-fleet')).toBeDisabled();
});

test('"no profile" gives flight its own account values and universe back', async ({ page }) => {
    await page.goto('/flight');
    await openFlightParams(page);
    await page.locator('#cmb-drive').fill('5');
    await page.locator('#cmb-drive').blur();

    await importExport(page);
    await expect(page.locator('#cmb-drive')).toHaveValue('16');
    // The flight's own settings keep the value from before the profile.
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('options_flight') || '{}'));
    expect(stored.driveLevels[0]).toBe(5);

    await page.reload();
    await openFlightParams(page);
    await expect(page.locator('#cmb-drive')).toHaveValue('16');

    await page.locator('#pf-select').selectOption('');
    await expect(page.locator('#cmb-drive')).toHaveValue('5');
    await expect(page.locator('#cmb-drive')).not.toHaveClass(/pf-bound/);
    await expect(page.locator('#country')).toBeEnabled();
    await expect(page.locator('#pf-departure')).toBeHidden();
    await expect(page.locator('#reset')).toBeVisible();
});

// Sync (CONTEXT.md): PfG Companion hands account exports to the site, waiting in
// localStorage when a page loads or as an event after it, and the site applies
// the ones newer than a profile's game layer by itself.
const COMPANION_KEY = 'pfg_companion_pending_export';
const COMPANION_EVENT = 'pfg-companion:sync';
const NEWER_AT = '2026-10-12T00:00:00.000Z';

/** The fixture as Companion sends it, for en/1, changed by `edit`. */
function companionExport(edit = () => {}) {
    const raw = JSON.parse(EXPORT);
    raw.universe = { language: 'en', number: 1 };
    edit(raw);
    return raw;
}

/** The fixture exported again at `exportedAt`, with energy 17 and plasma 16. */
function laterExport(exportedAt = NEWER_AT) {
    return companionExport((raw) => {
        raw.exportedAt = exportedAt;
        raw.researches['113'] = 17;
        raw.researches['122'] = 16;
    });
}

const companionPayload = (...exports) => ({ version: 1, exports });

/** Leave a payload where Companion leaves it for the next page load. */
async function leaveCompanionPayload(page, payload) {
    await page.evaluate(([key, value]) => localStorage.setItem(key, value), [COMPANION_KEY, JSON.stringify(payload)]);
}

/** Import the fixture as en/1 on production and override plasma technology with 20. */
async function importForCompanion(page) {
    await page.goto('/production');
    await importExport(page, JSON.stringify(companionExport()));
    await page.locator('#param-researches-tab').click();
    await page.locator('#plasma-tech-level').fill('20');
    await page.locator('#plasma-tech-level').blur();
    await expect.poll(async () => (await activeProfile(page)).account.values['research.122']).toEqual({ game: 15, override: 20 });
}

test('a newer Companion export waiting at load updates the game layer and keeps the overrides', async ({ page }) => {
    await importForCompanion(page);
    await leaveCompanionPayload(page, companionPayload(laterExport()));
    await page.reload();

    const profile = await activeProfile(page);
    expect(profile.importedAt).toBe(NEWER_AT);
    expect(profile.account.values['research.113']).toEqual({ game: 17 });
    expect(profile.account.values['research.122']).toEqual({ game: 16, override: 20 });
    await expect(page.locator('#energy-tech-level')).toHaveValue('17');
    await expect(page.locator('#plasma-tech-level')).toHaveValue('20');
});

test('a Companion export no newer than the game layer is ignored', async ({ page }) => {
    await importForCompanion(page);
    const before = await activeProfile(page);
    const sameTime = JSON.parse(EXPORT).exportedAt;
    for (const exportedAt of [sameTime, '2026-10-01T00:00:00.000Z']) {
        await leaveCompanionPayload(page, companionPayload(laterExport(exportedAt)));
        await page.reload();
        expect(await activeProfile(page)).toEqual(before);
        await expect(page.locator('#energy-tech-level')).toHaveValue('14');
    }
});

/** The fixture's universe, as the export of another account that has no profile. */
function otherAccountExport() {
    return companionExport((raw) => {
        raw.playerId = 100002;
        raw.playerName = 'Other';
    });
}

test('a Companion export of an account with no profile is offered by the badge and becomes a profile', async ({ page }) => {
    await importForCompanion(page);
    const activeId = (await activeProfile(page)).id;
    await leaveCompanionPayload(page, companionPayload(otherAccountExport()));
    await page.reload();

    // Not an entry of the select any more: a badge beside it says what waits.
    await expect(page.locator('#pf-select option[value^="__companion_"]')).toHaveCount(0);
    const badge = page.locator('#pf-companion-new');
    await expect(badge).toBeVisible();
    await expect(badge).toHaveText('1');

    await badge.click();
    await expect(page.locator('#pf-new-profiles-modal')).toBeVisible();
    await expect(page.locator('#pf-new-profiles-rows')).toContainText('Other');
    await page.locator('#pf-new-profiles-rows button', { hasText: 'Create profile' }).click();

    await expect(page.locator('#pf-new-profiles-modal')).toBeHidden();
    await expect(badge).toBeHidden();
    await expect(toasts(page, '.text-bg-success')).toContainText('Other');
    const created = await page.evaluate(() => JSON.parse(localStorage.getItem('pfg_profiles') || '[]')
        .find((entry) => entry.playerId === 100002) || null);
    expect(created?.label).toBe('Other');
    // Creating a profile is not choosing it: the tab keeps working with its own.
    await expect(page.locator('#pf-select')).toHaveValue(activeId);
});

test('ignoring a Companion account is permanent until the manager takes it back', async ({ page }) => {
    await page.goto('/production');
    await leaveCompanionPayload(page, companionPayload(otherAccountExport()));
    await page.reload();

    const badge = page.locator('#pf-companion-new');
    await expect(badge).toBeVisible();
    await badge.click();
    await page.locator('#pf-new-profiles-rows button', { hasText: 'Ignore' }).click();
    // The choice names its consequence before it is taken.
    const confirm = openDialog(page);
    await expect(confirm).toContainText('Other');
    await expect(confirm).toContainText('never be offered again');
    await confirm.locator('.btn-primary').click();

    await expect(page.locator('#pf-new-profiles-modal')).toBeHidden();
    await expect(badge).toBeHidden();
    // The refusal holds through a reload that hands the same payload over again.
    await page.reload();
    await expect(badge).toBeHidden();

    await chooseAction(page, '__manage');
    const box = page.locator('#pf-ignored-box');
    await expect(box).toBeVisible();
    await expect(box).toContainText('Other');
    await box.locator('button', { hasText: 'Stop ignoring' }).click();
    await expect(box).toBeHidden();
    // The payload still lists the account, so it is offered again.
    await expect(badge).toBeVisible();
});

test('an ignored Companion account gets its profile from the manager', async ({ page }) => {
    await page.goto('/production');
    await leaveCompanionPayload(page, companionPayload(otherAccountExport()));
    await page.evaluate(() => localStorage.setItem('pfg_companion_ignored', JSON.stringify([
        { playerId: 100002, universe: { country: 'en', number: 1 }, playerName: 'Other', ignoredAt: '2026-10-20T00:00:00.000Z' },
    ])));
    await page.reload();

    await expect(page.locator('#pf-companion-new')).toBeHidden();
    await chooseAction(page, '__manage');
    const box = page.locator('#pf-ignored-box');
    await expect(box).toContainText('Other');
    // Its export is still the payload this page loaded, so it can be created here.
    await box.locator('button', { hasText: 'Create profile' }).click();

    await expect(box).toBeHidden();
    const created = await page.evaluate(() => JSON.parse(localStorage.getItem('pfg_profiles') || '[]')
        .find((entry) => entry.playerId === 100002) || null);
    expect(created?.label).toBe('Other');
    // A profile the account now has makes the refusal moot.
    await page.reload();
    await chooseAction(page, '__manage');
    await expect(page.locator('#pf-ignored-box')).toBeHidden();
});

test('an ignored account whose export is not in the payload can only be taken off the list', async ({ page }) => {
    await page.goto('/production');
    await leaveCompanionPayload(page, companionPayload(otherAccountExport()));
    await page.evaluate(() => localStorage.setItem('pfg_companion_ignored', JSON.stringify([
        { playerId: 100003, universe: { country: 'en', number: 1 }, playerName: 'Gone', ignoredAt: '2026-10-20T00:00:00.000Z' },
    ])));
    await page.reload();

    await chooseAction(page, '__manage');
    const box = page.locator('#pf-ignored-box');
    await expect(box).toContainText('Gone');
    await expect(box.locator('button', { hasText: 'Create profile' })).toHaveCount(0);
    await expect(box.locator('button', { hasText: 'Stop ignoring' })).toHaveCount(1);
});

test('the Companion badge counts each waiting account once, from its newest export', async ({ page }) => {
    await page.goto('/production');
    const older = companionExport((raw) => {
        raw.playerId = 100002;
        raw.playerName = 'Old name';
        raw.exportedAt = '2026-10-01T00:00:00.000Z';
    });
    const newer = companionExport((raw) => {
        raw.playerId = 100002;
        raw.playerName = 'Other';
        raw.exportedAt = NEWER_AT;
    });
    const third = companionExport((raw) => {
        raw.playerId = 100003;
        raw.playerName = 'Third';
    });
    // The newer export comes first: the order of the payload does not decide.
    await leaveCompanionPayload(page, companionPayload(newer, third, older));
    await page.reload();

    const badge = page.locator('#pf-companion-new');
    await expect(badge).toHaveText('2');
    await badge.click();
    const rows = page.locator('#pf-new-profiles-rows tr');
    await expect(rows).toHaveCount(2);
    await expect(rows.filter({ hasText: 'Other' })).toHaveCount(1);
    await expect(page.locator('#pf-new-profiles-rows')).not.toContainText('Old name');

    // The dialog stays open while an account is left to offer.
    await rows.filter({ hasText: 'Third' }).locator('button', { hasText: 'Create profile' }).click();
    await expect(rows).toHaveCount(1);
    await expect(badge).toHaveText('1');
});

test('the Companion badge follows profiles created and deleted outside its dialog', async ({ page }) => {
    await page.goto('/production');
    await leaveCompanionPayload(page, companionPayload(otherAccountExport()));
    await page.reload();
    const badge = page.locator('#pf-companion-new');
    await expect(badge).toHaveText('1');

    // The import dialog gives the account its profile: nothing is left to offer.
    await importExport(page, JSON.stringify(otherAccountExport()));
    await expect(badge).toBeHidden();

    // Deleting that profile makes the account a candidate again.
    await chooseAction(page, '__manage');
    await page.locator('#pf-manage-rows tr').first().locator('button').nth(1).click();
    await openNonProfileDialog(page).locator('.btn-primary').click();
    await expect(page.locator('#pf-manage-rows tr')).toHaveCount(0);
    await expect(badge).toHaveText('1');
});

test('an account ignored in one tab leaves the badge of another', async ({ page, context }) => {
    await page.goto('/production');
    await leaveCompanionPayload(page, companionPayload(otherAccountExport()));
    await page.reload();
    const second = await context.newPage();
    await second.goto('/production');
    await expect(second.locator('#pf-companion-new')).toHaveText('1');

    await page.locator('#pf-companion-new').click();
    await page.locator('#pf-new-profiles-rows button', { hasText: 'Ignore' }).click();
    await openDialog(page).locator('.btn-primary').click();
    await expect(page.locator('#pf-companion-new')).toBeHidden();

    await expect(second.locator('#pf-companion-new')).toBeHidden();
});

test('a newer Companion export arriving after load updates the profile and the calculator', async ({ page }) => {
    await importForCompanion(page);
    await page.evaluate(([name, detail]) => document.dispatchEvent(new CustomEvent(name, { detail })),
        [COMPANION_EVENT, companionPayload(laterExport())]);

    await expect.poll(async () => (await activeProfile(page)).importedAt).toBe(NEWER_AT);
    const profile = await activeProfile(page);
    expect(profile.account.values['research.113']).toEqual({ game: 17 });
    expect(profile.account.values['research.122']).toEqual({ game: 16, override: 20 });
    // The page shows the new game layer without a reload.
    await expect(page.locator('#energy-tech-level')).toHaveValue('17');
    await expect(page.locator('#plasma-tech-level')).toHaveValue('20');
    await expect(page.locator('#plasma-tech-level')).toHaveClass(/pf-differs/);
});

// A spy report describes the spied player, so with a profile active the import
// asks where it goes instead of writing that player into the profile.
const SR_FIXTURE = readFileSync(join(__dirname, '../fixtures/sr_fs003df9447df01744296d867509e0ae7e60.json'), 'utf8');

/** Answer the report service with the fixture and start an import. */
async function startReportImport(page) {
    await page.route(/\/ajax\.php\?.*service=ogameAPI/, (route) => route.fulfill({
        status: 200, contentType: 'application/json', body: SR_FIXTURE,
    }));
    await openFlightParams(page);
    await page.locator('#api-code').fill('fs003df9447df01744296d867509e0ae7e60');
    await page.locator('#api-get').click();
    await expect(page.locator('#flight-sr-profile-modal')).toBeVisible();
}

test('a spy report can go to "no profile", leaving the profile alone', async ({ page }) => {
    await openWithProfile(page, '/flight');
    const before = await activeProfile(page);
    await startReportImport(page);
    await expect(page.locator('#flight-sr-profile-name')).toHaveValue('coshoni');

    await page.locator('#flight-sr-profile-go').click();
    await expect(page.locator('#flight-sr-profile-modal')).toBeHidden();
    await expect(page.locator('#pf-select')).toHaveValue('');
    await expect(page.locator('#cmb-drive')).toHaveValue('22');
    await expect(page.locator('#country')).toBeEnabled();
    const stored = await page.evaluate((id) => JSON.parse(localStorage.getItem('pfg_profile_' + id) || 'null'), before.id);
    expect(stored.account).toEqual(before.account);
});

test('a spy report can go to a new profile of its own', async ({ page }) => {
    await openWithProfile(page, '/flight');
    const before = await activeProfile(page);
    await startReportImport(page);

    await page.locator('#flight-sr-profile-name').fill('');
    await page.locator('#flight-sr-profile-go').click();
    await expect(page.locator('#flight-sr-profile-error')).toBeVisible();
    await page.locator('#flight-sr-profile-name').fill('Pirate');
    await expect(page.locator('#flight-sr-profile-new')).toBeChecked();
    await page.locator('#flight-sr-profile-go').click();
    await expect(page.locator('#flight-sr-profile-modal')).toBeHidden();

    await expect(page.locator('#cmb-drive')).toHaveValue('22');
    await expect(page.locator('#trader-bonus')).toBeChecked();
    const created = await activeProfile(page);
    expect(created.id).not.toBe(before.id);
    expect(created.label).toBe('Pirate');
    expect(created.universe).toEqual({ country: 'en', number: 1 });
    expect(created.planets.map((p) => [p.name, p.coords])).toEqual([['swimbo', { galaxy: 4, system: 123, position: 7 }]]);
    expect(created.account.values['research.115']).toEqual({ override: 22 });
    await expect(page.locator('#pf-departure')).toHaveValue(created.planets[0].id);
    // The profile that was active keeps its own account.
    const old = await page.evaluate((id) => JSON.parse(localStorage.getItem('pfg_profile_' + id) || 'null'), before.id);
    expect(old.account).toEqual(before.account);
});

test('cancelling the spy report choice imports nothing', async ({ page }) => {
    await openWithProfile(page, '/flight');
    const before = await activeProfile(page);
    await startReportImport(page);

    await page.locator('#flight-sr-profile-modal .btn-secondary').click();
    await expect(page.locator('#flight-sr-profile-modal')).toBeHidden();
    await expect(page.locator('#pf-select')).toHaveValue(before.id);
    await expect(page.locator('#cmb-drive')).toHaveValue('16');
    await expect(page.locator('#departure-g')).toHaveValue('2');
});

// The queue: the account fields, and per tab one planet or moon of the profile
// whose building levels are the start levels.

test('the queue takes the account, a planet and its moon from the profile', async ({ page }) => {
    await openWithProfile(page, '/queue');

    await expect(page.locator('#hyper-tech-level')).toHaveValue('8');
    await expect(page.locator('#player-class-0')).toBeChecked();
    await expect(page.locator('#sc-capacity-increase')).toHaveValue('1.23');
    await expect(page.locator('#lc-capacity-increase')).toHaveValue('2.5');
    await expect(page.locator('#hyper-tech-level')).toHaveClass(/pf-bound/);
    await expect(page.locator('#player-class-0').locator('xpath=ancestor::fieldset')).toHaveClass(/pf-bound/);
    // The Terraformer's life form reductions, cost and time as the game reports them.
    await expect(page.locator('#lf-terraformer-rdc')).toHaveValue('4');
    await expect(page.locator('#lf-terraformer-time-rdc')).toHaveValue('4');
    await expect(page.locator('#lf-terraformer-time-rdc')).toHaveClass(/pf-bound/);

    await expect(page.locator('#pf-body-2 option')).toHaveCount(3);
    await expect(page.locator('#pf-body-2 option:checked')).toHaveText('Alpha [2:148:8]');
    await expect(page.locator('#startlvl-2-1')).toHaveValue('30');
    await expect(page.locator('#startlvl-2-33')).toHaveValue('5');
    await expect(page.locator('#total-fields-2')).toHaveValue('246');
    await expect(page.locator('#total-fields-2')).toHaveClass(/pf-bound/);
    // The start levels are filled in, not bound.
    await expect(page.locator('#startlvl-2-1')).not.toHaveClass(/pf-bound/);

    await page.locator('#tabtag-3').click();
    await expect(page.locator('#pf-body-3 option')).toHaveCount(1);
    await expect(page.locator('#startlvl-3-41')).toHaveValue('7');
    await expect(page.locator('#startlvl-3-14')).toHaveValue('8');
    await expect(page.locator('#total-fields-3')).toHaveValue('24');

    await expect(page.locator('#reset')).toBeHidden();
    // Loading wrote nothing back.
    await expect(page.locator('#pf-overrides')).toBeHidden();
});

test('a queue start level is not written back to the profile', async ({ page }) => {
    await openWithProfile(page, '/queue');

    await page.locator('#startlvl-2-1').fill('31');
    await page.locator('#startlvl-2-1').blur();
    await expect(page.locator('#startlvl-2-1')).not.toHaveClass(/pf-differs/);
    await expect(page.locator('#startlvl-2-1 + .pf-reset')).toHaveCount(0);
    await expect(page.locator('#pf-overrides')).toBeHidden();
    const profile = await activeProfile(page);
    expect(profile.planets[0].values['building.1']).toEqual({ game: 30 });

    // The fields stay bound.
    await page.locator('#total-fields-2').fill('250');
    await page.locator('#total-fields-2').blur();
    await expect(page.locator('#total-fields-2')).toHaveClass(/pf-differs/);
    await expect(page.locator('#pf-overrides')).toHaveText('1');

    // A reload fills the start levels in from the planet again.
    await page.reload();
    await expect(page.locator('#startlvl-2-1')).toHaveValue('30');
});

test('a queue fields edit is named in the reset dialog and restored on its planet', async ({ page }) => {
    await openWithProfile(page, '/queue');
    await blurFill(page, '#total-fields-2', '250');

    await page.locator('#total-fields-2 + .pf-reset').click();
    await expect(page.locator('#total-fields-2')).toHaveValue('246');
    await expect(page.locator('#pf-overrides')).toBeHidden();
    const profile = await activeProfile(page);
    expect(profile.planets[0].values['fields.total']).toEqual({ game: 246 });

    await blurFill(page, '#total-fields-2', '250');
    await page.locator('#pf-overrides').click();
    const label = page.locator('#pf-reset-rows tr').nth(0).locator('td').nth(2);
    // Named in the page's words, not by its key.
    await expect(label).not.toHaveText('fields.total');
    await expect(label).not.toHaveText('');
});

test('another planet is picked in the queue and remembered, the queue kept', async ({ page }) => {
    await openWithProfile(page, '/queue');
    await page.locator('#build-2-1').click();
    await expect(page.locator('#table-dst-2 tr')).toHaveCount(4);

    await page.locator('#pf-body-2').selectOption({ label: 'Beta [2:150:12]' });
    await expect(page.locator('#total-fields-2')).toHaveValue('270');
    await expect(page.locator('#startlvl-2-33')).toHaveValue('0');
    // The queue is the calculator's: it now starts from Beta's levels.
    await expect(page.locator('#table-dst-2 tr')).toHaveCount(4);
    await expect(page.locator('#pf-overrides')).toBeHidden();

    await page.reload();
    await expect(page.locator('#pf-body-2 option:checked')).toHaveText('Beta [2:150:12]');
    await expect(page.locator('#total-fields-2')).toHaveValue('270');
});

test('"no profile" gives the queue its own values back', async ({ page }) => {
    await page.goto('/queue');
    await page.locator('#hyper-tech-level').fill('3');
    await page.locator('#hyper-tech-level').blur();
    await page.locator('#total-fields-2').fill('200');
    await page.locator('#total-fields-2').blur();
    await page.locator('#startlvl-2-1').fill('4');
    await page.locator('#startlvl-2-1').blur();

    await importExport(page);
    await expect(page.locator('#startlvl-2-1')).toHaveValue('30');
    await expect(page.locator('#hyper-tech-level')).toHaveValue('8');
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('options_queue') || '{}'));
    expect(stored.hyperTechLevel).toBe(3);
    expect(stored.totFldPln).toBe(200);

    await page.locator('#pf-select').selectOption('');
    await expect(page.locator('#hyper-tech-level')).toHaveValue('3');
    await expect(page.locator('#total-fields-2')).toHaveValue('200');
    await expect(page.locator('#startlvl-2-1')).toHaveValue('4');
    await expect(page.locator('#pf-body-box-2')).toBeHidden();
    await expect(page.locator('.pf-bound')).toHaveCount(0);
    await expect(page.locator('#reset')).toBeVisible();
});

test('"no profile" gives the queue its own economy speed back', async ({ page }) => {
    await page.route('**/ajax.php?*service=serverdata*', (route) => route.fulfill({
        status: 200, contentType: 'application/json',
        body: JSON.stringify({ speed: '5' }),
    }));
    await page.goto('/queue');
    await page.locator('#universe-speed').selectOption('3');

    await importExport(page);
    await expect(page.locator('#universe-speed')).toHaveValue('5');
    // A save with the profile active must not store the universe's speed as the queue's own.
    await blurFill(page, '#hyper-tech-level', '9');
    await expect.poll(async () => (await page.evaluate(() => JSON.parse(localStorage.getItem('options_queue') || '{}'))).universeSpeed).toBe(3);

    await page.locator('#pf-select').selectOption('');
    await expect(page.locator('#universe-speed')).toHaveValue('3');
});

test('a queue tab whose body the profile does not have stays the calculator\'s own', async ({ page }) => {
    await openWithProfile(page, '/queue');
    await editProfile(page, 'profile.moons = [];');
    await page.locator('#tabtag-3').click();
    await expect(page.locator('#pf-body-box-3')).toBeHidden();

    await blurFill(page, '#startlvl-3-41', '3');
    await blurFill(page, '#total-fields-3', '5');
    await expect.poll(async () => (await page.evaluate(() => JSON.parse(localStorage.getItem('options_queue') || '{}'))).totFldMn).toBe(5);
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('options_queue') || '{}'));
    expect(stored.slm).toContainEqual([41, 3]);
    await expect(page.locator('#pf-overrides')).toBeHidden();

    await page.locator('#pf-select').selectOption('');
    await expect(page.locator('#startlvl-3-41')).toHaveValue('3');
    await expect(page.locator('#total-fields-3')).toHaveValue('5');
});

test('a queue built with a profile active is still there with "no profile"', async ({ page }) => {
    await openWithProfile(page, '/queue');
    await page.locator('#build-2-1').click();
    await expect(page.locator('#table-dst-2 tr')).toHaveCount(4);

    await page.locator('#pf-select').selectOption('');
    await expect(page.locator('#table-dst-2 tr')).toHaveCount(4);
    await page.reload();
    await expect(page.locator('#pf-select')).toHaveValue('');
    await expect(page.locator('#table-dst-2 tr')).toHaveCount(4);
});

// The cost calculator: the account, the research bonuses table, one planet and
// one moon of the profile, and the profile's universe in the picker.

/** Answer the universe settings request, so the picker's fetch is predictable. */
async function mockServerData(page) {
    await page.route('**/ajax.php?*service=serverdata*', (route) => route.fulfill({
        status: 200, contentType: 'application/json', body: JSON.stringify({ speed: '4', researchDurationDivisor: '2' }),
    }));
}

test('costs takes the account, a planet and its moon from the profile', async ({ page }) => {
    await mockServerData(page);
    await openWithProfile(page, '/costs');

    await expect(page.locator('#pf-planet option')).toHaveCount(3);
    await expect(page.locator('#pf-planet option:checked')).toHaveText('Alpha [2:148:8]');
    await expect(page.locator('#robot-factory-level')).toHaveValue('10');
    await expect(page.locator('#nanite-factory-level')).toHaveValue('6');
    await expect(page.locator('#shipyard-level')).toHaveValue('12');
    await expect(page.locator('#research-lab-level')).toHaveValue('12');
    await expect(page.locator('#robot-factory-level-moon')).toHaveValue('8');
    await expect(page.locator('#robot-factory-level')).toHaveClass(/pf-bound/);

    await page.locator('#param-researches-tab').click();
    await expect(page.locator('#hyper-tech-level')).toHaveValue('8');
    await page.locator('#param-common-tab').click();
    await expect(page.locator('#class-0')).toBeChecked();
    await expect(page.locator('#is-trader')).toBeChecked();
    const profile = await activeProfile(page);
    await expect(page.locator('#country')).toHaveValue(profile.universe.country);
    await expect(page.locator('#country')).toBeDisabled();
    await expect(page.locator('#universe-speed')).toHaveValue('4');
    await expect(page.locator('#research-speed')).toHaveValue('8');
    await page.locator('#param-lifeforms-tab').click();
    await expect(page.locator('#lf-collector-class-bonus')).toHaveValue('2.15');
    await expect(page.locator('#sc-capacity-increase')).toHaveValue('1.23');
    // The Terraformer's cost and time reductions, each as the game reports it.
    await expect(page.locator('#lf-terraformer-rdc')).toHaveValue('4');
    await expect(page.locator('#lf-terraformer-time-rdc')).toHaveValue('4');
    await expect(page.locator('#lf-terraformer-time-rdc')).toHaveClass(/pf-bound/);
    await expect(page.locator('#lf-terraformer-time-auto')).toBeHidden();

    // The research bonuses table is the account's too.
    const plasma = page.locator('#lf-research-bonuses-tbody tr[data-tech-id="122"]');
    await expect(plasma.locator('.lf-research-cost-input')).toHaveValue('0.4635');
    await expect(plasma.locator('.lf-research-time-input')).toHaveValue('1.2361');

    await page.locator('#param-common-tab').click();
    await expect(page.locator('#energy-tech-level')).toHaveValue('14');
    await expect(page.locator('#reset')).toBeHidden();
    // Loading wrote nothing back.
    await expect(page.locator('#pf-overrides')).toBeHidden();
});

test('a costs edit becomes an override of the planet or the moon', async ({ page }) => {
    await mockServerData(page);
    await openWithProfile(page, '/costs');

    await page.locator('#robot-factory-level').fill('11');
    await page.locator('#robot-factory-level').blur();
    await page.locator('#robot-factory-level-moon').fill('9');
    await page.locator('#robot-factory-level-moon').blur();
    await expect(page.locator('#robot-factory-level')).toHaveClass(/pf-differs/);
    await expect(page.locator('#pf-overrides')).toHaveText('2');
    let profile = await activeProfile(page);
    expect(profile.planets[0].values['building.14']).toEqual({ game: 10, override: 11 });
    expect(profile.moons[0].values['building.14']).toEqual({ game: 8, override: 9 });

    await page.locator('#robot-factory-level + .pf-reset').click();
    await expect(page.locator('#robot-factory-level')).toHaveValue('10');
    await expect(page.locator('#robot-factory-level-moon')).toHaveValue('9');
    profile = await activeProfile(page);
    expect(profile.planets[0].values['building.14']).toEqual({ game: 10 });
});

test('another planet is picked in costs and remembered', async ({ page }) => {
    await mockServerData(page);
    await openWithProfile(page, '/costs');
    await page.locator('#pf-planet').selectOption({ label: 'Beta [2:150:12]' });
    await expect(page.locator('#nanite-factory-level')).toHaveValue('5');
    await expect(page.locator('#shipyard-level')).toHaveValue('10');
    await expect(page.locator('#pf-overrides')).toBeHidden();
    await page.reload();
    await expect(page.locator('#pf-planet option:checked')).toHaveText('Beta [2:150:12]');
    await expect(page.locator('#nanite-factory-level')).toHaveValue('5');
});

test('"no profile" gives costs its own values and table back', async ({ page }) => {
    await mockServerData(page);
    await page.goto('/costs');
    await page.locator('#nanite-factory-level').fill('2');
    await page.locator('#nanite-factory-level').blur();
    await page.locator('#param-researches-tab').click();
    await page.locator('#ion-tech-level').fill('3');
    await page.locator('#ion-tech-level').blur();

    await importExport(page);
    await expect(page.locator('#nanite-factory-level')).toHaveValue('6');
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('costs_calculator_state') || '{}'));
    expect(stored.naniteFactoryLevel).toBe(2);
    expect(stored.ionTechLevel).toBe(3);
    expect(await page.evaluate(() => localStorage.getItem('costs_lf_research_table'))).toBeNull();

    await page.locator('#pf-select').selectOption('');
    await expect(page.locator('#nanite-factory-level')).toHaveValue('2');
    await expect(page.locator('#ion-tech-level')).toHaveValue('3');
    await expect(page.locator('#lf-research-bonuses-tbody tr[data-tech-id="122"] .lf-research-cost-input')).toHaveValue('0');
    await expect(page.locator('#country')).toBeEnabled();
    await expect(page.locator('#pf-bodies-row')).toBeHidden();
    await expect(page.locator('.pf-bound')).toHaveCount(0);
    await expect(page.locator('#reset')).toBeVisible();
});

test('a costs profile with no moon leaves the moon\'s field to the calculator', async ({ page }) => {
    await mockServerData(page);
    await openWithProfile(page, '/costs');
    await editProfile(page, 'profile.moons = [];');
    await expect(page.locator('#pf-moon-box')).toBeHidden();

    await blurFill(page, '#robot-factory-level-moon', '3');
    await expect.poll(async () => (await page.evaluate(() => JSON.parse(localStorage.getItem('costs_calculator_state') || '{}'))).robotFactoryLevelMoon).toBe(3);
    await expect(page.locator('#pf-overrides')).toBeHidden();

    await page.locator('#pf-select').selectOption('');
    await expect(page.locator('#robot-factory-level-moon')).toHaveValue('3');
});

/** Edit the stored active profile, then reload so the page reads it. */
async function editProfile(page, edit) {
    await page.evaluate((body) => {
        // activeProfile()'s rule: this tab's choice, else the last one.
        const id = JSON.parse(sessionStorage.getItem('pfg_active_profile') ?? localStorage.getItem('pfg_active_profile'));
        const profile = JSON.parse(localStorage.getItem('pfg_profile_' + id));
        new Function('profile', body)(profile);
        localStorage.setItem('pfg_profile_' + id, JSON.stringify(profile));
    }, edit);
    await page.reload();
}

test('the research network dialog lists the profile\'s planets and their labs', async ({ page }) => {
    await mockServerData(page);
    await openWithProfile(page, '/costs');

    const rows = page.locator('#lab-levels-table tbody tr');
    await expect(rows).toHaveCount(3);
    await expect(page.locator('#planetsSpin')).toHaveValue('3');
    // Rows can be added after the planets, the planets' own not taken out.
    await expect(page.locator('#planetsSpin-up')).toBeEnabled();
    await expect(page.locator('#planetsSpin-down')).toBeDisabled();
    await expect(rows.nth(0).locator('td').first()).toHaveText('Alpha [2:148:8]');
    await expect(page.locator('#lablevel_1')).toHaveValue('12');
    await expect(page.locator('#lablevel_2')).toHaveValue('10');
    await expect(page.locator('#lablevel_3')).toHaveValue('0');
    await expect(page.locator('#lablevel_1')).toHaveClass(/pf-bound/);
    // The start is the best lab, whatever planet the Buildings tab shows.
    await expect(page.locator('#labchoice_1')).toBeChecked();
    await expect(page.locator('#labchoice_3')).toBeDisabled();
    await page.locator('#pf-planet').selectOption({ label: 'Beta [2:150:12]' });
    await expect(page.locator('#labchoice_1')).toBeChecked();
    // The account has not researched the network: it starts switched off.
    await expect(page.locator('#use-irn')).not.toBeChecked();

    // "No profile" brings the calculator's own table back.
    await page.locator('#pf-select').selectOption('');
    await expect(rows).toHaveCount(8);
    await expect(rows.nth(0).locator('td').first()).not.toHaveText('Alpha [2:148:8]');
    await expect(page.locator('#planetsSpin-up')).toBeEnabled();
    await expect(page.locator('#planetsSpin-down')).toBeEnabled();
});

test('a row added after the profile\'s planets is a what-if that stays out of the profile', async ({ page }) => {
    await mockServerData(page);
    await openWithProfile(page, '/costs');
    const rows = page.locator('#lab-levels-table tbody tr');

    await page.locator('#use-irn').check();
    await page.locator('#open-llc-dialog').click();
    await page.locator('#planetsSpin-up').click();
    await expect(rows).toHaveCount(4);
    await expect(page.locator('#planetsSpin-down')).toBeEnabled();
    await expect(rows.nth(3).locator('td').first()).not.toHaveText(/\[/);
    const extra = page.locator('#lablevel_4');
    await extra.fill('14');
    await extra.press('Enter');
    await expect(extra).not.toHaveClass(/pf-bound/);
    await page.locator('#labchoice_4').click();
    await page.locator('#irn-done-btn').click();
    await expect(page.locator('#irn-calc')).toBeHidden();
    // The network is not researched: the start's lab alone.
    await expect(page.locator('#irn-result')).toHaveText('14');

    let profile = await activeProfile(page);
    expect(profile.planets).toHaveLength(3);
    expect(profile.planets.map((p) => p.values['building.31'])).toEqual([{ game: 12 }, { game: 10 }, { game: 0 }]);

    // A planet's lab written to the profile rebuilds the table: the added row, and the start on it, stay.
    await page.locator('#research-lab-level').fill('15');
    await page.locator('#research-lab-level').blur();
    await expect(page.locator('#lablevel_1')).toHaveValue('15');
    await expect(rows).toHaveCount(4);
    await expect(extra).toHaveValue('14');
    await expect(page.locator('#labchoice_4')).toBeChecked();
    profile = await activeProfile(page);
    expect(profile.planets[0].values['building.31']).toEqual({ game: 12, override: 15 });

    // Down to the planets and no further.
    await page.locator('#open-llc-dialog').click();
    await page.locator('#planetsSpin-down').click();
    await expect(rows).toHaveCount(3);
    await expect(page.locator('#planetsSpin-down')).toBeDisabled();
    await page.locator('#irn-calc .btn-secondary').click();
    await expect(page.locator('#irn-calc')).toBeHidden();
    await expect(rows).toHaveCount(4);

    // It lasts while the page is open.
    await page.reload();
    await expect(rows).toHaveCount(3);
});

test('the default start is the best lab, the oldest planet on a tie', async ({ page }) => {
    await mockServerData(page);
    await openWithProfile(page, '/costs');
    await editProfile(page, "profile.planets[1].values['building.31'] = { game: 14 };");
    await expect(page.locator('#labchoice_2')).toBeChecked();
    await editProfile(page, "profile.planets[1].values['building.31'] = { game: 12 }; profile.planets[0].gameId = 900005;");
    await expect(page.locator('#labchoice_2')).toBeChecked();
    // A researched network switches itself on.
    await editProfile(page, "profile.account.values['research.123'] = { game: 2 };");
    await expect(page.locator('#use-irn')).toBeChecked();
    await expect(page.locator('#irn-result')).toHaveText('24');
});

test('labs edited in the research network dialog go to their planets', async ({ page }) => {
    await mockServerData(page);
    await openWithProfile(page, '/costs');

    await page.locator('#use-irn').check();
    await page.locator('#open-llc-dialog').click();
    await page.locator('#lablevel_1').fill('13');
    await page.locator('#lablevel_1').press('Enter');
    await page.locator('#lablevel_2').fill('11');
    await page.locator('#lablevel_2').press('Enter');
    await page.locator('#labchoice_2').click();
    await page.locator('#irn-done-btn').click();
    await expect(page.locator('#irn-calc')).toBeHidden();

    // Done applies on hidden.bs.modal, after the backdrop fades - later than
    // the dialog itself hides - so wait for its effect on the page first.
    // Alpha is the planet shown: its lab field follows the dialog.
    await expect(page.locator('#research-lab-level')).toHaveValue('13');
    await expect(page.locator('#use-irn')).toBeChecked();
    let profile = await activeProfile(page);
    expect(profile.planets[0].values['building.31']).toEqual({ game: 12, override: 13 });
    expect(profile.planets[1].values['building.31']).toEqual({ game: 10, override: 11 });

    // The start and the switch are remembered for the profile.
    await page.reload();
    await expect(page.locator('#labchoice_2')).toBeChecked();
    await expect(page.locator('#use-irn')).toBeChecked();

    // And the other way: the lab field shows in the dialog.
    await page.locator('#research-lab-level').fill('15');
    await page.locator('#research-lab-level').blur();
    await expect(page.locator('#lablevel_1')).toHaveValue('15');
    profile = await activeProfile(page);
    expect(profile.planets[0].values['building.31']).toEqual({ game: 12, override: 15 });
});

test('cancelling the research network dialog writes nothing', async ({ page }) => {
    await mockServerData(page);
    await openWithProfile(page, '/costs');
    await page.locator('#use-irn').check();
    await page.locator('#open-llc-dialog').click();
    await page.locator('#lablevel_2').fill('11');
    await page.locator('#lablevel_2').press('Enter');
    await page.locator('#labchoice_2').click();
    await page.locator('#irn-calc .btn-secondary').click();
    await expect(page.locator('#irn-calc')).toBeHidden();
    await expect(page.locator('#lablevel_2')).toHaveValue('10');
    await expect(page.locator('#lab-levels-table tbody tr').nth(1).locator('td').first()).toHaveText('Beta [2:150:12]');
    const profile = await activeProfile(page);
    expect(profile.planets[1].values['building.31']).toEqual({ game: 10 });
    await expect(page.locator('#pf-overrides')).toBeHidden();
});

test('a lab edited in the research network dialog is marked at once', async ({ page }) => {
    await mockServerData(page);
    await openWithProfile(page, '/costs');
    await page.locator('#use-irn').check();
    await page.locator('#open-llc-dialog').click();
    const lab = page.locator('#lablevel_2');
    const reset = page.locator('#lablevel_2 + .pf-reset');
    await expect(lab).not.toHaveClass(/pf-differs/);

    // Marked while the dialog is still open, before anything reaches the profile.
    await lab.fill('11');
    await lab.press('Enter');
    await expect(lab).toHaveClass(/pf-differs/);
    await expect(reset).toBeVisible();
    expect((await activeProfile(page)).planets[1].values['building.31']).toEqual({ game: 10 });

    // The restore button puts the game value back into the field.
    await reset.click();
    await expect(lab).toHaveValue('10');
    await expect(lab).not.toHaveClass(/pf-differs/);
    await expect(reset).toHaveCount(0);

    // Cancel rebuilds the rows; opening the dialog again marks them as the profile has them.
    await lab.fill('11');
    await lab.press('Enter');
    await page.locator('#irn-calc .btn-secondary').click();
    await expect(page.locator('#irn-calc')).toBeHidden();
    await page.locator('#open-llc-dialog').click();
    await expect(lab).toHaveValue('10');
    await expect(lab).toHaveClass(/pf-bound/);
    await expect(lab).not.toHaveClass(/pf-differs/);
});

test('the Mineral Research Centre follows the planet picked in costs', async ({ page }) => {
    await mockServerData(page);
    await openWithProfile(page, '/costs');
    // The fixture has no Rock'tal planet: give Beta a Mineral Research Centre.
    await page.evaluate(() => {
        // activeProfile()'s rule: this tab's choice, else the last one.
        const id = JSON.parse(sessionStorage.getItem('pfg_active_profile') ?? localStorage.getItem('pfg_active_profile'));
        const profile = JSON.parse(localStorage.getItem('pfg_profile_' + id));
        profile.planets[1].values['lf.building.12111'] = { game: 5 };
        localStorage.setItem('pfg_profile_' + id, JSON.stringify(profile));
    });
    await page.reload();
    await expect(page.locator('#mineral-res-cntr-lvl')).toHaveValue('0');

    await page.locator('#pf-planet').selectOption({ label: 'Beta [2:150:12]' });
    await expect(page.locator('#mineral-res-cntr-lvl')).toHaveValue('5');
    await expect(page.locator('#mineral-res-cntr-lvl')).toHaveClass(/pf-bound/);
    await page.locator('#pf-planet').selectOption({ label: 'Alpha [2:148:8]' });
    await expect(page.locator('#mineral-res-cntr-lvl')).toHaveValue('0');
});

/**
 * The level inputs of a build table's row: [from, to] on a multi-level table.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} table
 * @param {number} techId The row's hidden id.
 */
async function rowLevels(page, table, techId) {
    return page.evaluate(([t, id]) => {
        const row = Array.from(document.querySelectorAll('#' + t + ' tr')).find((r) => r.cells[0]?.textContent?.trim() === String(id));
        return row ? Array.from(row.querySelectorAll('input')).slice(0, 2).map((i) => i.value) : [];
    }, [table, techId]);
}

test('costs fills in the known levels as the start levels, unbound', async ({ page }) => {
    await mockServerData(page);
    await openWithProfile(page, '/costs');

    // A row not filled in yet starts idle at the known level.
    expect(await rowLevels(page, 'table-1-2', 1)).toEqual(['30', '30']);
    expect(await rowLevels(page, 'table-1-3', 10014)).toEqual(['8', '8']);
    expect(await rowLevels(page, 'table-1-4', 113)).toEqual(['14', '14']);

    await page.locator('#tabtag-1').click();
    const metalFrom = page.locator('#table-1-2 tr').nth(1).locator('input').first();
    await metalFrom.fill('20');
    await metalFrom.blur();
    await expect(metalFrom).not.toHaveClass(/pf-bound/);
    await expect(page.locator('#pf-overrides')).toBeHidden();
    const profile = await activeProfile(page);
    expect(profile.planets[0].values['building.1']).toEqual({ game: 30 });

    // The range tab starts from the level of the technology picked there.
    await page.locator('#tabtag-2').click();
    await expect(page.locator('#tab2-from-level')).toHaveValue('30');
    await expect(page.locator('#tab2-to-level')).toHaveValue('33');
    await page.locator('#tech-types-select').selectOption('113');
    await expect(page.locator('#tab2-from-level')).toHaveValue('14');
    // "to" was not touched by hand, so it follows the lower level too.
    await expect(page.locator('#tab2-to-level')).toHaveValue('17');
    // The moon's robotics factory, not the planet's.
    await page.locator('#tech-types-select').selectOption({ index: await page.evaluate(() => {
        const select = /** @type {HTMLSelectElement} */ (document.getElementById('tech-types-select'));
        return Array.from(select.options).findIndex((o) => o.value === '14' && o.parentElement === select.querySelectorAll('optgroup')[1]);
    }) });
    await expect(page.locator('#tab2-from-level')).toHaveValue('8');

    // Another planet brings its own levels to the rows left alone.
    await page.locator('#pf-planet').selectOption({ label: 'Beta [2:150:12]' });
    expect(await rowLevels(page, 'table-1-2', 2)).toEqual(['24', '24']);
});

test('costs rows left alone follow another planet, rows planned by hand stay', async ({ page }) => {
    await mockServerData(page);
    await openWithProfile(page, '/costs');

    await page.locator('#tabtag-1').click();
    const crystalTo = page.locator('#table-1-2 tr').nth(2).locator('input').nth(1);
    await crystalTo.fill('30');
    await crystalTo.blur();

    // Beta's levels are lower: the idle metal row goes down with them.
    await page.locator('#pf-planet').selectOption({ label: 'Beta [2:150:12]' });
    expect(await rowLevels(page, 'table-1-2', 1)).toEqual(['28', '28']);
    expect(await rowLevels(page, 'table-1-2', 2)).toEqual(['26', '30']);
    // The planned row is recalculated for Beta's factories, not cleared.
    await expect(page.locator('#table-1-2 tr').nth(2).locator('td').nth(4)).not.toHaveText('0');

    await page.locator('#tabtag-2').click();
    await expect(page.locator('#tab2-from-level')).toHaveValue('28');
    await expect(page.locator('#tab2-to-level')).toHaveValue('31');
    await page.locator('#tab2-to-level').fill('35');
    await page.locator('#tab2-to-level').blur();
    await page.locator('#pf-planet').selectOption({ label: 'Alpha [2:148:8]' });
    await expect(page.locator('#tab2-from-level')).toHaveValue('28');
    await expect(page.locator('#tab2-to-level')).toHaveValue('35');
    expect(await rowLevels(page, 'table-1-2', 1)).toEqual(['30', '30']);
});

// The LF costs: the account fields, and one planet of the profile whose
// factories, life form and life-form buildings feed the calculation.

test('LF costs take the account and a planet from the profile', async ({ page }) => {
    await openWithProfile(page, '/lfcosts');

    await page.locator('#param-researches-tab').click();
    await expect(page.locator('#hyper-tech-level')).toHaveValue('8');
    await expect(page.locator('#hyper-tech-level')).toHaveClass(/pf-bound/);
    await page.locator('#param-common-tab').click();
    await expect(page.locator('#class-0')).toBeChecked();
    await expect(page.locator('#class-0').locator('xpath=ancestor::fieldset')).toHaveClass(/pf-bound/);

    await expect(page.locator('#pf-planet option')).toHaveCount(3);
    await expect(page.locator('#pf-planet option:checked')).toHaveText('Alpha [2:148:8]');
    await page.locator('#param-buildings-tab').click();
    await expect(page.locator('#robot-factory-level')).toHaveValue('10');
    await expect(page.locator('#nanite-factory-level')).toHaveValue('6');
    await page.locator('#param-lifeforms-tab').click();
    await expect(page.locator('#race-selector')).toHaveValue('1');
    await expect(page.locator('#research-centre-level')).toHaveValue('10');
    await expect(page.locator('#research-centre-level')).toBeVisible();
    await expect(page.locator('#sc-capacity-increase')).toHaveValue('1.23');
    // The global life-form research reductions: the game's entry 11201.
    await expect(page.locator('#research-time-reduction')).toHaveValue('0.3091');
    await expect(page.locator('#research-cost-reduction')).toHaveValue('0');
    await expect(page.locator('#research-time-reduction').locator('xpath=ancestor::div[contains(@class,"input-group")]')).toHaveClass(/pf-bound/);

    await expect(page.locator('#reset')).toBeHidden();
    // Loading wrote nothing back.
    await expect(page.locator('#pf-overrides')).toBeHidden();
});

test('another planet brings its life form and buildings, and is remembered', async ({ page }) => {
    await openWithProfile(page, '/lfcosts');

    await page.locator('#pf-planet').selectOption({ label: 'Beta [2:150:12]' });
    await expect(page.locator('#race-selector')).toHaveValue('2');
    await expect(page.locator('#megalith-level')).toHaveValue('3');
    await expect(page.locator('#megalith-level')).toBeVisible();
    await expect(page.locator('#mrc-level')).toHaveValue('2');
    await expect(page.locator('#rune-tech-level')).toHaveValue('7');
    await expect(page.locator('#research-centre-level')).toBeHidden();
    await expect(page.locator('#pf-overrides')).toBeHidden();

    await page.reload();
    await expect(page.locator('#pf-planet option:checked')).toHaveText('Beta [2:150:12]');
    await expect(page.locator('#megalith-level')).toHaveValue('3');
});

test('an LF building level becomes an override of the planet', async ({ page }) => {
    await openWithProfile(page, '/lfcosts');

    await page.locator('#research-centre-level').fill('12');
    await page.locator('#research-centre-level').blur();
    await expect(page.locator('#research-centre-level')).toHaveClass(/pf-differs/);
    await expect(page.locator('#pf-overrides')).toHaveText('1');
    let profile = await activeProfile(page);
    expect(profile.planets[0].values['lf.building.11103']).toEqual({ game: 10, override: 12 });

    await page.locator('#research-centre-level + .pf-reset').click();
    await expect(page.locator('#research-centre-level')).toHaveValue('10');
    profile = await activeProfile(page);
    expect(profile.planets[0].values['lf.building.11103']).toEqual({ game: 10 });
});

test('"no profile" gives the LF costs their own values back', async ({ page }) => {
    await page.goto('/lfcosts');
    await page.locator('#param-researches-tab').click();
    await page.locator('#hyper-tech-level').fill('3');
    await page.locator('#hyper-tech-level').blur();
    await page.locator('#param-buildings-tab').click();
    await page.locator('#robot-factory-level').fill('4');
    await page.locator('#robot-factory-level').blur();

    await importExport(page);
    await expect(page.locator('#robot-factory-level')).toHaveValue('10');
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('options_lfcosts') || '{}'));
    expect(stored.hyperTechLevel).toBe(3);
    expect(stored.robotFactoryLevel).toBe(4);

    await page.locator('#pf-select').selectOption('');
    await expect(page.locator('#robot-factory-level')).toHaveValue('4');
    await page.locator('#param-researches-tab').click();
    await expect(page.locator('#hyper-tech-level')).toHaveValue('3');
    await expect(page.locator('#pf-planet-box')).toBeHidden();
    await expect(page.locator('.pf-bound')).toHaveCount(0);
    await expect(page.locator('#reset')).toBeVisible();
});

test('LF costs fill in the planet levels as the start levels, unbound', async ({ page }) => {
    await openWithProfile(page, '/lfcosts');

    // Alpha is human: 11101 is the Residential Sector, 1001 here.
    expect(await rowLevels(page, 'table-1-1', 1001)).toEqual(['40', '40']);
    expect(await rowLevels(page, 'table-1-1', 1003)).toEqual(['10', '10']);
    await page.locator('#tabtag-2').click();
    await page.locator('#tech-types-select').selectOption('1001');
    await expect(page.locator('#tab2-from-level')).toHaveValue('40');
    await expect(page.locator('#tab2-to-level')).toHaveValue('43');

    // A research added to the multi-level table starts from the planet's level.
    await page.locator('#tabtag-1').click();
    await page.locator('#tabtag-1-2').click();
    await page.locator('#research-race-dd-1').selectOption('1');
    await page.locator('#research-select-1').selectOption('1101');
    await page.locator('#research-add-btn-1').click();
    expect(await rowLevels(page, 'table-1-2', 1101)).toEqual(['8', '8']);

    const from = page.locator('#table-1-1 tr').nth(1).locator('input').first();
    await page.locator('#tabtag-1-1').click();
    await from.fill('30');
    await from.blur();
    await expect(from).not.toHaveClass(/pf-bound/);
    await expect(page.locator('#pf-overrides')).toBeHidden();
    const profile = await activeProfile(page);
    expect(profile.planets[0].values['lf.building.11101']).toEqual({ game: 40 });

    await page.locator('#tabtag-2').click();
    await page.locator('#tech-types-select').selectOption('1101');
    await expect(page.locator('#tab2-from-level')).toHaveValue('8');
});

test('LF costs rows left alone follow another planet, rows planned by hand stay', async ({ page }) => {
    await openWithProfile(page, '/lfcosts');

    await page.locator('#tabtag-1').click();
    const to = page.locator('#table-1-1 tr').nth(3).locator('input').nth(1);
    expect(await rowLevels(page, 'table-1-1', 1003)).toEqual(['10', '10']);
    await to.fill('15');
    await to.blur();
    await page.locator('#tabtag-2').click();
    await page.locator('#tech-types-select').selectOption('1001');
    await page.locator('#tab2-to-level').fill('45');
    await page.locator('#tab2-to-level').blur();

    // The colony has no life form: its levels are all 0.
    await page.locator('#pf-planet').selectOption({ label: 'Colony [3:20:4]' });
    expect(await rowLevels(page, 'table-1-1', 1001)).toEqual(['0', '0']);
    expect(await rowLevels(page, 'table-1-1', 1003)).toEqual(['10', '15']);
    await expect(page.locator('#tab2-from-level')).toHaveValue('40');
    await expect(page.locator('#tab2-to-level')).toHaveValue('45');
});

test('graviton takes the account and a planet from the profile', async ({ page }) => {
    await openWithProfile(page, '/graviton');

    // Commander and geologist only: no engineer, so no officers' energy bonus.
    await expect(page.locator('#commander')).toBeChecked();
    await expect(page.locator('#geologist')).toBeChecked();
    await expect(page.locator('#engineer')).not.toBeChecked();
    await expect(page.locator('#engineer')).toHaveClass(/pf-bound/);
    await expect(page.locator('#player-class-1')).toBeChecked();
    await expect(page.locator('#player-class-1').locator('xpath=ancestor::fieldset')).toHaveClass(/pf-bound/);
    await expect(page.locator('#trader-bonus')).toBeChecked();
    await expect(page.locator('#energy-tech-level')).toHaveValue('14');
    await expect(page.locator('#hyper-tech-level')).toHaveValue('8');
    await expect(page.locator('#total-lf-energy-bonus')).toHaveValue('0.5');
    await expect(page.locator('#sc-capacity-increase')).toHaveValue('1.23');

    await expect(page.locator('#pf-planet option')).toHaveCount(3);
    await expect(page.locator('#pf-planet option:checked')).toHaveText('Alpha [2:148:8]');
    await expect(page.locator('#shipyard-level')).toHaveValue('12');
    await expect(page.locator('#nanites-factory-level')).toHaveValue('6');
    await expect(page.locator('#max-planet-temp')).toHaveValue('41');
    await expect(page.locator('#solar-plant-level')).toHaveValue('25');
    await expect(page.locator('#fusion-plant-level')).toHaveValue('12');
    await expect(page.locator('#solar-satellites-count')).toHaveValue('250');
    await expect(page.locator('#solar-satellites-count')).toHaveClass(/pf-bound/);
    // Percentages are the player's alone: bound, but never marked.
    await expect(page.locator('#solar-plant-percent')).not.toHaveClass(/pf-bound/);
    await expect(page.locator('#disr-chamber-level')).toHaveValue('0');

    await expect(page.locator('#reset')).toBeHidden();
    // Loading wrote nothing back.
    await expect(page.locator('#pf-overrides')).toBeHidden();
});

test('another planet in graviton brings its plants and Disruption Chamber, and is remembered', async ({ page }) => {
    await openWithProfile(page, '/graviton');

    await page.locator('#pf-planet').selectOption({ label: 'Beta [2:150:12]' });
    await expect(page.locator('#max-planet-temp')).toHaveValue('-50');
    await expect(page.locator('#solar-satellites-count')).toHaveValue('300');
    await expect(page.locator('#disr-chamber-level')).toHaveValue('4');
    await expect(page.locator('#pf-overrides')).toBeHidden();

    await page.reload();
    await expect(page.locator('#pf-planet option:checked')).toHaveText('Beta [2:150:12]');
    await expect(page.locator('#disr-chamber-level')).toHaveValue('4');
});

test('graviton edits become overrides of the account and the planet', async ({ page }) => {
    await openWithProfile(page, '/graviton');

    await page.locator('#solar-satellites-count').fill('400');
    await page.locator('#solar-satellites-count').blur();
    await page.locator('#engineer').check();
    await expect(page.locator('#solar-satellites-count')).toHaveClass(/pf-differs/);
    await expect(page.locator('#pf-overrides')).toHaveText('2');
    let profile = await activeProfile(page);
    expect(profile.planets[0].values['ship.212']).toEqual({ game: 250, override: 400 });
    expect(profile.account.values['officer.engineer']).toEqual({ game: false, override: true });

    await page.locator('#solar-satellites-count + .pf-reset').click();
    await expect(page.locator('#solar-satellites-count')).toHaveValue('250');
    profile = await activeProfile(page);
    expect(profile.planets[0].values['ship.212']).toEqual({ game: 250 });
});

test('"no profile" gives graviton its own values back', async ({ page }) => {
    await page.goto('/graviton');
    await page.locator('#solar-plant-level').fill('7');
    await page.locator('#solar-plant-level').blur();
    await page.locator('#engineer').check();

    await importExport(page);
    await expect(page.locator('#solar-plant-level')).toHaveValue('25');
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('options_graviton') || '{}'));
    expect(stored.solarPlantLevel).toBe(7);
    expect(stored.engineer).toBe(true);
    expect(stored.energyBonus).toBe(1);

    await page.locator('#pf-select').selectOption('');
    await expect(page.locator('#solar-plant-level')).toHaveValue('7');
    await expect(page.locator('#engineer')).toBeChecked();
    await expect(page.locator('#commander')).not.toBeChecked();
    await expect(page.locator('#pf-planet-box')).toBeHidden();
    await expect(page.locator('.pf-bound')).toHaveCount(0);
    await expect(page.locator('#reset')).toBeVisible();
});

test('graviton takes the debris settings from the universe, and keeps a changed one', async ({ page }) => {
    await page.route('**/ajax.php?*service=serverdata*', (route) => route.fulfill({
        status: 200, contentType: 'application/json',
        body: JSON.stringify({ speed: '5', debrisFactor: '0.75', deuteriumInDebris: '1' }),
    }));
    await openWithProfile(page, '/graviton');

    const debris = page.locator('#debris-percent');
    const deut = page.locator('#deut-in-debris');
    await expect(page.locator('#universe-speed')).toHaveValue('5');
    // A share no preset offers is added to the select.
    await expect(debris).toHaveValue('75');
    await expect(debris.locator('option:checked')).toHaveText('75%');
    await expect(debris).toHaveClass(/pf-bound/);
    await expect(deut).toBeChecked();
    await expect(deut).toHaveClass(/pf-bound/);
    await expect(page.locator('#deuterium-recyclable')).not.toHaveText('0');

    await debris.selectOption('30');
    await expect(debris).toHaveClass(/pf-differs/);
    await page.reload();
    await expect(debris).toHaveValue('30');
    await expect(debris).toHaveClass(/pf-differs/);
    // The choice is the universe's, not the profile's, but it still differs from the game.
    await expect(page.locator('#pf-overrides')).toHaveText('1');

    await page.locator('#debris-percent + .pf-reset').click();
    await expect(debris).toHaveValue('75');
    await expect(debris).not.toHaveClass(/pf-differs/);
    await expect(page.locator('#pf-overrides')).toBeHidden();
});

test('"no profile" gives graviton its own debris settings back', async ({ page }) => {
    await page.route('**/ajax.php?*service=serverdata*', (route) => route.fulfill({
        status: 200, contentType: 'application/json',
        body: JSON.stringify({ speed: '5', debrisFactor: '0.5', deuteriumInDebris: '1' }),
    }));
    await page.goto('/graviton');
    await page.locator('#debris-percent').selectOption('40');

    await importExport(page);
    await expect(page.locator('#debris-percent')).toHaveValue('50');
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('options_graviton') || '{}'));
    expect(stored.debrisPercent).toBe(40);
    expect(stored.deutInDebris).toBe(false);

    await page.locator('#pf-select').selectOption('');
    await expect(page.locator('#debris-percent')).toHaveValue('40');
    await expect(page.locator('#deut-in-debris')).not.toBeChecked();
    await expect(page.locator('#universe-speed')).toHaveValue('1');
});

// The available resources (graviton, terraformer): the crystal and deuterium on the planet
// shown, as the game last reported them, with a caption that says how old they are.
const HOUR_MS = 60 * 60 * 1000;

/**
 * The Companion fixture exported at `exportedAtMs`, with readings on Alpha and
 * Beta and none on Colony, changed by `edit`.
 */
function exportWithResources(exportedAtMs, edit = () => {}) {
    return companionExport((raw) => {
        raw.exportedAt = new Date(exportedAtMs).toISOString();
        raw.planets['900001'].resources = { metal: 1, crystal: 12345, deuterium: 6789, energy: 0 };
        raw.planets['900002'].resources = { metal: 2, crystal: 222, deuterium: 333, energy: 0 };
        delete raw.planets['900003'].resources;
        edit(raw);
    });
}

/** Companion's reading of Alpha, taken at `atMs`. */
const alphaReading = (atMs, crystal, deuterium) => (raw) => {
    raw.pfgCompanion = { resources: { 900001: { metal: 0, crystal, deuterium, at: new Date(atMs).toISOString() } } };
};

/** A Sync after load whose export is no newer, with only a new reading of Alpha. */
async function syncAlphaReading(page, exportedAtMs, atMs, crystal, deuterium) {
    const payload = companionPayload(exportWithResources(exportedAtMs, alphaReading(atMs, crystal, deuterium)));
    await page.evaluate(([name, detail]) => document.dispatchEvent(new CustomEvent(name, { detail })), [COMPANION_EVENT, payload]);
}

/** The settings graviton or terraformer saved, available resources included. */
function storedOptions(page, calc) {
    return page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '{}'), 'options_' + calc);
}

// Graviton and terraformer share the markup: #crystal-available,
// #deuterium-available, and the caption in #resources-age-row.
for (const calc of ['graviton', 'terraformer']) {
    test(`${calc} fills the available resources from the planet, and they win over the saved ones on load`, async ({ page }) => {
        await page.goto('/' + calc);
        await importExport(page, JSON.stringify(exportWithResources(Date.now())));

        const crystal = page.locator('#crystal-available');
        const caption = page.locator('#resources-age');
        await expect(crystal).toHaveValue('12345');
        await expect(page.locator('#deuterium-available')).toHaveValue('6789');
        await expect(caption).toBeVisible();
        await expect(caption).toContainText('Game data as of');
        await expect(caption).toHaveClass(/text-body-secondary/);
        await expect(caption).not.toHaveClass(/pf-resources-stale/);
        // The calculator recalculated with them, and saved them as it saves its own.
        await expect.poll(async () => (await storedOptions(page, calc)).crysAvailable).toBe(12345);

        // Typing hides the caption; the typed value is saved, and loses to the reading on load.
        await crystal.fill('5');
        await crystal.blur();
        await expect(page.locator('#resources-age-row')).toBeHidden();
        await expect.poll(async () => (await storedOptions(page, calc)).crysAvailable).toBe(5);
        await page.reload();
        await expect(crystal).toHaveValue('12345');
        await expect(caption).toBeVisible();
    });

    test(`another planet in ${calc} brings its own resources, or leaves the fields without a reading`, async ({ page }) => {
        await page.goto('/' + calc);
        // The export is two hours old; Companion read Alpha just now.
        const now = Date.now();
        await importExport(page, JSON.stringify(exportWithResources(now - 2 * HOUR_MS, alphaReading(now, 100, 200))));
        const crystal = page.locator('#crystal-available');
        const deut = page.locator('#deuterium-available');
        const caption = page.locator('#resources-age');
        await expect(crystal).toHaveValue('100');
        await expect(caption).not.toHaveClass(/pf-resources-stale/);

        await page.locator('#pf-planet').selectOption({ label: 'Beta [2:150:12]' });
        await expect(crystal).toHaveValue('222');
        await expect(deut).toHaveValue('333');
        await expect(caption).toBeVisible();
        await expect(caption).toHaveClass(/pf-resources-stale/);

        // Colony has no reading: Beta's go back to 0, without a caption; what
        // the player typed stays.
        await deut.fill('55');
        await deut.blur();
        await page.locator('#pf-planet').selectOption({ label: 'Colony [3:20:4]' });
        await expect(page.locator('#resources-age-row')).toBeHidden();
        await expect(crystal).toHaveValue('0');
        await expect(deut).toHaveValue('55');
        await expect.poll(async () => (await storedOptions(page, calc)).crysAvailable).toBe(0);

        // A planet picked again overwrites what was typed.
        await page.locator('#pf-planet').selectOption({ label: 'Alpha [2:148:8]' });
        await crystal.fill('7');
        await page.locator('#pf-planet').selectOption({ label: 'Beta [2:150:12]' });
        await page.locator('#pf-planet').selectOption({ label: 'Alpha [2:148:8]' });
        await expect(crystal).toHaveValue('100');
        await expect(caption).toBeVisible();
    });

    test(`a Sync with a newer reading refills ${calc}'s resources, but not a field the player typed into`, async ({ page }) => {
        await page.goto('/' + calc);
        const exportedAt = Date.now() - 10 * 60 * 1000;
        await importExport(page, JSON.stringify(exportWithResources(exportedAt)));
        const crystal = page.locator('#crystal-available');
        const deut = page.locator('#deuterium-available');
        await expect(crystal).toHaveValue('12345');

        await syncAlphaReading(page, exportedAt, Date.now() - 60 * 1000, 500, 600);
        await expect(crystal).toHaveValue('500');
        await expect(deut).toHaveValue('600');
        await expect(page.locator('#resources-age')).toBeVisible();
        await expect.poll(async () => (await storedOptions(page, calc)).deutAvailable).toBe(600);

        await crystal.fill('42');
        await crystal.blur();
        await expect(page.locator('#resources-age-row')).toBeHidden();
        await syncAlphaReading(page, exportedAt, Date.now(), 900, 1000);
        await expect(deut).toHaveValue('1000');
        await expect(crystal).toHaveValue('42');
        // One field of the group still shows the player's value: no caption.
        await expect(page.locator('#resources-age-row')).toBeHidden();
    });

    test(`without a profile ${calc} keeps its own available resources, without a caption`, async ({ page }) => {
        await page.goto('/' + calc);
        await page.locator('#crystal-available').fill('777');
        await page.locator('#crystal-available').blur();
        await page.reload();
        await expect(page.locator('#crystal-available')).toHaveValue('777');
        await expect(page.locator('#resources-age-row')).toBeHidden();
    });
}

// The available resources of the cost calculator's range tab: the body is the
// one the picked technology is built on - the moon for a moon building, else
// the planet - and both of its tables (producers, the rest) get the reading.

/** A cell of the range tab's "resources needed" row, by column (1: metal). */
function costsNeeded(page, table, column) {
    return page.locator(`#${table} tr:nth-last-child(2) td:nth-child(${column + 1})`);
}

test('costs fills the range tab\'s available resources from the planet, or from the moon for a moon building', async ({ page }) => {
    await mockServerData(page);
    await page.goto('/costs');
    await importExport(page, JSON.stringify(exportWithResources(Date.now(), (raw) => {
        raw.planets['900001'].resources = { metal: 1e12, crystal: 1e12, deuterium: 1e12, energy: 0 };
        raw.moons['900004'].resources = { metal: 11, crystal: 22, deuterium: 33, energy: 0 };
    })));
    await page.locator('#tabtag-2').click();

    // The metal mine is built on the planet.
    await expect(page.locator('#prods-metal-available')).toHaveValue('1000000000000');
    await expect(page.locator('#prods-crystal-available')).toHaveValue('1000000000000');
    await expect(page.locator('#prods-deut-available')).toHaveValue('1000000000000');
    const prodsCaption = page.locator('#prods-resources-age');
    await expect(prodsCaption).toBeVisible();
    await expect(prodsCaption).toContainText('Game data as of');
    // Recalculated: nothing is left to deliver.
    await expect(costsNeeded(page, 'prods-table', 1)).toHaveText('0');

    // A research is the planet's too, and shows in the other table.
    await page.locator('#tech-types-select').selectOption('113');
    await expect(page.locator('#commons-metal-available')).toHaveValue('1000000000000');
    await expect(page.locator('#commons-resources-age')).toBeVisible();

    // The Lunar Base is built on the moon: every table takes the moon's reading.
    await page.locator('#tech-types-select').selectOption('41');
    await expect(page.locator('#commons-metal-available')).toHaveValue('11');
    await expect(page.locator('#commons-crystal-available')).toHaveValue('22');
    await expect(page.locator('#commons-deut-available')).toHaveValue('33');
    await expect(page.locator('#prods-metal-available')).toHaveValue('11');
    await expect(page.locator('#commons-resources-age')).toBeVisible();
    await expect(costsNeeded(page, 'commons-table', 1)).not.toHaveText('0');

    // Back on the planet, another planet brings its own reading.
    await page.locator('#tech-types-select').selectOption('1');
    await expect(page.locator('#prods-metal-available')).toHaveValue('1000000000000');
    await page.locator('#pf-planet').selectOption({ label: 'Beta [2:150:12]' });
    await expect(page.locator('#prods-metal-available')).toHaveValue('2');
    await expect(page.locator('#prods-crystal-available')).toHaveValue('222');
    await expect(page.locator('#prods-deut-available')).toHaveValue('333');
    await expect(costsNeeded(page, 'prods-table', 1)).not.toHaveText('0');

    // Colony has no reading: Beta's go back to 0, the caption goes.
    await page.locator('#pf-planet').selectOption({ label: 'Colony [3:20:4]' });
    await expect(prodsCaption).toBeHidden();
    await expect(page.locator('#prods-metal-available')).toHaveValue('0');
    await expect(page.locator('#prods-crystal-available')).toHaveValue('0');
});

test('a Sync with a newer reading refills costs\' available resources, but not a field the player typed into', async ({ page }) => {
    await mockServerData(page);
    await page.goto('/costs');
    const exportedAt = Date.now() - 10 * 60 * 1000;
    await importExport(page, JSON.stringify(exportWithResources(exportedAt)));
    await page.locator('#tabtag-2').click();
    const crystal = page.locator('#prods-crystal-available');
    const deut = page.locator('#prods-deut-available');
    await expect(crystal).toHaveValue('12345');

    await syncAlphaReading(page, exportedAt, Date.now() - 60 * 1000, 500, 600);
    await expect(crystal).toHaveValue('500');
    await expect(deut).toHaveValue('600');
    await expect(page.locator('#prods-resources-age')).toBeVisible();

    await crystal.fill('42');
    await crystal.blur();
    await expect(page.locator('#prods-resources-age')).toBeHidden();
    await syncAlphaReading(page, exportedAt, Date.now(), 900, 1000);
    await expect(deut).toHaveValue('1000');
    await expect(crystal).toHaveValue('42');
    await expect(page.locator('#prods-resources-age')).toBeHidden();
    // The other table's fields were not typed into: they follow the Sync.
    await expect(page.locator('#commons-crystal-available')).toHaveValue('900');
});

test('without a profile costs keeps the available resources typed in, without a caption', async ({ page }) => {
    await mockServerData(page);
    await page.goto('/costs');
    await page.locator('#tabtag-2').click();
    await page.locator('#prods-metal-available').fill('777');
    await page.locator('#prods-metal-available').blur();
    await page.locator('#tech-types-select').selectOption('2');
    await expect(page.locator('#prods-metal-available')).toHaveValue('777');
    await expect(page.locator('#prods-resources-age')).toBeHidden();
});

/** The data row of a build table whose hidden first cell holds `techId`. */
function techRow(page, table, techId) {
    return page.locator(`#${table} tr`).filter({ has: page.locator('td:first-child', { hasText: new RegExp(`^${techId}$`) }) });
}

/** A cell of a build table's "resources needed" row, by column (1: metal), past the hidden id cell. */
function tableNeeded(page, table, column) {
    return page.locator(`#${table} tr:nth-last-child(2) td:nth-child(${column + 2})`);
}

test('costs fills the build tables\' available resources: the moon buildings\' from the moon, the others from the planet', async ({ page }) => {
    await mockServerData(page);
    await page.goto('/costs');
    // A metal mine to build, with nothing available yet.
    const mine = techRow(page, 'table-0-2', 1).locator('input.level-input');
    await mine.fill('20');
    await mine.blur();
    await expect(tableNeeded(page, 'table-0-2', 1)).not.toHaveText('0');

    await importExport(page, JSON.stringify(exportWithResources(Date.now(), (raw) => {
        raw.planets['900001'].resources = { metal: 1e12, crystal: 12345, deuterium: 6789, energy: 0 };
        raw.moons['900004'].resources = { metal: 11, crystal: 22, deuterium: 33, energy: 0 };
    })));
    for (const t of ['0-2', '0-4', '0-5', '0-6', '1-2', '1-4']) {
        await expect(page.locator(`#metal-available-${t}`)).toHaveValue('1000000000000');
        await expect(page.locator(`#crystal-available-${t}`)).toHaveValue('12345');
        await expect(page.locator(`#deut-available-${t}`)).toHaveValue('6789');
        await expect(page.locator(`#resources-age-${t}`)).not.toHaveClass(/d-none/);
    }
    for (const t of ['0-3', '1-3']) {
        await expect(page.locator(`#metal-available-${t}`)).toHaveValue('11');
        await expect(page.locator(`#crystal-available-${t}`)).toHaveValue('22');
        await expect(page.locator(`#deut-available-${t}`)).toHaveValue('33');
    }
    const caption = page.locator('#resources-age-0-2');
    await expect(caption).toBeVisible();
    await expect(caption).toContainText('Game data as of');
    // Recalculated: the metal is there.
    await expect(tableNeeded(page, 'table-0-2', 1)).toHaveText('0');

    // Typing hides the caption of that table only.
    await page.locator('#crystal-available-0-2').fill('5');
    await page.locator('#crystal-available-0-2').blur();
    await expect(caption).toBeHidden();
    await expect(page.locator('#resources-age-0-4')).not.toHaveClass(/d-none/);

    // Colony has no reading: the planet's tables go back to 0 but for what was
    // typed, and are recalculated; the moon's keep the moon's reading.
    await page.locator('#pf-planet').selectOption({ label: 'Colony [3:20:4]' });
    await expect(page.locator('#metal-available-0-2')).toHaveValue('0');
    await expect(page.locator('#crystal-available-0-2')).toHaveValue('5');
    await expect(page.locator('#crystal-available-1-4')).toHaveValue('0');
    await expect(page.locator('#resources-age-0-4')).toHaveClass(/d-none/);
    await expect(tableNeeded(page, 'table-0-2', 1)).not.toHaveText('0');
    await expect(page.locator('#metal-available-0-3')).toHaveValue('11');
    await expect(page.locator('#resources-age-0-3')).not.toHaveClass(/d-none/);

    // Beta brings its own.
    await page.locator('#pf-planet').selectOption({ label: 'Beta [2:150:12]' });
    await expect(page.locator('#metal-available-0-2')).toHaveValue('2');
    await expect(page.locator('#crystal-available-0-2')).toHaveValue('222');
});

// The LF costs: every table's available resources take the planet's reading;
// the calculator copies a value typed into one table into all the others.

/** The available resources of every LF costs table, as `outer-inner`. */
const LFCOSTS_RESOURCE_TABLES = ['0-1', '0-2', '1-1', '1-2', '2-1'];

test('LF costs fill the available resources of every table from the planet', async ({ page }) => {
    await page.goto('/lfcosts');
    // A Residential Sector to build, with nothing available yet.
    const sector = techRow(page, 'table-0-1', 1001).locator('input.level-input');
    await sector.fill('5');
    await sector.blur();
    await expect(tableNeeded(page, 'table-0-1', 1)).not.toHaveText('0');

    await importExport(page, JSON.stringify(exportWithResources(Date.now(), (raw) => {
        raw.planets['900001'].resources = { metal: 1e12, crystal: 12345, deuterium: 6789, energy: 0 };
    })));
    for (const t of LFCOSTS_RESOURCE_TABLES) {
        await expect(page.locator(`#metal-available-${t}`)).toHaveValue('1000000000000');
        await expect(page.locator(`#crystal-available-${t}`)).toHaveValue('12345');
        await expect(page.locator(`#deut-available-${t}`)).toHaveValue('6789');
        await expect(page.locator(`#resources-age-${t}`)).not.toHaveClass(/d-none/);
    }
    const caption = page.locator('#resources-age-0-1');
    await expect(caption).toBeVisible();
    await expect(caption).toContainText('Game data as of');
    // Recalculated: the metal is there.
    await expect(tableNeeded(page, 'table-0-1', 1)).toHaveText('0');

    // A value typed into one table goes to all of them, and so does the edit:
    // every caption goes.
    await page.locator('#crystal-available-0-1').fill('7');
    await page.locator('#crystal-available-0-1').blur();
    for (const t of LFCOSTS_RESOURCE_TABLES) {
        await expect(page.locator(`#crystal-available-${t}`)).toHaveValue('7');
        await expect(page.locator(`#resources-age-${t}`)).toHaveClass(/d-none/);
    }

    // Colony has no reading: Alpha's go back to 0 but for what was typed, and
    // the tables are recalculated.
    await page.locator('#pf-planet').selectOption({ label: 'Colony [3:20:4]' });
    for (const t of LFCOSTS_RESOURCE_TABLES) {
        await expect(page.locator(`#metal-available-${t}`)).toHaveValue('0');
        await expect(page.locator(`#crystal-available-${t}`)).toHaveValue('7');
    }
    await expect(tableNeeded(page, 'table-0-1', 1)).not.toHaveText('0');

    // Beta brings its own, on reload too.
    await page.locator('#pf-planet').selectOption({ label: 'Beta [2:150:12]' });
    await expect(page.locator('#crystal-available-2-1')).toHaveValue('222');
    await page.reload();
    await expect(page.locator('#deut-available-1-2')).toHaveValue('333');
    await expect(page.locator('#resources-age-0-1')).toBeVisible();
});

// Production: the one-planet tab's current resources take the reading of the
// planet the tab shows.

test('production fills the one-planet tab\'s current resources from the planet shown', async ({ page }) => {
    await page.goto('/production');
    await importExport(page, JSON.stringify(exportWithResources(Date.now())));
    await page.locator('[data-bs-target="#one-pln-acc-accum"]').click();
    const met = page.locator('#onepln-curr-met');
    const crys = page.locator('#onepln-curr-crys');
    const deut = page.locator('#onepln-curr-deut');
    const caption = page.locator('#onepln-resources-age');
    await expect(met).toBeVisible();
    await expect(met).toHaveValue('1');
    await expect(crys).toHaveValue('12345');
    await expect(deut).toHaveValue('6789');
    await expect(caption).toBeVisible();
    await expect(caption).toContainText('Game data as of');
    // Recalculated: what is there after no time at all is what there is.
    await expect(page.locator('#onepln-accumwhat-met')).toHaveText('1');

    await page.locator('#pf-planet').selectOption({ label: 'Beta [2:150:12]' });
    await expect(met).toHaveValue('2');
    await expect(crys).toHaveValue('222');
    await expect(page.locator('#onepln-accumwhat-met')).toHaveText('2');

    // The tab drawn again from production's own state keeps them.
    await page.locator('#param-researches-tab').click();
    await page.locator('#energy-tech-level').fill('15');
    await page.locator('#energy-tech-level').blur();
    await expect(met).toHaveValue('2');
    await expect(crys).toHaveValue('222');
    await expect(caption).not.toHaveClass(/d-none/);

    // Colony has no reading: Beta's go back to 0 but for what was typed.
    await met.fill('50');
    await met.blur();
    await expect(caption).toHaveClass(/d-none/);
    await page.locator('#pf-planet').selectOption({ label: 'Colony [3:20:4]' });
    await expect(met).toHaveValue('50');
    await expect(crys).toHaveValue('0');
    await expect(deut).toHaveValue('0');
    await expect(page.locator('#onepln-accumwhat-met')).toHaveText('50');

    // The pencil of a planet in the all-planets table shows it, with its reading.
    await page.locator('#mainTabs button[data-bs-target="#all-planets-panel"]').click();
    await page.locator('#all-planets-prod button.control-edit[data-pln="0"]').click();
    await expect(met).toHaveValue('1');
    await expect(crys).toHaveValue('12345');
});

test('the age of the reading is written in the page\'s language, not the browser\'s', async ({ page }) => {
    const at = Date.UTC(2026, 9, 29, 12, 34, 56);
    await page.goto('/ru/graviton');
    await importExport(page, JSON.stringify(exportWithResources(at)));
    const expected = await page.evaluate((ms) => new Date(ms).toLocaleString('ru'), at);
    await expect(page.locator('#resources-age')).toHaveText('Данные из игры на ' + expected);
    expect(expected).toMatch(/^29\.10\.2026/);
});

test('terraformer takes the account and a planet from the profile', async ({ page }) => {
    await openWithProfile(page, '/terraformer');

    // Commander and geologist only: no engineer, so no officers' energy bonus.
    await expect(page.locator('#commander')).toBeChecked();
    await expect(page.locator('#geologist')).toBeChecked();
    await expect(page.locator('#engineer')).not.toBeChecked();
    await expect(page.locator('#engineer')).toHaveClass(/pf-bound/);
    await expect(page.locator('#player-class-1')).toBeChecked();
    await expect(page.locator('#player-class-1').locator('xpath=ancestor::fieldset')).toHaveClass(/pf-bound/);
    await expect(page.locator('#trader-bonus')).toBeChecked();
    await expect(page.locator('#energy-tech-level')).toHaveValue('14');
    await expect(page.locator('#hyper-tech-level')).toHaveValue('8');
    await expect(page.locator('#total-lf-energy-bonus')).toHaveValue('0.5');
    await expect(page.locator('#sc-capacity-increase')).toHaveValue('1.23');
    await expect(page.locator('#lc-capacity-increase')).toHaveValue('2.5');
    await expect(page.locator('#lf-terraformer-rdc')).toHaveValue('4');
    await expect(page.locator('#lf-terraformer-rdc')).toHaveClass(/pf-bound/);
    await expect(page.locator('#lf-terraformer-time-rdc')).toHaveValue('4');
    await expect(page.locator('#lf-terraformer-time-rdc')).toHaveClass(/pf-bound/);

    await expect(page.locator('#pf-planet option')).toHaveCount(3);
    await expect(page.locator('#pf-planet option:checked')).toHaveText('Alpha [2:148:8]');
    await expect(page.locator('#robots-factory-level')).toHaveValue('10');
    await expect(page.locator('#shipyard-level')).toHaveValue('12');
    await expect(page.locator('#nanites-factory-level')).toHaveValue('6');
    await expect(page.locator('#max-planet-temp')).toHaveValue('41');
    await expect(page.locator('#solar-plant-level')).toHaveValue('25');
    await expect(page.locator('#fusion-plant-level')).toHaveValue('12');
    await expect(page.locator('#solar-satellites-count')).toHaveValue('250');
    await expect(page.locator('#solar-satellites-count')).toHaveClass(/pf-bound/);
    // The terraformer's current level is filled in where the range starts,
    // not bound, and the range ends at least one level above it.
    await expect(page.locator('#tf-level-from')).toHaveValue('5');
    await expect(page.locator('#tf-level-from')).not.toHaveClass(/pf-bound/);
    await expect(page.locator('#tf-level-to')).toHaveValue('6');
    await expect(page.locator('#added-fields')).toHaveText('5');
    await expect(page.locator('#disr-chamber-level')).toHaveValue('0');
    // Percentages are the player's alone: bound, but never marked.
    await expect(page.locator('#solar-plant-percent')).not.toHaveClass(/pf-bound/);

    await expect(page.locator('#reset')).toBeHidden();
    // Loading wrote nothing back.
    await expect(page.locator('#pf-overrides')).toBeHidden();
});

test('another planet in terraformer brings its levels and Disruption Chamber, and is remembered', async ({ page }) => {
    await openWithProfile(page, '/terraformer');

    await page.locator('#pf-planet').selectOption({ label: 'Beta [2:150:12]' });
    await expect(page.locator('#max-planet-temp')).toHaveValue('-50');
    await expect(page.locator('#solar-satellites-count')).toHaveValue('300');
    await expect(page.locator('#disr-chamber-level')).toHaveValue('4');
    await expect(page.locator('#tf-level-from')).toHaveValue('0');
    // "To" was already above Beta's level, so it is kept.
    await expect(page.locator('#tf-level-to')).toHaveValue('6');
    await expect(page.locator('#pf-overrides')).toBeHidden();

    await page.reload();
    await expect(page.locator('#pf-planet option:checked')).toHaveText('Beta [2:150:12]');
    await expect(page.locator('#disr-chamber-level')).toHaveValue('4');
});

test('a planet with no shipyard shows level 1 in terraformer without an override', async ({ page }) => {
    await openWithProfile(page, '/terraformer');

    await page.locator('#pf-planet').selectOption({ label: 'Colony [3:20:4]' });
    await expect(page.locator('#shipyard-level')).toHaveValue('1');
    await expect(page.locator('#pf-overrides')).toBeHidden();

    // Leaving the field must not turn the clamped 1 into an edit of the game's 0.
    await page.locator('#shipyard-level').focus();
    await page.locator('#shipyard-level').blur();
    await expect(page.locator('#pf-overrides')).toBeHidden();
    const profile = await activeProfile(page);
    expect(profile.planets[2].values['building.21']).toEqual({ game: 0 });
});

test('terraformer edits become overrides of the account and the planet', async ({ page }) => {
    await openWithProfile(page, '/terraformer');

    await page.locator('#solar-satellites-count').fill('400');
    await page.locator('#solar-satellites-count').blur();
    await page.locator('#engineer').check();
    await page.locator('#param-lifeforms-tab').click();
    await page.locator('#lf-terraformer-rdc').fill('10');
    await page.locator('#lf-terraformer-rdc').blur();
    await expect(page.locator('#solar-satellites-count')).toHaveClass(/pf-differs/);
    await expect(page.locator('#pf-overrides')).toHaveText('3');
    let profile = await activeProfile(page);
    expect(profile.planets[0].values['ship.212']).toEqual({ game: 250, override: 400 });
    expect(profile.account.values['officer.engineer']).toEqual({ game: false, override: true });
    expect(profile.account.values['lf.cost.33.cost']).toEqual({ game: 4, override: 10 });

    // The "from" level is filled in, not bound: an edit stays the calculator's.
    await page.locator('#tf-level-from').fill('7');
    await page.locator('#tf-level-from').blur();
    await expect(page.locator('#tf-level-from')).not.toHaveClass(/pf-differs/);
    await expect(page.locator('#pf-overrides')).toHaveText('3');

    // In an input group the restore button follows the group.
    await page.locator('.input-group:has(#lf-terraformer-rdc) + .pf-reset').click();
    await expect(page.locator('#lf-terraformer-rdc')).toHaveValue('4');
    profile = await activeProfile(page);
    expect(profile.account.values['lf.cost.33.cost']).toEqual({ game: 4 });
    expect(profile.planets[0].values['building.33']).toEqual({ game: 5 });

    // The time reduction is an override of its own; 0 is written as it is ("auto").
    await page.locator('#lf-terraformer-time-rdc').fill('0');
    await page.locator('#lf-terraformer-time-rdc').blur();
    await expect(page.locator('#lf-terraformer-time-auto')).toHaveText('auto: 8%');
    profile = await activeProfile(page);
    expect(profile.account.values['lf.cost.33.time']).toEqual({ game: 4, override: 0 });
    await page.locator('.input-group:has(#lf-terraformer-time-rdc) + .pf-reset').click();
    await expect(page.locator('#lf-terraformer-time-rdc')).toHaveValue('4');
    await expect(page.locator('#lf-terraformer-time-auto')).toBeHidden();
    profile = await activeProfile(page);
    expect(profile.account.values['lf.cost.33.time']).toEqual({ game: 4 });
});

test('"no profile" gives terraformer its own values back', async ({ page }) => {
    await page.goto('/terraformer');
    await page.locator('#solar-plant-level').fill('7');
    await page.locator('#solar-plant-level').blur();
    await page.locator('#tf-level-from').fill('3');
    await page.locator('#tf-level-from').blur();
    await page.locator('#engineer').check();

    await importExport(page);
    await expect(page.locator('#solar-plant-level')).toHaveValue('25');
    await expect(page.locator('#tf-level-from')).toHaveValue('5');
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('options_terraformer') || '{}'));
    expect(stored.solarPlantLevel).toBe(7);
    expect(stored.tfLevelFrom).toBe(3);
    expect(stored.engineer).toBe(true);
    expect(stored.energyBonus).toBe(1);

    await page.locator('#pf-select').selectOption('');
    await expect(page.locator('#solar-plant-level')).toHaveValue('7');
    await expect(page.locator('#tf-level-from')).toHaveValue('3');
    await expect(page.locator('#engineer')).toBeChecked();
    await expect(page.locator('#commander')).not.toBeChecked();
    await expect(page.locator('#pf-planet-box')).toBeHidden();
    await expect(page.locator('.pf-bound')).toHaveCount(0);
    await expect(page.locator('#reset')).toBeVisible();
});

test('a terraformer profile with no planet leaves the planet and the universe to the calculator', async ({ page }) => {
    await page.goto('/terraformer');
    await chooseAction(page, '__create');
    await page.locator('#pf-props-name').fill('Empty');
    await page.locator('#pf-props-go').click();
    await expect(page.locator('#pf-select option:checked')).toHaveText('Empty');
    await expect(page.locator('#pf-planet-box')).toBeHidden();

    await blurFill(page, '#solar-plant-level', '9');
    await blurFill(page, '#tf-level-from', '4');
    await page.locator('#universe-speed').selectOption('3');
    // The account is the profile's, planet or not.
    await page.locator('#engineer').check();
    const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('options_terraformer') || '{}'));
    await expect.poll(async () => (await stored()).universeSpeed).toBe(3);
    expect((await stored()).solarPlantLevel).toBe(9);
    expect((await stored()).tfLevelFrom).toBe(4);
    expect((await stored()).engineer).toBe(false);

    await page.locator('#pf-select').selectOption('');
    await expect(page.locator('#solar-plant-level')).toHaveValue('9');
    await expect(page.locator('#tf-level-from')).toHaveValue('4');
    await expect(page.locator('#universe-speed')).toHaveValue('3');
    await expect(page.locator('#engineer')).not.toBeChecked();
});

test('terraformer gives its own values back after a reload with a profile active', async ({ page }) => {
    await page.goto('/terraformer');
    await blurFill(page, '#solar-plant-level', '7');
    await page.locator('#engineer').check();
    await importExport(page);
    await page.reload();
    await expect(page.locator('#solar-plant-level')).toHaveValue('25');
    await expect(page.locator('#engineer')).not.toBeChecked();

    // The copy of the own values is taken again on the reload, from what options_terraformer kept.
    await page.locator('#pf-select').selectOption('');
    await expect(page.locator('#solar-plant-level')).toHaveValue('7');
    await expect(page.locator('#engineer')).toBeChecked();
});

test('terraformer takes the economy speed from the universe, and keeps a changed one', async ({ page }) => {
    await page.route('**/ajax.php?*service=serverdata*', (route) => route.fulfill({
        status: 200, contentType: 'application/json',
        body: JSON.stringify({ speed: '5', debrisFactor: '0.5', deuteriumInDebris: '0' }),
    }));
    await openWithProfile(page, '/terraformer');

    const speed = page.locator('#universe-speed');
    await expect(speed).toHaveValue('5');
    await expect(speed).toHaveClass(/pf-bound/);

    await speed.selectOption('2');
    await expect(speed).toHaveClass(/pf-differs/);
    await page.reload();
    await expect(speed).toHaveValue('2');
    await expect(speed).toHaveClass(/pf-differs/);
    // The choice is the universe's, not the profile's, but it still differs from the game.
    await expect(page.locator('#pf-overrides')).toHaveText('1');

    await page.locator('#universe-speed + .pf-reset').click();
    await expect(speed).toHaveValue('5');
    await expect(speed).not.toHaveClass(/pf-differs/);
    await expect(page.locator('#pf-overrides')).toBeHidden();
});

// Trade: the account, the shared exchange rates, the locked universe, and a
// coordinates select that copies a body's position without binding it.

/** Type into a trade field; the page reads its fields on keyup. */
async function typeTrade(page, selector, value) {
    await page.locator(selector).fill(value);
    await page.locator(selector).press('Enter');
}

test('trade takes the account from the profile and locks its universe', async ({ page }) => {
    await openWithProfile(page, '/trade');

    await expect(page.locator('#hypertech-lvl')).toHaveValue('8');
    await expect(page.locator('#player-class-0')).toBeChecked();
    await expect(page.locator('#sc-capacity-increase')).toHaveValue('1.23');
    await expect(page.locator('#lc-capacity-increase')).toHaveValue('2.5');
    await expect(page.locator('#hypertech-lvl')).toHaveClass(/pf-bound/);
    await expect(page.locator('fieldset:has(#player-class-0)')).toHaveClass(/pf-bound/);

    const profile = await activeProfile(page);
    await expect(page.locator('#country')).toHaveValue(profile.universe.country);
    await expect(page.locator('#country')).toBeDisabled();
    await expect(page.locator('#universe')).toBeDisabled();
    await expect(page.locator('#reset')).toBeHidden();

    // The dash, three planets and the moon; the coordinates move to the first planet.
    await expect(page.locator('#pf-body option')).toHaveCount(5);
    await expect(page.locator('#pf-body')).toHaveValue(profile.planets[0].id);
    await expect(page.locator('#coord-g')).toHaveValue('2');
    await expect(page.locator('#coord-s')).toHaveValue('148');
    await expect(page.locator('#coord-p')).toHaveValue('8');
    await expect(page.locator('#moon')).not.toBeChecked();
    // Loading wrote nothing back.
    await expect(page.locator('#pf-overrides')).toBeHidden();
});

test('a trade edit becomes an override that can be restored', async ({ page }) => {
    await openWithProfile(page, '/trade');

    await typeTrade(page, '#hypertech-lvl', '9');
    await expect(page.locator('#hypertech-lvl')).toHaveClass(/pf-differs/);
    await expect(page.locator('#pf-overrides')).toHaveText('1');
    let profile = await activeProfile(page);
    expect(profile.account.values['research.114']).toEqual({ game: 8, override: 9 });

    await page.locator('#hypertech-lvl + .pf-reset').click();
    await expect(page.locator('#hypertech-lvl')).toHaveValue('8');
    await expect(page.locator('#pf-overrides')).toBeHidden();
    profile = await activeProfile(page);
    expect(profile.account.values['research.114']).toEqual({ game: 8 });
});

test('trade rates go to the profile and production reads them', async ({ page }) => {
    await openWithProfile(page, '/trade');
    // The profile has no rates yet: trade shows the defaults, 3 : 2 : 1.
    await expect(page.locator('#rate-md')).toHaveValue('3');
    await expect(page.locator('#rate-cd')).toHaveValue('2');

    await page.locator('#rate-btn-1').click();
    const profile = await activeProfile(page);
    expect(profile.account.values.rates).toEqual({ override: [1, 2, 4] });
    // Rates have no game layer: bound, but never marked.
    await expect(page.locator('#rate-md')).not.toHaveClass(/pf-bound/);

    await page.goto('/production');
    await expect(page.locator('#exchange-rates-m')).toHaveValue('1');
    await expect(page.locator('#exchange-rates-c')).toHaveValue('2');
    await expect(page.locator('#exchange-rates-d')).toHaveValue('4');

    // 2.4 : 1.5 does not come back as 1.4999999999999998.
    await page.goto('/trade');
    await page.locator('#rate-btn-6').click();
    await page.reload();
    await expect(page.locator('#rate-md')).toHaveValue('2.4');
    await expect(page.locator('#rate-cd')).toHaveValue('1.5');
});

test('trade copies a moon\'s coordinates', async ({ page }) => {
    await openWithProfile(page, '/trade');
    const profile = await activeProfile(page);
    const moon = profile.moons[0];

    await page.locator('#pf-body').selectOption(moon.id);
    await expect(page.locator('#coord-g')).toHaveValue(String(moon.coords.galaxy));
    await expect(page.locator('#coord-s')).toHaveValue(String(moon.coords.system));
    await expect(page.locator('#coord-p')).toHaveValue(String(moon.coords.position));
    await expect(page.locator('#moon')).toBeChecked();

    // Coordinates typed by hand that match no body clear the select.
    await typeTrade(page, '#coord-p', '9');
    await expect(page.locator('#pf-body')).toHaveValue('');
    // The coordinates are the calculator's own: nothing went into the profile.
    await expect(page.locator('#pf-overrides')).toBeHidden();
});

test('"no profile" gives trade its own values and universe back', async ({ page }) => {
    await page.goto('/trade');
    await typeTrade(page, '#hypertech-lvl', '5');
    await page.locator('#rate-btn-1').click();
    const ownCountry = await page.locator('#country').inputValue();

    await importExport(page);
    await expect(page.locator('#hypertech-lvl')).toHaveValue('8');
    // The trade's own settings keep the values from before the profile.
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('options_trade') || '{}'));
    expect(stored.hyperTech).toBe(5);
    expect(stored.rates.md).toBe(4);
    expect(stored.country).toBe(ownCountry);

    await page.locator('#pf-select').selectOption('');
    await expect(page.locator('#hypertech-lvl')).toHaveValue('5');
    await expect(page.locator('#rate-md')).toHaveValue('4');
    await expect(page.locator('#rate-cd')).toHaveValue('2');
    await expect(page.locator('#country')).toHaveValue(ownCountry);
    await expect(page.locator('.pf-bound')).toHaveCount(0);
    await expect(page.locator('#country')).toBeEnabled();
    await expect(page.locator('#pf-body-box')).toBeHidden();
    await expect(page.locator('#reset')).toBeVisible();
});

test('a trade link wins over the profile on load', async ({ page }) => {
    await openWithProfile(page, '/trade');
    const profile = await activeProfile(page);
    const other = await page.evaluate((own) => {
        const country = Object.keys(unis).find((c) => c !== own && unis[c].length > 0);
        return { country, uni: unis[country][0][0] };
    }, profile.universe.country);

    await page.goto('/trade#rmd=2.5&rcd=1.5&st=0&dt=0&m=1000&l=' + other.country + ':' + other.uni + '&lc=3:200:5&lm=0');
    await page.reload();

    await expect(page.locator('#rate-md')).toHaveValue('2.5');
    await expect(page.locator('#rate-cd')).toHaveValue('1.5');
    // The link's universe is not the profile's: the picker stays free for this view.
    await expect(page.locator('#country')).toHaveValue(other.country);
    await expect(page.locator('#country')).toBeEnabled();
    await expect(page.locator('#universe')).toBeEnabled();
    await expect(page.locator('#coord-g')).toHaveValue('3');
    await expect(page.locator('#coord-s')).toHaveValue('200');
    await expect(page.locator('#coord-p')).toHaveValue('5');
    await expect(page.locator('#pf-body')).toHaveValue('');
    // The account still comes from the profile, and nothing of the link went into it.
    await expect(page.locator('#hypertech-lvl')).toHaveValue('8');
    await expect(page.locator('#pf-overrides')).toBeHidden();
    expect((await activeProfile(page)).account.values.rates).toBeUndefined();

    // An edit made afterwards does.
    await page.locator('#rate-btn-1').click();
    expect((await activeProfile(page)).account.values.rates).toEqual({ override: [1, 2, 4] });
});

// Expeditions: the account (class, hyperspace technology, the life-form
// bonuses, the cargo bonus of every ship in the table) and the universe's
// economy speed and strongest player. The fleet and the discovery bonuses stay
// the calculator's own.

/** Answer the universe settings request with a speed and a top score. */
async function mockExpeditionsUniverse(page, topScore) {
    await page.route('**/ajax.php?*service=serverdata*', (route) => route.fulfill({
        status: 200, contentType: 'application/json', body: JSON.stringify({ speed: '5', topScore }),
    }));
}

/** Fill a field and leave it: expeditions validates and recalculates on blur. */
async function blurFill(page, selector, value) {
    await page.locator(selector).fill(value);
    await page.locator(selector).blur();
}

test('expeditions takes the account from the profile', async ({ page }) => {
    await page.goto('/expeditions');
    // The 20% Expedition Resource Booster item, as a buff of the first planet.
    const withItem = JSON.parse(EXPORT);
    Object.values(withItem.planets)[0].buffs.push({
        rarity: 'common', itemUuid: '03ece11ef535f5ef49b203ff50a0466fda5a76e2', name: 'Expedition Resource Booster (20%) Bronze',
        buffStart: 1, buffEnd: null, effectStart: 1, effectEnd: null,
    });
    await importExport(page, JSON.stringify(withItem));

    await expect(page.locator('#player-class')).toHaveValue('1');
    await expect(page.locator('#player-class option:checked')).toHaveText('Collector');
    await expect(page.locator('#resource-discovery-booster')).toHaveValue('20');
    await expect(page.locator('#tech-hyper-level')).toHaveValue('8');
    await expect(page.locator('#percent-resources')).toHaveValue('4');
    await expect(page.locator('#percent-ships')).toHaveValue('2');
    await expect(page.locator('#class-bonus-collector')).toHaveValue('2.15');
    await expect(page.locator('#class-bonus-discoverer')).toHaveValue('0');
    await expect(page.locator('#lf-cargo-202')).toHaveValue('1.23');
    await expect(page.locator('#lf-cargo-203')).toHaveValue('2.5');
    await expect(page.locator('#lf-cargo-219')).toHaveValue('0');
    await expect(page.locator('#lf-cargo-209')).toHaveValue('0');

    for (const bound of ['#player-class', '#tech-hyper-level', '#percent-resources', '#percent-ships',
        '#class-bonus-collector', '#class-bonus-discoverer', '#resource-discovery-booster',
        '#lf-cargo-202', '#lf-cargo-203', '#lf-cargo-219']) {
        await expect(page.locator(bound)).toHaveClass(/pf-bound/);
    }
    // The calculator's own: the dark matter discovery bonus and the fleet.
    for (const own of ['#dark-matter-discovery-bonus', '#numSC']) {
        await expect(page.locator(own)).not.toHaveClass(/pf-bound/);
    }

    await expect(page.locator('#reset')).toBeHidden();
    // Loading wrote nothing back.
    await expect(page.locator('#pf-overrides')).toBeHidden();
});

test('an expeditions edit becomes an override that can be restored', async ({ page }) => {
    await openWithProfile(page, '/expeditions');
    await blurFill(page, '#numLC', '100');
    const capacity = await page.locator('#storage-capacity').textContent();

    await blurFill(page, '#tech-hyper-level', '9');
    await page.locator('#param-lf-tab').click();
    await blurFill(page, '#lf-cargo-203', '3');
    await expect(page.locator('#tech-hyper-level')).toHaveClass(/pf-differs/);
    await expect(page.locator('#lf-cargo-203')).toHaveClass(/pf-differs/);
    await expect(page.locator('#pf-overrides')).toHaveText('2');
    let profile = await activeProfile(page);
    expect(profile.account.values['research.114']).toEqual({ game: 8, override: 9 });
    expect(profile.account.values['lf.ship.203.cargo']).toEqual({ game: 2.5, override: 3 });
    await expect(page.locator('#storage-capacity')).not.toHaveText(capacity);

    await page.locator('#lf-cargo-203 + .pf-reset').click();
    await expect(page.locator('#lf-cargo-203')).toHaveValue('2.5');
    await page.locator('#param-common-tab').click();
    await page.locator('#tech-hyper-level + .pf-reset').click();
    await expect(page.locator('#tech-hyper-level')).toHaveValue('8');
    await expect(page.locator('#pf-overrides')).toBeHidden();
    // The restored bonus reached the calculation, not only the field.
    await expect(page.locator('#storage-capacity')).toHaveText(capacity);
    profile = await activeProfile(page);
    expect(profile.account.values['lf.ship.203.cargo']).toEqual({ game: 2.5 });
    expect(profile.account.values['research.114']).toEqual({ game: 8 });
});

test('the reset dialog names an expeditions cargo bonus in the page\'s words', async ({ page }) => {
    await openWithProfile(page, '/expeditions');
    await page.locator('#param-lf-tab').click();
    await blurFill(page, '#lf-cargo-203', '3');

    await page.locator('#pf-overrides').click();
    const label = page.locator('#pf-reset-rows tr').nth(0).locator('td').nth(2);
    await expect(label).not.toHaveText('lf.ship.203.cargo');
    await expect(label).not.toHaveText('');
});

test('the reset dialog names the expedition booster on another page', async ({ page }) => {
    // The plain fixture has no booster buff: add the 20% item and import it,
    // as 'expeditions takes the account from the profile' does.
    await page.goto('/expeditions');
    const withItem = JSON.parse(EXPORT);
    Object.values(withItem.planets)[0].buffs.push({
        rarity: 'common', itemUuid: '03ece11ef535f5ef49b203ff50a0466fda5a76e2', name: 'Expedition Resource Booster (20%) Bronze',
        buffStart: 1, buffEnd: null, effectStart: 1, effectEnd: null,
    });
    await importExport(page, JSON.stringify(withItem));
    await expect(page.locator('#resource-discovery-booster')).toHaveValue('20');

    await page.locator('#resource-discovery-booster').selectOption('35');
    await expect(page.locator('#pf-overrides')).toHaveText('1');

    await page.goto('/flight');
    await expect(page.locator('#pf-overrides')).toHaveText('1');
    await page.locator('#pf-overrides').click();
    const cells = page.locator('#pf-reset-rows tr').nth(0).locator('td');
    // Named, not keyed; the values shown as the expeditions select shows them.
    await expect(cells.nth(2)).not.toHaveText('item.expeditionResources');
    await expect(cells.nth(2)).not.toHaveText('');
    await expect(cells.nth(3)).toHaveText('20%');
    await expect(cells.nth(4)).toHaveText('35%');

    // Restoring works from the page that never showed the field.
    await page.locator('#pf-reset-go').click();
    await expect(page.locator('#pf-overrides')).toBeHidden();
    const profile = await activeProfile(page);
    expect(profile.account.values['item.expeditionResources']).toEqual({ game: 20 });
});

test('the cargo bonuses reader makes overrides of what it reads', async ({ page }) => {
    await openWithProfile(page, '/expeditions');

    await page.locator('#param-lf-tab').click();
    await page.locator('#open-lfbr').click();
    await page.locator('#own-api-input').fill(JSON.stringify({ ships: { 203: { cargo: 0.05 } } }));
    await page.locator('#lf-bonuses-read-btn').click();
    await expect(page.locator('#lf-cargo-203')).toHaveValue('5');
    // The export names a ship the player can build; one it leaves out has no bonus.
    await expect(page.locator('#lf-cargo-202')).toHaveValue('0');
    await expect(page.locator('#lf-cargo-203')).toHaveClass(/pf-differs/);
    const profile = await activeProfile(page);
    expect(profile.account.values['lf.ship.203.cargo']).toEqual({ game: 2.5, override: 5 });
    expect(profile.account.values['lf.ship.202.cargo']).toEqual({ game: 1.23, override: 0 });
});

test('expeditions takes the speed and the top score from the universe, and keeps a changed one', async ({ page }) => {
    // 20 million points fall into the "< 25.000.000" entry.
    await mockExpeditionsUniverse(page, '20000000');
    await openWithProfile(page, '/expeditions');

    const speed = page.locator('#universe-speed');
    const top = page.locator('#highTop');
    await expect(speed).toHaveValue('5');
    await expect(top).toHaveValue('2400000');
    await expect(speed).toHaveClass(/pf-bound/);
    await expect(top).toHaveClass(/pf-bound/);

    await top.selectOption('1200000');
    await speed.selectOption('2');
    await expect(top).toHaveClass(/pf-differs/);
    await expect(speed).toHaveClass(/pf-differs/);
    await page.reload();
    await expect(speed).toHaveValue('2');
    await expect(top).toHaveValue('1200000');
    await expect(top).toHaveClass(/pf-differs/);
    // The choices are the universe's, not the profile's, but they still differ from the game.
    await expect(page.locator('#pf-overrides')).toHaveText('2');

    await page.locator('#highTop + .pf-reset').click();
    await expect(top).toHaveValue('2400000');
    await expect(page.locator('#pf-overrides')).toHaveText('1');
    await page.locator('#universe-speed + .pf-reset').click();
    await expect(speed).toHaveValue('5');
    await expect(top).not.toHaveClass(/pf-differs/);
    await expect(page.locator('#pf-overrides')).toBeHidden();
});

test('"no profile" gives expeditions its own values back', async ({ page }) => {
    await mockExpeditionsUniverse(page, '20000000');
    await page.goto('/expeditions');
    await blurFill(page, '#tech-hyper-level', '5');
    await page.locator('#universe-speed').selectOption('3');
    await page.locator('#highTop').selectOption('3000000');
    await page.locator('#param-lf-tab').click();
    await blurFill(page, '#lf-cargo-203', '7');
    await blurFill(page, '#numLC', '50');

    await importExport(page);
    await expect(page.locator('#tech-hyper-level')).toHaveValue('8');
    await expect(page.locator('#lf-cargo-203')).toHaveValue('2.5');
    await expect(page.locator('#universe-speed')).toHaveValue('5');
    // The fleet is the calculator's, whoever is active.
    await expect(page.locator('#numLC')).toHaveValue('50');
    await blurFill(page, '#numSC', '20');
    // The calculator's own settings keep the values from before the profile.
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('options_expeditions') || '{}'));
    expect(stored.hyperTechLevel).toBe(5);
    expect(stored.lfShipsBonuses[1]).toBe(7);
    expect(stored.universeSpeed).toBe(3);
    expect(stored.highTop).toBe(3000000);

    await page.locator('#pf-select').selectOption('');
    await expect(page.locator('#tech-hyper-level')).toHaveValue('5');
    await expect(page.locator('#lf-cargo-203')).toHaveValue('7');
    await expect(page.locator('#universe-speed')).toHaveValue('3');
    await expect(page.locator('#highTop')).toHaveValue('3000000');
    await expect(page.locator('#numLC')).toHaveValue('50');
    await expect(page.locator('#numSC')).toHaveValue('20');
    await expect(page.locator('.pf-bound')).toHaveCount(0);
    await expect(page.locator('#reset')).toBeVisible();
});

test('an expeditions API link wins over the profile on load', async ({ page }) => {
    await mockExpeditionsUniverse(page, '20000000');
    await openWithProfile(page, '/expeditions');

    await page.goto('/expeditions?h=7&pr=10&us=3');
    // The top score is not in the link: it comes from the profile's universe.
    await expect(page.locator('#highTop')).toHaveValue('2400000');
    await expect(page.locator('#tech-hyper-level')).toHaveValue('7');
    await expect(page.locator('#percent-resources')).toHaveValue('10');
    // The speed is, and the universe does not take it back.
    await expect(page.locator('#universe-speed')).toHaveValue('3');
    await expect(page.locator('#universe-speed')).not.toHaveClass(/pf-bound/);
    // What the link did not name comes from the profile.
    await expect(page.locator('#percent-ships')).toHaveValue('2');
    await expect(page.locator('#lf-cargo-203')).toHaveValue('2.5');
    await expect(page.locator('#player-class')).toHaveValue('1');
    // Nothing of the link went into the profile.
    await expect(page.locator('#pf-overrides')).toBeHidden();
    let profile = await activeProfile(page);
    expect(profile.account.values['research.114']).toEqual({ game: 8 });
    expect(profile.account.values['lf.expedition.resources']).toEqual({ game: 4 });

    // An edit made afterwards does.
    await blurFill(page, '#percent-ships', '3');
    profile = await activeProfile(page);
    expect(profile.account.values['lf.expedition.ships']).toEqual({ game: 2, override: 3 });
    expect(profile.account.values['research.114']).toEqual({ game: 8 });
});

// Moon: the account (hyperspace technology, the class, the life-form bonuses),
// a planet (its Supra Refractor), a moon (its sensor phalanx, and the system it
// stands in as a convenience) and the universe's debris and galaxy settings.
// The size of the moon to destroy, the Deathstars, the target system and the
// unit counts stay the calculator's own.

/** Answer the universe settings request; by default with nothing the moon page takes. */
async function mockMoonUniverse(page, body = { speed: '1' }) {
    await page.route('**/ajax.php?*service=serverdata*', (route) => route.fulfill({
        status: 200, contentType: 'application/json', body: JSON.stringify(body),
    }));
}

/**
 * What the export leaves out for the moon page: the life-form bonuses, the
 * Supra Refractor of two planets (a Kaelesh building) and a second moon whose
 * game phalanx is 0. Moon A orbits Alpha at system 148, Moon B orbits Beta at 150.
 */
const MOON_PROFILE_EDIT = `
    profile.account.values['lf.phalanxRange'] = { game: 12.5 };
    profile.account.values['lf.classBooster.3'] = { game: 7.5 };
    profile.account.values['lf.ship.209.cargo'] = { game: 3.5 };
    profile.planets[0].values['lf.building.14112'] = { game: 30 };
    profile.planets[1].values['lf.building.14112'] = { game: 11 };
    const second = JSON.parse(JSON.stringify(profile.moons[0]));
    Object.assign(second, { id: 'moon-b', gameId: 900099, name: 'Moon B', planetId: profile.planets[1].id, coords: { galaxy: 2, system: 150, position: 12 } });
    second.values['building.42'] = { game: 0 };
    profile.moons.push(second);
`;

/** Import the fixture on the moon page and add what MOON_PROFILE_EDIT (and `extra`) say. */
async function openMoonWithProfile(page, extra = '') {
    await mockMoonUniverse(page);
    await openWithProfile(page, '/moon');
    await editProfile(page, MOON_PROFILE_EDIT + extra);
}

test('moon takes the account, a planet and a moon from the profile', async ({ page }) => {
    // A general, so the class shows in a checkbox.
    await openMoonWithProfile(page, "profile.account.values['class'] = { game: 2 };");

    await expect(page.locator('#hypertech-lvl')).toHaveValue('8');
    await expect(page.locator('#general-class')).toBeChecked();
    await expect(page.locator('#discoverer-class')).not.toBeChecked();
    await expect(page.locator('#rc-capacity-increase')).toHaveValue('3.5');
    await expect(page.locator('#phalanx-range-bonus')).toHaveValue('12.5');
    await expect(page.locator('#discoverer-bonus')).toHaveValue('7.5');

    await expect(page.locator('#pf-planet option')).toHaveCount(3);
    await expect(page.locator('#pf-planet option:checked')).toHaveText('Alpha [2:148:8]');
    await expect(page.locator('#supra-refractor')).toHaveValue('30');
    await expect(page.locator('#pf-moon option')).toHaveCount(2);
    await expect(page.locator('#pf-moon option:checked')).toHaveText('Moon [2:148:8]');
    await expect(page.locator('#phalanx-lvl')).toHaveValue('5');
    // The moon's system is put into "your system" without being bound.
    await expect(page.locator('#own-system')).toHaveValue('148');

    for (const bound of ['#hypertech-lvl', '#general-class', '#discoverer-class', '#rc-capacity-increase',
        '#phalanx-range-bonus', '#discoverer-bonus', '#supra-refractor', '#phalanx-lvl']) {
        await expect(page.locator(bound)).toHaveClass(/pf-bound/);
    }
    // The calculator's own.
    for (const own of ['#moon-size', '#ds-count', '#promo-moon', '#target-system', '#own-system', '#small-cargo']) {
        await expect(page.locator(own)).not.toHaveClass(/pf-bound/);
    }

    // The two resets that would write defaults into the profile are gone; the destruction one stays.
    await expect(page.locator('#reset-cr')).toBeHidden();
    await expect(page.locator('#reset-ph')).toBeHidden();
    await expect(page.locator('#reset-ds')).toBeVisible();
    // Loading wrote nothing back.
    await expect(page.locator('#pf-overrides')).toBeHidden();
});

test('a discoverer shows in its own checkbox in moon', async ({ page }) => {
    await openMoonWithProfile(page, "profile.account.values['class'] = { game: 3 };");
    await expect(page.locator('#discoverer-class')).toBeChecked();
    await expect(page.locator('#general-class')).not.toBeChecked();
    await expect(page.locator('#pf-overrides')).toBeHidden();
});

test('another planet in moon brings its Supra Refractor and its moon, and both are remembered', async ({ page }) => {
    await openMoonWithProfile(page);

    // Choosing a planet also shows its moon.
    await page.locator('#pf-planet').selectOption({ label: 'Beta [2:150:12]' });
    await expect(page.locator('#supra-refractor')).toHaveValue('11');
    await expect(page.locator('#pf-moon option:checked')).toHaveText('Moon B [2:150:12]');
    await expect(page.locator('#own-system')).toHaveValue('150');
    await expect(page.locator('#pf-overrides')).toBeHidden();

    // The planet with no life form has no Supra Refractor.
    await page.locator('#pf-planet').selectOption({ label: 'Colony [3:20:4]' });
    await expect(page.locator('#supra-refractor')).toHaveValue('0');

    await page.locator('#pf-planet').selectOption({ label: 'Alpha [2:148:8]' });
    await page.locator('#pf-moon').selectOption({ label: 'Moon B [2:150:12]' });
    await expect(page.locator('#supra-refractor')).toHaveValue('30');
    await expect(page.locator('#own-system')).toHaveValue('150');

    await page.reload();
    await expect(page.locator('#pf-planet option:checked')).toHaveText('Alpha [2:148:8]');
    await expect(page.locator('#pf-moon option:checked')).toHaveText('Moon B [2:150:12]');
    await expect(page.locator('#supra-refractor')).toHaveValue('30');
});

test('a moon with no phalanx shows level 1 in moon without an override', async ({ page }) => {
    await openMoonWithProfile(page);

    await page.locator('#pf-moon').selectOption({ label: 'Moon B [2:150:12]' });
    await expect(page.locator('#phalanx-lvl')).toHaveValue('1');
    await expect(page.locator('#pf-overrides')).toBeHidden();

    // Leaving the field must not turn the clamped 1 into an edit of the game's 0.
    await page.locator('#phalanx-lvl').focus();
    await page.locator('#phalanx-lvl').blur();
    await expect(page.locator('#pf-overrides')).toBeHidden();
    const profile = await activeProfile(page);
    expect(profile.moons[1].values['building.42']).toEqual({ game: 0 });
});

test('moon edits become overrides of the account, the planet and the moon', async ({ page }) => {
    await openMoonWithProfile(page);

    await blurFill(page, '#hypertech-lvl', '9');
    await page.locator('#param-lifeforms-tab').click();
    await blurFill(page, '#supra-refractor', '40');
    await blurFill(page, '#phalanx-lvl', '9');
    await expect(page.locator('#hypertech-lvl')).toHaveClass(/pf-differs/);
    await expect(page.locator('#supra-refractor')).toHaveClass(/pf-differs/);
    await expect(page.locator('#phalanx-lvl')).toHaveClass(/pf-differs/);
    await expect(page.locator('#pf-overrides')).toHaveText('3');
    let profile = await activeProfile(page);
    expect(profile.account.values['research.114']).toEqual({ game: 8, override: 9 });
    expect(profile.planets[0].values['lf.building.14112']).toEqual({ game: 30, override: 40 });
    expect(profile.moons[0].values['building.42']).toEqual({ game: 5, override: 9 });

    // "Your system" is filled in, not bound: an edit stays the calculator's.
    await blurFill(page, '#own-system', '200');
    await expect(page.locator('#own-system')).not.toHaveClass(/pf-differs/);
    await expect(page.locator('#pf-overrides')).toHaveText('3');

    await page.locator('#phalanx-lvl + .pf-reset').click();
    await expect(page.locator('#phalanx-lvl')).toHaveValue('5');
    await page.locator('#supra-refractor + .pf-reset').click();
    await expect(page.locator('#supra-refractor')).toHaveValue('30');
    profile = await activeProfile(page);
    expect(profile.moons[0].values['building.42']).toEqual({ game: 5 });
    expect(profile.planets[0].values['lf.building.14112']).toEqual({ game: 30 });
    expect(profile.account.values['research.114']).toEqual({ game: 8, override: 9 });
});

test('the reset dialog names the moon\'s phalanx in the page\'s words', async ({ page }) => {
    await openMoonWithProfile(page);
    await page.locator('#param-lifeforms-tab').click();
    await blurFill(page, '#phalanx-lvl', '9');

    await page.locator('#pf-overrides').click();
    const label = page.locator('#pf-reset-rows tr').nth(0).locator('td').nth(2);
    await expect(label).not.toHaveText('building.42');
    await expect(label).not.toHaveText('');
});

test('the class checkboxes of moon write the class, and a collector is no override', async ({ page }) => {
    await mockMoonUniverse(page);
    await openWithProfile(page, '/moon');

    // The export's collector shows as neither box, and is not an edit.
    await expect(page.locator('#general-class')).not.toBeChecked();
    await expect(page.locator('#discoverer-class')).not.toBeChecked();
    await expect(page.locator('#general-class')).toHaveClass(/pf-bound/);
    await blurFill(page, '#hypertech-lvl', '9');
    await expect(page.locator('#pf-overrides')).toHaveText('1');
    let profile = await activeProfile(page);
    expect(profile.account.values.class).toEqual({ game: 1 });

    await page.locator('#general-class').check();
    await expect(page.locator('#general-class')).toHaveClass(/pf-differs/);
    // The discoverer box is unticked, as in the game: bound, but not marked as differing.
    await expect(page.locator('#discoverer-class')).toHaveClass(/pf-bound/);
    await expect(page.locator('#discoverer-class')).not.toHaveClass(/pf-differs/);
    await expect(page.locator('#discoverer-class + .pf-reset')).toHaveCount(0);
    profile = await activeProfile(page);
    expect(profile.account.values.class).toEqual({ game: 1, override: 2 });

    // A character has one class: the other box is cleared.
    await page.locator('#discoverer-class').check();
    await expect(page.locator('#general-class')).not.toBeChecked();
    await expect(page.locator('#discoverer-class')).toBeChecked();
    profile = await activeProfile(page);
    expect(profile.account.values.class).toEqual({ game: 1, override: 3 });

    await page.locator('#discoverer-class + .pf-reset').click();
    await expect(page.locator('#discoverer-class')).not.toBeChecked();
    await expect(page.locator('#general-class')).not.toBeChecked();
    profile = await activeProfile(page);
    expect(profile.account.values.class).toEqual({ game: 1 });
    await expect(page.locator('#pf-overrides')).toHaveText('1');
});

test('unticking the class of a general in moon writes no class', async ({ page }) => {
    await openMoonWithProfile(page, "profile.account.values['class'] = { game: 2 };");
    await page.locator('#general-class').uncheck();
    await expect(page.locator('#general-class')).toHaveClass(/pf-differs/);
    const profile = await activeProfile(page);
    expect(profile.account.values.class).toEqual({ game: 2, override: 0 });

    await page.locator('#general-class + .pf-reset').click();
    await expect(page.locator('#general-class')).toBeChecked();
    await expect(page.locator('#pf-overrides')).toBeHidden();
});

test('unticking the class of a discoverer in moon marks the discoverer box alone', async ({ page }) => {
    await openMoonWithProfile(page, "profile.account.values['class'] = { game: 3 };");
    await page.locator('#discoverer-class').uncheck();
    await expect(page.locator('#discoverer-class')).toHaveClass(/pf-differs/);
    await expect(page.locator('#discoverer-class + .pf-reset')).toHaveAttribute('aria-label', /✓/);
    await expect(page.locator('#general-class')).toHaveClass(/pf-bound/);
    await expect(page.locator('#general-class')).not.toHaveClass(/pf-differs/);
    await expect(page.locator('#general-class + .pf-reset')).toHaveCount(0);
});

test('moon takes the debris and galaxy settings from the universe, and keeps a changed one', async ({ page }) => {
    await mockMoonUniverse(page, {
        speed: '1', debrisFactor: '0.6', deuteriumInDebris: '1', debrisFactorDef: '0.35', systems: '300', donutSystem: '0',
    });
    await openWithProfile(page, '/moon');

    await expect(page.locator('#debris-percent')).toHaveValue('60');
    await expect(page.locator('#deut-to-debris')).toBeChecked();
    // A share no preset offers is added to the select.
    await expect(page.locator('#defense-debris-percent')).toHaveValue('35');
    await expect(page.locator('#systems-num')).toHaveValue('300');
    // The calculator starts on a circular galaxy; this universe is not.
    await expect(page.locator('#circular-systems')).not.toBeChecked();
    for (const bound of ['#debris-percent', '#deut-to-debris', '#defense-debris-percent', '#systems-num', '#circular-systems']) {
        await expect(page.locator(bound)).toHaveClass(/pf-bound/);
    }
    // The coordinate fields follow the galaxy's size.
    expect(await page.evaluate(() => document.getElementById('own-system')._constrains.max)).toBe(300);

    await blurFill(page, '#systems-num', '350');
    await page.locator('#defense-debris-percent').selectOption('10');
    await expect(page.locator('#systems-num')).toHaveClass(/pf-differs/);
    await expect(page.locator('#defense-debris-percent')).toHaveClass(/pf-differs/);
    await page.reload();
    await expect(page.locator('#systems-num')).toHaveValue('350');
    await expect(page.locator('#defense-debris-percent')).toHaveValue('10');
    await expect(page.locator('#systems-num')).toHaveClass(/pf-differs/);
    expect(await page.evaluate(() => document.getElementById('own-system')._constrains.max)).toBe(350);
    // The choices are the universe's, not the profile's, but they still differ from the game.
    await expect(page.locator('#pf-overrides')).toHaveText('2');

    await page.locator('#systems-num + .pf-reset').click();
    await expect(page.locator('#systems-num')).toHaveValue('300');
    await page.locator('#defense-debris-percent + .pf-reset').click();
    await expect(page.locator('#defense-debris-percent')).toHaveValue('35');
    await expect(page.locator('#systems-num')).not.toHaveClass(/pf-differs/);
    await expect(page.locator('#pf-overrides')).toBeHidden();
});

test('"no profile" gives moon its own values back', async ({ page }) => {
    await mockMoonUniverse(page, { speed: '1', debrisFactor: '0.6', systems: '300', donutSystem: '0' });
    await page.goto('/moon');
    await blurFill(page, '#moon-size', '2500');
    await blurFill(page, '#hypertech-lvl', '2');
    await page.locator('#debris-percent').selectOption('40');
    await page.locator('#defense-debris-percent').selectOption('20');
    await page.locator('#param-lifeforms-tab').click();
    await blurFill(page, '#supra-refractor', '7');
    await blurFill(page, '#phalanx-lvl', '3');
    await blurFill(page, '#own-system', '20');
    await blurFill(page, '#systems-num', '400');
    await page.locator('#discoverer-class').check();

    await importExport(page);
    await expect(page.locator('#hypertech-lvl')).toHaveValue('8');
    await expect(page.locator('#supra-refractor')).toHaveValue('0');
    await expect(page.locator('#phalanx-lvl')).toHaveValue('5');
    await expect(page.locator('#own-system')).toHaveValue('148');
    await expect(page.locator('#discoverer-class')).not.toBeChecked();
    await expect(page.locator('#systems-num')).toHaveValue('300');
    await expect(page.locator('#debris-percent')).toHaveValue('60');
    // The destruction block is the calculator's, whoever is active.
    await expect(page.locator('#moon-size')).toHaveValue('2500');

    // The calculator's own settings keep the values from before the profile.
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('options_moon') || '{}'));
    expect(stored.hyperTechLevel).toBe(2);
    expect(stored.supraRefractorLevel).toBe(7);
    expect(stored.phalanxLevel).toBe(3);
    expect(stored.ownSystem).toBe(20);
    expect(stored.isDiscoverer).toBe(true);
    expect(stored.isGeneral).toBe(false);
    expect(stored.numberOfSystems).toBe(400);
    expect(stored.circularSystems).toBe(true);
    expect(stored.debrisPercent).toBe(40);
    expect(stored.defenseDebrisPercent).toBe(20);
    expect(stored.moonSize).toBe(2500);

    await page.locator('#pf-select').selectOption('');
    await expect(page.locator('#hypertech-lvl')).toHaveValue('2');
    await expect(page.locator('#supra-refractor')).toHaveValue('7');
    await expect(page.locator('#phalanx-lvl')).toHaveValue('3');
    await expect(page.locator('#own-system')).toHaveValue('20');
    await expect(page.locator('#discoverer-class')).toBeChecked();
    await expect(page.locator('#general-class')).not.toBeChecked();
    await expect(page.locator('#systems-num')).toHaveValue('400');
    await expect(page.locator('#circular-systems')).toBeChecked();
    await expect(page.locator('#debris-percent')).toHaveValue('40');
    await expect(page.locator('#defense-debris-percent')).toHaveValue('20');
    await expect(page.locator('#moon-size')).toHaveValue('2500');
    await expect(page.locator('#pf-planet-box')).toBeHidden();
    await expect(page.locator('#pf-moon-box')).toBeHidden();
    await expect(page.locator('.pf-bound')).toHaveCount(0);
    await expect(page.locator('#reset-cr')).toBeVisible();
    await expect(page.locator('#reset-ph')).toBeVisible();
    await expect(page.locator('#reset-ds')).toBeVisible();
});

/** What the moon page keeps in options_moon. */
function storedMoon(page) {
    return page.evaluate(() => JSON.parse(localStorage.getItem('options_moon') || '{}'));
}

test('a moon profile with no moon leaves the phalanx and "your system" to the calculator', async ({ page }) => {
    await openMoonWithProfile(page, 'profile.moons = [];');
    await expect(page.locator('#pf-moon-box')).toBeHidden();

    await blurFill(page, '#phalanx-lvl', '4');
    await blurFill(page, '#own-system', '77');
    await expect.poll(async () => (await storedMoon(page)).ownSystem).toBe(77);
    expect((await storedMoon(page)).phalanxLevel).toBe(4);
    await expect(page.locator('#pf-overrides')).toBeHidden();

    await page.locator('#pf-select').selectOption('');
    await expect(page.locator('#phalanx-lvl')).toHaveValue('4');
    await expect(page.locator('#own-system')).toHaveValue('77');
});

test('a moon with no known system leaves "your system" to the calculator, the phalanx not', async ({ page }) => {
    await fillOwnMoonValues(page);
    await openMoonWithProfile(page, 'profile.moons.forEach((m) => { m.coords = null; });');
    await expect(page.locator('#phalanx-lvl')).toHaveValue('5');
    await expect(page.locator('#own-system')).toHaveValue('30');

    await blurFill(page, '#own-system', '77');
    await blurFill(page, '#phalanx-lvl', '6');
    await expect.poll(async () => (await storedMoon(page)).ownSystem).toBe(77);
    // The phalanx is the moon's: options_moon keeps the level from before the profile.
    expect((await storedMoon(page)).phalanxLevel).toBe(2);
    const profile = await activeProfile(page);
    expect(profile.moons[0].values['building.42']).toEqual({ game: 5, override: 6 });

    await page.locator('#pf-select').selectOption('');
    await expect(page.locator('#own-system')).toHaveValue('77');
    await expect(page.locator('#phalanx-lvl')).toHaveValue('2');
});

/** Give the moon page its own phalanx (2) and "your system" (30) before any profile. */
async function fillOwnMoonValues(page) {
    await mockMoonUniverse(page);
    await page.goto('/moon');
    await blurFill(page, '#phalanx-lvl', '2');
    await blurFill(page, '#own-system', '30');
}

test('the size of the moon changed with a profile active is kept with "no profile"', async ({ page }) => {
    await openMoonWithProfile(page);
    await blurFill(page, '#moon-size', '3000');
    await expect.poll(async () => (await storedMoon(page)).moonSize).toBe(3000);

    await page.locator('#pf-select').selectOption('');
    await expect(page.locator('#moon-size')).toHaveValue('3000');
});

// ---------------------------------------------------------------------------
// Share link: one profile carried to another device in the URL fragment
// ---------------------------------------------------------------------------

/**
 * A second browser - another device: its own storage, nothing imported.
 * @param {import('@playwright/test').Browser} browser
 */
async function otherDevice(browser) {
    const context = await browser.newContext({ baseURL: test.info().project.use.baseURL, reducedMotion: 'reduce' });
    await context.addInitScript(() => localStorage.setItem('lastChange', 'key-value;true,value;99999'));
    return context;
}

/** Open the share dialog of the active profile from the select and read its link. */
async function shareLink(page) {
    await chooseAction(page, '__share');
    await expect(page.locator('#pf-share-modal')).toBeVisible();
    const link = await page.locator('#pf-share-link').inputValue();
    expect(link).toMatch(/#pfp=d2\.[\w-]+$/);
    return link;
}

/** The ids of the stored profiles. */
async function storedIds(page) {
    return page.evaluate(() => JSON.parse(localStorage.getItem('pfg_profiles') || '[]').map((e) => e.id));
}

test('the share dialog shows the link and its QR code, and goes back to the manager', async ({ page }) => {
    await openWithProfile(page, '/production');
    await chooseAction(page, '__manage');
    await page.locator('#pf-manage-rows tr').first().locator('.pf-share').click();

    const modal = page.locator('#pf-share-modal');
    await expect(modal).toBeVisible();
    await expect(dialogHeader(modal)).toContainText('Tester');
    const link = await page.locator('#pf-share-link').inputValue();
    // Not a public host: the link stays on this origin.
    expect(link.startsWith(new URL(page.url()).origin + '/')).toBe(true);
    expect(link).toMatch(/#pfp=d2\.[\w-]+$/);
    // In the compact form the fixture profile fits one code, no larger than
    // version 25 (117 modules), drawn at 4px a module or more.
    const qr = page.locator('#pf-share-qr');
    await expect(qr).toBeVisible();
    await expect(page.locator('#pf-share-qr-too-big')).toBeHidden();
    await expect(page.locator('#pf-share-qr-nav')).toBeHidden();
    expect(await qr.evaluate((c) => c.dataset.url)).toBe(link);
    const { width, modules } = await qr.evaluate((c) => ({ width: c.width, modules: Number(c.dataset.modules) }));
    expect(modules).toBeGreaterThan(20);
    expect(modules).toBeLessThanOrEqual(117);
    expect(width).toBeGreaterThanOrEqual((modules + 8) * 4);

    await dialogFooter(modal).locator('.btn-primary').click();
    await expect(page.locator('#pf-manage-modal')).toBeVisible();
});

test('a small profile is shared by one QR code, the whole link', async ({ page }) => {
    await page.goto('/production');
    await chooseAction(page, '__create');
    await page.locator('#pf-props-name').fill('Small');
    await page.locator('#pf-props-go').click();
    await expect(page.locator('#pf-props-modal')).toBeHidden();

    const link = await shareLink(page);
    const qr = page.locator('#pf-share-qr');
    await expect(qr).toBeVisible();
    await expect(page.locator('#pf-share-qr-nav')).toBeHidden();
    await expect(page.locator('#pf-share-qr-hint')).toHaveText('Or point the camera of the other device at this code.');
    expect(await qr.evaluate((c) => c.dataset.url)).toBe(link);
});

/**
 * Grow the stored profile to 12 planets and 3 moons, half of every body's
 * values overridden - a profile whose link takes a series of QR codes.
 */
async function makeHeavy(page) {
    const heavy = await page.evaluate(() => {
        const id = JSON.parse(localStorage.getItem('pfg_profiles') || '[]')[0].id;
        const profile = JSON.parse(localStorage.getItem('pfg_profile_' + id) || 'null');
        while (profile.planets.length < 12) {
            const n = profile.planets.length + 1;
            profile.planets.push({ ...structuredClone(profile.planets[0]), id: 'p' + n, name: 'Colony ' + n, coords: { galaxy: 1, system: 100 + n, position: 8 } });
        }
        while (profile.moons.length < 3) {
            const n = profile.moons.length + 1;
            profile.moons.push({ ...structuredClone(profile.moons[0]), id: 'm' + n, name: 'Moon ' + n, coords: { galaxy: 1, system: 200 + n, position: 8 } });
        }
        for (const body of [...profile.planets, ...profile.moons]) {
            Object.keys(body.values).forEach((key, i) => {
                const game = body.values[key].game;
                if (i % 2 === 0 && typeof game === 'number') setProfileValue(body, key, game + 1 + (i % 7));
            });
        }
        return { key: 'pfg_profile_' + id, json: JSON.stringify(profile) };
    });
    // Written from a page with no calculator on it: a save production still
    // has pending would write its three planets back over the twelve.
    const calculator = page.url();
    await page.goto('/robots.txt');
    await page.evaluate(({ key, json }) => localStorage.setItem(key, json), heavy);
    await page.goto(calculator);
}

test('a heavy profile goes as a series of QR codes, taken on the last one in any order', async ({ page, browser }) => {
    await openWithProfile(page, '/production');
    await makeHeavy(page);
    expect((await activeProfile(page)).planets).toHaveLength(12);
    const [id] = await storedIds(page);
    await shareLink(page);

    // The series: one code at a time, paged with the arrows.
    const label = page.locator('#pf-share-qr-part');
    await expect(page.locator('#pf-share-qr-nav')).toBeVisible();
    await expect(label).toHaveText(/^Code 1 of \d+$/);
    const count = Number((await label.textContent()).match(/of (\d+)/)[1]);
    expect(count).toBeGreaterThan(1);
    // The hint names the count, so one code is not taken for the whole profile.
    await expect(page.locator('#pf-share-qr-hint')).toContainText(`scan all ${count} codes`);
    await expect(page.locator('#pf-share-qr-hint')).toContainText('One code is not enough');
    await expect(page.locator('#pf-share-qr-prev')).toBeDisabled();
    const qr = page.locator('#pf-share-qr');
    const urls = [];
    for (let i = 1; i <= count; i++) {
        await expect(label).toHaveText(`Code ${i} of ${count}`);
        await expect(qr).toHaveAttribute('data-url', /#pfp=p1\./);
        const url = await qr.getAttribute('data-url');
        expect(urls).not.toContain(url);
        urls.push(url);
        if (i < count) await page.locator('#pf-share-qr-next').click();
    }
    await expect(page.locator('#pf-share-qr-next')).toBeDisabled();
    await page.locator('#pf-share-qr-prev').click();
    await expect(label).toHaveText(`Code ${count - 1} of ${count}`);

    // Each scan opens a page of its own; the order does not matter.
    const device = await otherDevice(browser);
    const order = [...urls.slice(1).reverse(), urls[0]];
    for (const [i, url] of order.entries()) {
        const scan = await device.newPage();
        await scan.goto(url);
        expect(scan.url()).not.toContain('#');
        if (i < order.length - 1) {
            await expect(toasts(scan, '.text-bg-info')).toContainText(`Received ${i + 1} of ${count} QR codes`);
            await expect(scan.locator('#pf-select')).toHaveValue('');
            expect(await storedIds(scan)).toEqual([]);
        } else {
            await expect(scan.locator('#pf-select')).toHaveValue(id);
            await expect(toasts(scan, '.text-bg-success')).toContainText('Tester');
            const profile = await activeProfile(scan);
            expect(profile.planets).toHaveLength(12);
            expect(profile.moons).toHaveLength(3);
            // The series is gone once complete.
            expect(await scan.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('pfg-share-parts:')))).toEqual([]);
        }
    }

    // A code scanned again afterwards starts nothing but a new count.
    const again = await device.newPage();
    await again.goto(urls[0]);
    await expect(toasts(again, '.text-bg-info')).toContainText(`Received 1 of ${count}`);
    await expect(again.locator('.modal.show')).toHaveCount(0);
    expect(await storedIds(again)).toEqual([id]);
    await device.close();
});

test('"share" is offered in the select only while a profile is active', async ({ page }) => {
    await openWithProfile(page, '/production');
    await expect(page.locator('#pf-select option[value="__share"]')).toHaveCount(1);
    await page.locator('#pf-select').selectOption('');
    await expect(page.locator('#pf-select option[value="__share"]')).toHaveCount(0);
});

test('a share link carries the profile to another device and makes it active', async ({ page, browser }) => {
    await openWithProfile(page, '/production');
    const [id] = await storedIds(page);
    const link = await shareLink(page);

    const device = await otherDevice(browser);
    const other = await device.newPage();
    await other.goto(link);
    await expect(other.locator('#pf-select')).toHaveValue(id);
    await expect(toasts(other, '.text-bg-success')).toContainText('Tester');
    await expect(other.locator('#energy-tech-level')).toHaveValue('14');
    // The link leaves the address bar at once.
    expect(other.url()).not.toContain('#');
    const profile = await activeProfile(other);
    expect(profile.id).toBe(id);
    expect('resources' in profile).toBe(false);

    // A reload asks nothing and changes nothing.
    await other.reload();
    await expect(other.locator('#pf-select')).toHaveValue(id);
    await expect(other.locator('.modal.show')).toHaveCount(0);
    expect(await storedIds(other)).toEqual([id]);
    await device.close();
});

test('a share link of a profile already here asks to replace or skip it', async ({ page }) => {
    await openWithProfile(page, '/production');
    const link = await shareLink(page);
    const rename = (label) => page.evaluate((to) => {
        const id = JSON.parse(localStorage.getItem('pfg_profiles') || '[]')[0].id;
        const profile = JSON.parse(localStorage.getItem('pfg_profile_' + id) || 'null');
        profile.label = to;
        localStorage.setItem('pfg_profile_' + id, JSON.stringify(profile));
        localStorage.setItem('pfg_profiles', JSON.stringify([{ ...JSON.parse(localStorage.getItem('pfg_profiles'))[0], label: to }]));
    }, label);

    // The dialog opens while the page is still loading; Bootstrap ignores a
    // hide() that comes during the show transition, so a click that early can
    // leave it open - press again until it closes.
    const answer = async (button) => {
        const dialog = openNonProfileDialog(page);
        await expect(async () => {
            await dialog.locator(button).click({ timeout: 1000 });
            await expect(dialog).toHaveCount(0, { timeout: 1000 });
        }).toPass();
    };

    // Skip: the profile here stays as it is.
    await rename('Kept here');
    await page.goto('about:blank');
    await page.goto(link);
    // Named as the link names it, as the backup file does.
    await expect(openNonProfileDialog(page)).toContainText('Profile “Tester” already exists');
    await answer('.btn-secondary');
    await expect.poll(async () => (await activeProfile(page)).label).toBe('Kept here');

    // Replace: the link's profile takes its place.
    await page.goto('about:blank');
    await page.goto(link);
    await answer('.btn-primary');
    await expect.poll(async () => (await activeProfile(page)).label).toBe('Tester');
    expect(await storedIds(page)).toHaveLength(1);
});

test('a share link pasted into a tab already on the page is taken without a reload', async ({ page, browser }) => {
    await openWithProfile(page, '/production');
    const link = await shareLink(page);

    const device = await otherDevice(browser);
    const other = await device.newPage();
    await other.goto('/production');
    await expect(other.locator('#pf-select')).toHaveValue('');
    await other.evaluate((hash) => { location.hash = hash; }, new URL(link).hash);
    await expect(other.locator('#pf-select')).not.toHaveValue('');
    await expect(other.locator('#energy-tech-level')).toHaveValue('14');
    expect(other.url()).not.toContain('#');
    await device.close();
});

test('a share link opened on trade keeps the saved deal direction', async ({ page, browser }) => {
    await openWithProfile(page, '/production');
    const link = new URL(await shareLink(page));

    const device = await otherDevice(browser);
    const other = await device.newPage();
    await other.goto('/trade');
    await other.locator('#res-src-2').click();
    await other.locator('#dir-1').check();
    await expect.poll(() => other.evaluate(() => JSON.parse(localStorage.getItem('options_trade') ?? '{}').direction)).toBe(1);

    link.pathname = new URL(other.url()).pathname;
    await other.goto('about:blank');
    await other.goto(link.href);
    await expect(other.locator('#pf-select')).not.toHaveValue('');
    await expect(other.locator('#dir-1')).toBeChecked();
    await device.close();
});

test('an uncompressed share link is taken too', async ({ page, browser }) => {
    await openWithProfile(page, '/production');
    const [id] = await storedIds(page);
    const plainLink = await page.evaluate((profileId) => {
        const profile = JSON.parse(localStorage.getItem('pfg_profile_' + profileId) || 'null');
        const payload = 'r2.' + pfB64UrlEncode(new TextEncoder().encode(serializeProfileShare(profile, [])));
        return location.origin + location.pathname + '#' + buildShareFragment(payload);
    }, id);

    const device = await otherDevice(browser);
    const other = await device.newPage();
    await other.goto(plainLink);
    await expect(other.locator('#pf-select')).toHaveValue(id);
    await device.close();
});

test('a broken share link says so once, and leaves the address bar', async ({ page }) => {
    await page.goto('/production#pfp=d1.AbC-');
    const dialog = openNonProfileDialog(page);
    await expect(dialog).toContainText('cannot be read');
    expect(page.url()).not.toContain('#');
    await dialog.locator('.btn-primary').click();
    await page.reload();
    await expect(page.locator('.modal.show')).toHaveCount(0);
    expect(await storedIds(page)).toEqual([]);
});
