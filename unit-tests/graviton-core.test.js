'use strict';

// Pure computation tests for the graviton calculator, moved out of the Playwright
// suite: GravitonCalculator touches no DOM, so exercising it through a browser only
// bought a page load per assertion. The test bodies are unchanged from
// playwright-tests/tests/graviton.spec.js — only the plumbing above them differs.

const { describe, it } = require('node:test');
const { load } = require('./load');
const { expect } = require('./expect');

// utils.js first: graviton-core calls dropFraction() from it.
const { GravitonCalculator } = load(
    ['js/utils.js', 'ogame/calc/js/ogame-production.js', 'ogame/calc/js/ogame-cargo.js', 'ogame/calc/js/graviton-core.js'],
    ['GravitonCalculator'],
);

const BASE_PRM = {
    shipyardLevel: 1,
    nanitesFactoryLevel: 0,
    universeSpeed: 1,
    energyTechLevel: 0,
    hyperTechLevel: 0,
    maxPlanetTemp: 0,
    energyBonus: 0,
    solarPlantLevel: 0,
    solarPlantPercent: 100,
    fusionPlantLevel: 0,
    fusionPlantPercent: 100,
    solarSatellitesCount: 0,
    solarSatellitesPercent: 100,
    debrisPercent: 30,
    playerClass: 0,
    isTrader: false,
    energyBoost: 0,
    disChLevel: 0,
    gravitonLevel: 1,
    totalLFEnrgBonus: 0,
    collectorClassBonus: 0,
    scCapacityIncrease: 0,
    lcCapacityIncrease: 0,
    rcCapacityIncrease: 0,
    crysAvailable: 0,
    deutAvailable: 0,
    deutInDebris: false,
};

function compute(overrides = {}) {
    return new GravitonCalculator().compute({ ...BASE_PRM, ...overrides });
}

describe('Graviton Calculator - Core computation', () => {
    it('solar plant energy follows the OGame formula', () => {
        // floor(0.01 * 100 * floor(20 * 10 * 1.1^10)) = floor(20*10*2.59374...) = 518
        const r = compute({ solarPlantLevel: 10 });
        expect(r.solarPlantEnergy).toBe(518);
    });

    it('fusion plant energy grows with energy technology', () => {
        const plain = compute({ fusionPlantLevel: 10, energyTechLevel: 0 });
        const teched = compute({ fusionPlantLevel: 10, energyTechLevel: 12 });
        expect(teched.fusionPlantEnergy).toBeGreaterThan(plain.fusionPlantEnergy);
    });

    it('solar satellites depend on planet temperature', () => {
        // baseEnergyPerSat = 0.01*100*floor((maxTemp+140)/6); 100 sats
        const cold = compute({ solarSatellitesCount: 100, maxPlanetTemp: 0 });
        const hot = compute({ solarSatellitesCount: 100, maxPlanetTemp: 60 });
        expect(cold.solarSatsEnergy).toBe(100 * Math.floor((0 + 140) / 6));   // 100 * 23
        expect(hot.solarSatsEnergy).toBe(100 * Math.floor((60 + 140) / 6));   // 100 * 33
    });

    it('graviton level 1 requires 300k energy', () => {
        const r = compute({ gravitonLevel: 1 });
        expect(r.energyRequirement).toBe(300000);
    });

    it('each graviton level triples the requirement', () => {
        const l1 = compute({ gravitonLevel: 1 });
        const l2 = compute({ gravitonLevel: 2 });
        const l3 = compute({ gravitonLevel: 3 });
        expect(l2.energyRequirement).toBe(l1.energyRequirement * 3);
        expect(l3.energyRequirement).toBe(l1.energyRequirement * 9);
    });

    it('graviton level 0 requires no energy', () => {
        const r = compute({ gravitonLevel: 0 });
        expect(r.energyRequirement).toBe(0);
        expect(r.neededSats).toBe(0);
    });

    it('satellites cover the requirement shortfall', () => {
        // No plants, so all 300k must come from satellites.
        // energyPerSat = baseEnergyPerSat = 0.01*100*floor(140/6) = 23
        const r = compute({ gravitonLevel: 1 });
        expect(r.feasible).toBe(true);
        expect(r.energyPerSat).toBe(23);
        expect(r.neededSats).toBe(Math.ceil(300000 / 23));
        expect(r.crysNeeded).toBe(r.neededSats * 2000);
        expect(r.deutNeeded).toBe(r.neededSats * 500);
    });

    it('a strong solar plant lowers the satellites needed', () => {
        const weak = compute({ gravitonLevel: 1, solarPlantLevel: 0 });
        const strong = compute({ gravitonLevel: 1, solarPlantLevel: 30 });
        expect(strong.neededSats).toBeLessThan(weak.neededSats);
    });

    it('zero per-satellite yield is flagged as infeasible', () => {
        // 0% satellite output leaves energyPerSat at 0 -> the shortfall can
        // never be covered, so the result is flagged infeasible.
        const r = compute({ gravitonLevel: 1, solarSatellitesPercent: 0 });
        expect(r.feasible).toBe(false);
        expect(r.neededSats).toBe(Infinity);
    });

    it('an astronomical requirement is infeasible, not a hang', () => {
        // Issue #95, same as in the terraformer core: 3^39 growth at level 40
        // asks for ~1.2e24 energy, a satellite count far past 2^53.
        const r = compute({ gravitonLevel: 40 });
        expect(r.feasible).toBe(false);
        expect(r.neededSats).toBe(Infinity);
        expect(r.crysNeeded).toBe(0);
    });

    it('build time scales down with universe speed', () => {
        const x1 = compute({ gravitonLevel: 1, universeSpeed: 1 });
        const x5 = compute({ gravitonLevel: 1, universeSpeed: 5 });
        expect(x5.secsTotal).toBeLessThan(x1.secsTotal);
    });

    it('collector class adds a 10% energy bonus', () => {
        const base = compute({ solarPlantLevel: 20 });
        const collector = compute({ solarPlantLevel: 20, playerClass: 1 });
        expect(collector.classEnergyBonus).toBe(Math.floor(0.1 * base.solarPlantEnergy));
        expect(collector.availableEnergy).toBeGreaterThan(base.availableEnergy);
    });

    it('only the collector class boosts energy', () => {
        // The General (2) grants no energy bonus — only cargo perks.
        const general = compute({ solarPlantLevel: 20, playerClass: 2 });
        expect(general.classEnergyBonus).toBe(0);
    });

    it('the Collector Enhancement raises the collector energy bonus', () => {
        // +10% raised by half is +15% of the base, floored as the game shows it:
        // floor(0.15 * 518) = 77, where the old rounding said 78.
        const r = compute({ solarPlantLevel: 10, playerClass: 1, collectorClassBonus: 50 });
        expect(r.classEnergyBonus).toBe(Math.floor(0.15 * r.solarPlantEnergy));
        expect(r.classEnergyBonus).toBe(77);
        expect(r.classEnergyBonus).toBeGreaterThan(compute({ solarPlantLevel: 10, playerClass: 1 }).classEnergyBonus);
        // ...and every new satellite carries the raised share too.
        expect(compute({ playerClass: 1, collectorClassBonus: 50 }).energyPerSat).toBeCloseTo(23 * 1.15);
    });

    it('the Collector Enhancement counts for nothing under another class', () => {
        for (const playerClass of [0, 2]) {
            expect(compute({ solarPlantLevel: 10, playerClass, collectorClassBonus: 50 }))
                .toEqual(compute({ solarPlantLevel: 10, playerClass }));
        }
    });

    it('a new satellite carries the disruption chamber share on a cold planet', () => {
        // 3 energy per satellite at -120; 30 chamber levels add 45% of it, which
        // used to be rounded down to nothing on its own
        const r = compute({ maxPlanetTemp: -120, disChLevel: 30, gravitonLevel: 1 });
        expect(r.energyPerSat).toBeCloseTo(3 * 1.45);
        expect(r.neededSats).toBe(Math.ceil(300000 / (3 * 1.45)));
    });
});

// ---------------------------------------------------------------------------
// Gap cases from the seeded probe (docs/plans/planet-energy-rounding.md §5):
// the old round-each-bonus model declared these requirements met on a planet
// the game read 1-2 energy short. Under the floored model the search returns
// exactly one satellite more, and the totals below are the game's own.
// ---------------------------------------------------------------------------

describe('Graviton Calculator - game-faithful rounding closes the gap (#87)', () => {
    /**
     * @param {Object} p Full calculator parameters of the probe case
     * @param {number} required The energy requirement
     * @param {number} neededSats The fixed model's answer
     * @param {number} totalAtReached Planet energy after building them all
     * @param {number} totalOneSatShort One satellite less — the game falls short
     */
    function expectGapClosed(p, required, neededSats, totalAtReached, totalOneSatShort) {
        const r = compute(p);
        expect(r.energyRequirement).toBe(required);
        expect(r.neededSats).toBe(neededSats);
        const built = compute({ ...p, solarSatellitesCount: p.solarSatellitesCount + neededSats });
        expect(built.availableEnergy).toBe(totalAtReached);
        const short = compute({ ...p, solarSatellitesCount: p.solarSatellitesCount + neededSats - 1 });
        expect(short.availableEnergy).toBe(totalOneSatShort);
        expect(short.availableEnergy).toBeLessThan(required);
    }

    it('probe case 0: Collector, booster 3, two energy short of 300k', () => {
        expectGapClosed({
            shipyardLevel: 59, nanitesFactoryLevel: 51, universeSpeed: 3, energyTechLevel: 16,
            hyperTechLevel: 0, maxPlanetTemp: 93, energyBonus: 0, solarPlantLevel: 8,
            solarPlantPercent: 80, fusionPlantLevel: 26, fusionPlantPercent: 50,
            solarSatellitesCount: 277, solarSatellitesPercent: 50, debrisPercent: 30,
            playerClass: 1, isTrader: false, energyBoost: 3, disChLevel: 28, gravitonLevel: 1,
            totalLFEnrgBonus: 53, collectorClassBonus: 19, scCapacityIncrease: 0,
            lcCapacityIncrease: 0, rcCapacityIncrease: 0, crysAvailable: 0, deutAvailable: 0,
            deutInDebris: false,
        }, 300000, 3459, 300043, 299998);
    });

    it('probe case 1: full crew and Trader, one energy short of 300k', () => {
        expectGapClosed({
            shipyardLevel: 111, nanitesFactoryLevel: 34, universeSpeed: 4, energyTechLevel: 12,
            hyperTechLevel: 14, maxPlanetTemp: 48, energyBonus: 2, solarPlantLevel: 1,
            solarPlantPercent: 90, fusionPlantLevel: 22, fusionPlantPercent: 80,
            solarSatellitesCount: 1022, solarSatellitesPercent: 100, debrisPercent: 30,
            playerClass: 2, isTrader: true, energyBoost: 1, disChLevel: 19, gravitonLevel: 1,
            totalLFEnrgBonus: 77, collectorClassBonus: 64, scCapacityIncrease: 0,
            lcCapacityIncrease: 0, rcCapacityIncrease: 0, crysAvailable: 0, deutAvailable: 0,
            deutInDebris: false,
        }, 300000, 2602, 300071, 299999);
    });

    it('probe case 2: engineer and Collector, one energy short of 900k', () => {
        expectGapClosed({
            shipyardLevel: 238, nanitesFactoryLevel: 194, universeSpeed: 3, energyTechLevel: 2,
            hyperTechLevel: 7, maxPlanetTemp: 54, energyBonus: 1, solarPlantLevel: 57,
            solarPlantPercent: 80, fusionPlantLevel: 5, fusionPlantPercent: 50,
            solarSatellitesCount: 215, solarSatellitesPercent: 80, debrisPercent: 30,
            playerClass: 1, isTrader: false, energyBoost: 0, disChLevel: 23, gravitonLevel: 2,
            totalLFEnrgBonus: 50, collectorClassBonus: 38, scCapacityIncrease: 0,
            lcCapacityIncrease: 0, rcCapacityIncrease: 0, crysAvailable: 0, deutAvailable: 0,
            deutInDebris: false,
        }, 900000, 8510, 900053, 899999);
    });
});

// ---------------------------------------------------------------------------
// Cargo capacity. The hold formula itself is pinned in ogame-cargo.test.js;
// these check that the graviton hands it the right bonuses.
// ---------------------------------------------------------------------------

describe('Graviton Calculator - Cargo capacity', () => {
    it('transports use the capacity-adjusted cargo holds', () => {
        const plain = compute({ gravitonLevel: 1 });
        const sum = plain.crysNeeded + plain.deutNeeded;
        expect(plain.scNeeded).toBe(Math.ceil(sum / 5000));
        expect(plain.lcNeeded).toBe(Math.ceil(sum / 25000));
    });

    it('cargo capacity increase lowers the transports needed', () => {
        const plain = compute({ gravitonLevel: 1 });
        const boosted = compute({
            gravitonLevel: 1, scCapacityIncrease: 100, lcCapacityIncrease: 100,
        });
        expect(boosted.scNeeded).toBeLessThan(plain.scNeeded);
        expect(boosted.lcNeeded).toBeLessThan(plain.lcNeeded);
        // +100% SC capacity doubles the hold (5000 -> 10000), halving the count.
        const sum = boosted.crysNeeded + boosted.deutNeeded;
        expect(boosted.scNeeded).toBe(Math.ceil(sum / 10000));
    });

    it('recycler capacity increase lowers the recyclers needed', () => {
        const plain = compute({ gravitonLevel: 1 });
        const boosted = compute({ gravitonLevel: 1, rcCapacityIncrease: 100 });
        // The debris field is unchanged; only the recycler hold grows.
        expect(boosted.dfAmount).toBe(plain.dfAmount);
        expect(boosted.rcNeeded).toBeLessThan(plain.rcNeeded);
        // +100% doubles the recycler hold (20000 -> 40000).
        expect(boosted.rcNeeded).toBe(Math.ceil(boosted.dfAmount / 40000));
    });

    it('the collector bonus does not apply to the recycler hold', () => {
        // The Collector raises the per-satellite energy (fewer sats -> smaller
        // debris), but the recycler *hold* stays at the base 20000: rcNeeded is
        // dfAmount / 20000, not dfAmount / 25000 (which a +25% hold would give).
        const collector = compute({ gravitonLevel: 1, playerClass: 1 });
        expect(collector.rcNeeded).toBe(Math.ceil(collector.dfAmount / 20000));
    });

    it('the Collector Enhancement raises the collector transport bonus', () => {
        // +25% raised by half is +37.5%: holds of 6875 and 34375.
        const big = compute({ gravitonLevel: 1, playerClass: 1, collectorClassBonus: 50 });
        const sum = big.crysToDeliver + big.deutToDeliver;
        expect(big.scNeeded).toBe(Math.ceil(sum / 6875));
        expect(big.lcNeeded).toBe(Math.ceil(sum / 34375));
        // The recycler hold stays the base one.
        expect(big.rcNeeded).toBe(Math.ceil(big.dfAmount / 20000));
    });

    it('the general class boosts the recycler hold by 20%', () => {
        const none = compute({ gravitonLevel: 1, playerClass: 0 });
        const general = compute({ gravitonLevel: 1, playerClass: 2 });
        // The General grants no energy bonus, so the debris field is identical...
        expect(general.dfAmount).toBe(none.dfAmount);
        // ...but the recycler hold grows to 20000 * 1.2, cutting the count.
        expect(general.rcNeeded).toBe(Math.ceil(general.dfAmount / (20000 * 1.2)));
        expect(general.rcNeeded).toBeLessThan(none.rcNeeded);
    });

    it('the general class does not boost transports', () => {
        const none = compute({ gravitonLevel: 1, playerClass: 0 });
        const general = compute({ gravitonLevel: 1, playerClass: 2 });
        // Transport holds stay at the base for a General.
        const sum = general.crysNeeded + general.deutNeeded;
        expect(general.scNeeded).toBe(Math.ceil(sum / 5000));
        expect(general.lcNeeded).toBe(Math.ceil(sum / 25000));
        expect(general.scNeeded).toBe(none.scNeeded);
    });
});

// ---------------------------------------------------------------------------
// Resources already on the planet. They never change the build cost — only how
// much still has to be shipped in, and therefore the transports needed.
// ---------------------------------------------------------------------------

describe('Graviton Calculator - Resources on hand', () => {
    it('with nothing on hand everything has to be delivered', () => {
        const r = compute({ gravitonLevel: 1 });
        expect(r.crysToDeliver).toBe(r.crysNeeded);
        expect(r.deutToDeliver).toBe(r.deutNeeded);
    });

    it('stock on the planet reduces the delivery, not the cost', () => {
        const r = compute({
            gravitonLevel: 1, crysAvailable: 5000000, deutAvailable: 1000000,
        });
        expect(r.crysToDeliver).toBe(r.crysNeeded - 5000000);
        expect(r.deutToDeliver).toBe(r.deutNeeded - 1000000);
        // The build itself still costs the full amount.
        const plain = compute({ gravitonLevel: 1 });
        expect(r.crysNeeded).toBe(plain.crysNeeded);
        expect(r.deutNeeded).toBe(plain.deutNeeded);
    });

    it('a crystal surplus never covers a deuterium shortage', () => {
        // Far more crystal than needed, no deuterium: the whole deuterium bill
        // still has to be shipped in, and the crystal leftover is clamped at 0.
        const r = compute({ gravitonLevel: 1, crysAvailable: 999999999 });
        expect(r.crysToDeliver).toBe(0);
        expect(r.deutToDeliver).toBe(r.deutNeeded);
        expect(r.lcNeeded).toBe(Math.ceil(r.deutNeeded / 25000));
    });

    it('transports are sized by the delivery, not the total cost', () => {
        const plain = compute({ gravitonLevel: 1 });
        const stocked = compute({
            gravitonLevel: 1, crysAvailable: 10000000, deutAvailable: 2000000,
        });
        const toDeliver = stocked.crysToDeliver + stocked.deutToDeliver;
        expect(stocked.scNeeded).toBe(Math.ceil(toDeliver / 5000));
        expect(stocked.lcNeeded).toBe(Math.ceil(toDeliver / 25000));
        expect(stocked.scNeeded).toBeLessThan(plain.scNeeded);
    });

    it('a full stock leaves nothing to deliver', () => {
        const plain = compute({ gravitonLevel: 1 });
        const r = compute({
            gravitonLevel: 1,
            crysAvailable: plain.crysNeeded,
            deutAvailable: plain.deutNeeded,
        });
        expect(r.crysToDeliver).toBe(0);
        expect(r.deutToDeliver).toBe(0);
        expect(r.scNeeded).toBe(0);
        expect(r.lcNeeded).toBe(0);
    });
});

// ---------------------------------------------------------------------------
// Debris field and net cost. Some universes drop deuterium into the debris
// field as well, which is what the deutInDebris flag switches on.
// ---------------------------------------------------------------------------

describe('Graviton Calculator - Debris and net cost', () => {
    it('by default only crystal lands in the debris field', () => {
        const r = compute({ gravitonLevel: 1, debrisPercent: 30 });
        expect(r.dfCrystal).toBe(Math.floor(r.crysNeeded * 0.3));
        expect(r.dfDeuterium).toBe(0);
        expect(r.dfAmount).toBe(r.dfCrystal);
    });

    it('deutInDebris adds the deuterium share to the debris field', () => {
        const r = compute({
            gravitonLevel: 1, debrisPercent: 30, deutInDebris: true,
        });
        expect(r.dfDeuterium).toBe(Math.floor(r.deutNeeded * 0.3));
        expect(r.dfAmount).toBe(r.dfCrystal + r.dfDeuterium);
    });

    it('the debris field counts satellites already in orbit', () => {
        // 1000 existing satellites contribute 1000*2000 crystal and, with the
        // flag on, 1000*500 deuterium on top of the ones being built.
        const r = compute({
            gravitonLevel: 1, debrisPercent: 30, deutInDebris: true,
            solarSatellitesCount: 1000, maxPlanetTemp: 0,
        });
        expect(r.dfCrystal).toBe(Math.floor((r.crysNeeded + 1000 * 2000) * 0.3));
        expect(r.dfDeuterium).toBe(Math.floor((r.deutNeeded + 1000 * 500) * 0.3));
    });

    it('recyclers are sized by the combined debris volume', () => {
        const r = compute({
            gravitonLevel: 1, debrisPercent: 30, deutInDebris: true,
        });
        expect(r.rcNeeded).toBe(Math.ceil(r.dfAmount / 20000));
        // Turning the flag on raises the debris and therefore the recyclers.
        const crystalOnly = compute({ gravitonLevel: 1, debrisPercent: 30 });
        expect(r.rcNeeded).toBeGreaterThan(crystalOnly.rcNeeded);
    });

    it('net cost subtracts the recycled share of this build', () => {
        const r = compute({ gravitonLevel: 1, debrisPercent: 30 });
        expect(r.netCrysNeeded).toBe(r.crysNeeded - Math.floor(r.crysNeeded * 0.3));
        // Deuterium is not recoverable unless the universe drops it.
        expect(r.netDeutNeeded).toBe(r.deutNeeded);
    });

    it('net deuterium drops once the universe puts it in the debris', () => {
        const r = compute({
            gravitonLevel: 1, debrisPercent: 30, deutInDebris: true,
        });
        expect(r.netDeutNeeded).toBe(r.deutNeeded - Math.floor(r.deutNeeded * 0.3));
    });

    it('a higher debris percentage lowers the net cost', () => {
        const low = compute({ gravitonLevel: 1, debrisPercent: 30 });
        const high = compute({ gravitonLevel: 1, debrisPercent: 70 });
        expect(high.netCrysNeeded).toBeLessThan(low.netCrysNeeded);
        expect(high.netCrysNeeded).toBe(low.crysNeeded - Math.floor(low.crysNeeded * 0.7));
    });

    it('satellites already in orbit are not a rebate on the new build', () => {
        // Existing satellites feed the debris field (which sizes the recyclers)
        // but must not discount the satellites being built now.
        const r = compute({
            gravitonLevel: 1, debrisPercent: 30, maxPlanetTemp: 0, solarSatellitesCount: 1000,
        });
        // The debris covers all 1000 existing satellites on top of the new ones...
        expect(r.dfCrystal).toBe(Math.floor((r.crysNeeded + 1000 * 2000) * 0.3));
        expect(r.dfCrystal).toBeGreaterThan(Math.floor(r.crysNeeded * 0.3));
        // ...while the net cost only ever discounts this build's own crystal.
        expect(r.netCrysNeeded).toBe(r.crysNeeded - Math.floor(r.crysNeeded * 0.3));
    });
});

describe('Graviton Calculator - Officers', () => {
    const none = { engineer: false, geologist: false, technocrat: false, admiral: false, commander: false };
    const all = { engineer: true, geologist: true, technocrat: true, admiral: true, commander: true };

    it('no engineer gives no bonus, even with the other four', () => {
        expect(GravitonCalculator.officerEnergyBonus(none)).toBe(0);
        expect(GravitonCalculator.officerEnergyBonus({ ...all, engineer: false })).toBe(0);
    });

    it('the engineer short of the whole staff gives the engineer bonus', () => {
        expect(GravitonCalculator.officerEnergyBonus({ ...none, engineer: true })).toBe(1);
        expect(GravitonCalculator.officerEnergyBonus({ ...all, commander: false })).toBe(1);
    });

    it('all five officers give the commanding staff bonus', () => {
        expect(GravitonCalculator.officerEnergyBonus(all)).toBe(2);
    });
});
