'use strict';

// Pure computation tests for the terraformer calculator, moved out of the Playwright
// suite: TerraformerCalculator touches no DOM. Test bodies are unchanged from
// playwright-tests/tests/terraformer.spec.js — only the plumbing above them differs.

const { describe, it } = require('node:test');
const { load } = require('./load');
const { expect } = require('./expect');

// utils.js supplies dropFraction(); ogame-costs.js supplies getBuildCost_C/getBuildTime_C.
const { TerraformerCalculator, getBuildEnergyCost_C, lfTerraformerTimeRdc } = load(
    ['js/utils.js', 'ogame/calc/js/ogame-costs.js', 'ogame/calc/js/ogame-production.js', 'ogame/calc/js/ogame-cargo.js', 'ogame/calc/js/terraformer-core.js'],
    ['TerraformerCalculator', 'getBuildEnergyCost_C', 'lfTerraformerTimeRdc'],
);

const BASE_PRM = {
    robotsFactoryLevel: 0,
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
    playerClass: 0,
    isTrader: false,
    energyBoost: 0,
    disChLevel: 0,
    totalLFEnrgBonus: 0,
    collectorClassBonus: 0,
    lfTerraformerRdc: 0,
    lfTerraformerTimeRdc: 0,
    scCapacityIncrease: 0,
    lcCapacityIncrease: 0,
    tfSingleLevel: false,
    tfLevelFrom: 0,
    tfLevelTo: 0,
    crysAvailable: 0,
    deutAvailable: 0,
};

function compute(overrides = {}) {
    return new TerraformerCalculator().compute({ ...BASE_PRM, ...overrides });
}

describe('Terraformer Calculator - Core computation', () => {
    it('solar plant energy follows the OGame formula', () => {
        // floor(0.01 * 100 * floor(20 * 10 * 1.1^10)) = 518
        const r = compute({ solarPlantLevel: 10 });
        expect(r.solarPlantEnergy).toBe(518);
    });

    it('fusion plant energy grows with energy technology', () => {
        const plain = compute({ fusionPlantLevel: 10, energyTechLevel: 0 });
        const teched = compute({ fusionPlantLevel: 10, energyTechLevel: 12 });
        expect(teched.fusionPlantEnergy).toBeGreaterThan(plain.fusionPlantEnergy);
    });

    it('solar satellites depend on planet temperature', () => {
        const cold = compute({ solarSatellitesCount: 100, maxPlanetTemp: 0 });
        const hot = compute({ solarSatellitesCount: 100, maxPlanetTemp: 60 });
        expect(cold.solarSatsEnergy).toBe(100 * Math.floor((0 + 140) / 6));   // 100 * 23
        expect(hot.solarSatsEnergy).toBe(100 * Math.floor((60 + 140) / 6));   // 100 * 33
    });

    it('the terraformer energy requirement doubles per level', () => {
        // getBuildEnergyCost_C(33, level) = 1000 * 2^(level-1).
        const l1 = compute({ tfLevelTo: 1 });
        const l2 = compute({ tfLevelTo: 2 });
        const l3 = compute({ tfLevelTo: 3 });
        expect(l1.energyRequirement).toBe(1000);
        expect(l2.energyRequirement).toBe(2000);
        expect(l3.energyRequirement).toBe(4000);
    });

    it('terraformer level 0 requires no energy and no satellites', () => {
        const r = compute({ tfLevelTo: 0 });
        expect(r.energyRequirement).toBe(0);
        expect(r.neededSats).toBe(0);
    });

    it('fields added: 4 on odd levels, 5 on even levels', () => {
        // Range 0 -> 3: level 1 (+4), level 2 (+5), level 3 (+4) = 13.
        const r = compute({ tfLevelTo: 3 });
        expect(r.addedFields).toBe(13);
    });

    it('single-level mode counts only the last terraformer step', () => {
        // tfLevelTo=4, single -> from=3, so only level 4 (+5) is added.
        const r = compute({ tfLevelTo: 4, tfSingleLevel: true });
        expect(r.addedFields).toBe(5);
        // The range mode from 0 accumulates every level up to 4.
        const range = compute({ tfLevelTo: 4, tfSingleLevel: false });
        expect(range.addedFields).toBe(4 + 5 + 4 + 5);
    });

    it('satellites cover the requirement shortfall', () => {
        // No plants, so all 1000 energy must come from satellites.
        // energyPerSat = baseEnergyPerSat = 0.01*100*floor(140/6) = 23.
        const r = compute({ tfLevelTo: 1 });
        expect(r.feasible).toBe(true);
        expect(r.energyPerSat).toBe(23);
        expect(r.neededSats).toBe(Math.ceil(1000 / 23));
        expect(r.crysSS).toBe(r.neededSats * 2000);
        expect(r.deutSS).toBe(r.neededSats * 500);
    });

    it('the total cost sums the terraformer and satellite costs', () => {
        // getBuildCost_C(33, 0, 1): crystal 50000, deuterium 100000.
        const r = compute({ tfLevelTo: 1 });
        expect(r.crysTF).toBe(50000);
        expect(r.deutTF).toBe(100000);
        expect(r.crysTotal).toBe(r.crysSS + r.crysTF);
        expect(r.deutTotal).toBe(r.deutSS + r.deutTF);
    });

    it('a strong solar plant lowers the satellites needed', () => {
        const weak = compute({ tfLevelTo: 3, solarPlantLevel: 0 });
        const strong = compute({ tfLevelTo: 3, solarPlantLevel: 20 });
        expect(strong.neededSats).toBeLessThan(weak.neededSats);
    });

    it('zero per-satellite yield is flagged as infeasible', () => {
        const r = compute({ tfLevelTo: 1, solarSatellitesPercent: 0 });
        expect(r.feasible).toBe(false);
        expect(r.neededSats).toBe(Infinity);
    });

    it('an astronomical requirement is infeasible, not a hang', () => {
        // Issue #95: level 100 asks for ~6.3e32 energy; the count that needs
        // is past 2^53, where satellitesForEnergy cannot tell adjacent counts
        // apart. Report it like the zero-yield case, with placeholder figures.
        const r = compute({ tfLevelTo: 100 });
        expect(r.feasible).toBe(false);
        expect(r.neededSats).toBe(Infinity);
        expect(r.crysSS).toBe(0);
        expect(r.secsSS).toBe(0);
    });

    it('build time scales down with economy speed', () => {
        const x1 = compute({ tfLevelTo: 1, universeSpeed: 1 });
        const x5 = compute({ tfLevelTo: 1, universeSpeed: 5 });
        expect(x5.secsTF).toBeLessThan(x1.secsTF);
    });

    it('collector class adds a 10% energy bonus', () => {
        const base = compute({ solarPlantLevel: 20 });
        const collector = compute({ solarPlantLevel: 20, playerClass: 1 });
        expect(collector.classEnergyBonus).toBe(Math.floor(0.1 * base.solarPlantEnergy));
        expect(collector.availableEnergy).toBeGreaterThan(base.availableEnergy);
    });

    it('only the collector class boosts energy', () => {
        // The General (2) grants no energy bonus in the terraformer calculator.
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
            expect(compute({ tfLevelTo: 3, solarPlantLevel: 10, playerClass, collectorClassBonus: 50 }))
                .toEqual(compute({ tfLevelTo: 3, solarPlantLevel: 10, playerClass }));
        }
    });
});

describe('Terraformer Calculator - Cargo capacity', () => {
    it('transports use the capacity-adjusted cargo holds', () => {
        const plain = compute({ tfLevelTo: 1 });
        const sum = plain.crysTotal + plain.deutTotal;
        expect(plain.scNeeded).toBe(Math.ceil(sum / 5000));
        expect(plain.lcNeeded).toBe(Math.ceil(sum / 25000));
    });

    it('cargo capacity increase lowers the transports needed', () => {
        const plain = compute({ tfLevelTo: 1 });
        const boosted = compute({
            tfLevelTo: 1, scCapacityIncrease: 100, lcCapacityIncrease: 100,
        });
        expect(boosted.scNeeded).toBeLessThan(plain.scNeeded);
        expect(boosted.lcNeeded).toBeLessThan(plain.lcNeeded);
        // +100% SC capacity doubles the hold (5000 -> 10000).
        const sum = boosted.crysTotal + boosted.deutTotal;
        expect(boosted.scNeeded).toBe(Math.ceil(sum / 10000));
    });

    it('the Collector Enhancement raises the collector transport bonus', () => {
        // +25% raised by half is +37.5%: holds of 6875 and 34375.
        const r = compute({ tfLevelTo: 5, playerClass: 1, collectorClassBonus: 50 });
        const sum = r.crysToDeliver + r.deutToDeliver;
        expect(r.scNeeded).toBe(Math.ceil(sum / 6875));
        expect(r.lcNeeded).toBe(Math.ceil(sum / 34375));
    });
});

describe('Terraformer Calculator - Resources on hand', () => {
    it('with nothing on hand everything has to be delivered', () => {
        const r = compute({ tfLevelTo: 1 });
        expect(r.crysToDeliver).toBe(r.crysTotal);
        expect(r.deutToDeliver).toBe(r.deutTotal);
    });

    it('stock on the planet reduces the delivery, not the cost', () => {
        const plain = compute({ tfLevelTo: 1 });
        const r = compute({
            tfLevelTo: 1, crysAvailable: 20000, deutAvailable: 30000,
        });
        expect(r.crysToDeliver).toBe(plain.crysTotal - 20000);
        expect(r.deutToDeliver).toBe(plain.deutTotal - 30000);
        // The build itself still costs the full amount.
        expect(r.crysTotal).toBe(plain.crysTotal);
        expect(r.deutTotal).toBe(plain.deutTotal);
    });

    it('a crystal surplus never covers a deuterium shortage', () => {
        const r = compute({ tfLevelTo: 1, crysAvailable: 999999999 });
        expect(r.crysToDeliver).toBe(0);
        expect(r.deutToDeliver).toBe(r.deutTotal);
        expect(r.lcNeeded).toBe(Math.ceil(r.deutTotal / 25000));
    });

    it('transports are sized by the delivery, not the total cost', () => {
        const plain = compute({ tfLevelTo: 1 });
        const stocked = compute({
            tfLevelTo: 1, crysAvailable: 40000, deutAvailable: 60000,
        });
        const toDeliver = stocked.crysToDeliver + stocked.deutToDeliver;
        expect(stocked.scNeeded).toBe(Math.ceil(toDeliver / 5000));
        expect(stocked.lcNeeded).toBe(Math.ceil(toDeliver / 25000));
        expect(stocked.scNeeded).toBeLessThan(plain.scNeeded);
    });

    it('a full stock leaves nothing to deliver', () => {
        const plain = compute({ tfLevelTo: 1 });
        const r = compute({
            tfLevelTo: 1,
            crysAvailable: plain.crysTotal,
            deutAvailable: plain.deutTotal,
        });
        expect(r.crysToDeliver).toBe(0);
        expect(r.deutToDeliver).toBe(0);
        expect(r.scNeeded).toBe(0);
        expect(r.lcNeeded).toBe(0);
    });
});

// getBuildEnergyCost_C returns a scalar, and the terraformer subtracts the
// available energy from it. An unknown tech id used to return the [0, 0, 0]
// resource triple instead, which turned that subtraction into NaN.
describe('getBuildEnergyCost_C - return shape', () => {
    it('returns a number for a known tech', () => {
        const energy = getBuildEnergyCost_C(33, 1, { 33: [0, 0, 0, 2] });
        expect(typeof energy).toBe('number');
    });

    it('returns zero, not a resource triple, for an unknown tech', () => {
        const energy = getBuildEnergyCost_C(999, 1, { 33: [0, 0, 0, 2] });
        expect(energy).toBe(0);
        expect(typeof energy).toBe('number');
    });

    it('stays subtractable so missing energy never becomes NaN', () => {
        const missing = getBuildEnergyCost_C(999, 1, {}) - 500;
        expect(missing).toBe(-500);
    });
});

describe('Terraformer Calculator - Officers', () => {
    const none = { engineer: false, geologist: false, technocrat: false, admiral: false, commander: false };
    const all = { engineer: true, geologist: true, technocrat: true, admiral: true, commander: true };

    it('no engineer gives no bonus, even with the other four', () => {
        expect(TerraformerCalculator.officerBonusLevel(none)).toBe(0);
        expect(TerraformerCalculator.officerBonusLevel({ ...all, engineer: false })).toBe(0);
    });

    it('the engineer short of the whole staff gives the engineer bonus', () => {
        expect(TerraformerCalculator.officerBonusLevel({ ...none, engineer: true })).toBe(1);
        expect(TerraformerCalculator.officerBonusLevel({ ...all, commander: false })).toBe(1);
    });

    it('all five officers give the commanding staff bonus', () => {
        expect(TerraformerCalculator.officerBonusLevel(all)).toBe(2);
    });
});

describe('Terraformer Calculator - Life-form cost reduction', () => {
    it('cuts the terraformer cost of a level by the percentage', () => {
        // Level 1: crystal 50000, deuterium 100000.
        const r = compute({ tfLevelTo: 1, lfTerraformerRdc: 10 });
        expect(r.crysTF).toBe(45000);
        expect(r.deutTF).toBe(90000);
        expect(r.crysTotal).toBe(r.crysSS + 45000);
    });

    it('rounds each level down on its own, as the cost calculator does', () => {
        const plain = [1, 2, 3].map((level) => compute({ tfLevelFrom: level - 1, tfLevelTo: level }));
        const r = compute({ tfLevelTo: 3, lfTerraformerRdc: 15.5 });
        const expected = (key, factor) => plain.reduce((sum, p) => sum + Math.floor(p[key] * factor), 0);
        expect(r.crysTF).toBe(expected('crysTF', 0.845));
        expect(r.deutTF).toBe(expected('deutTF', 0.845));
        // The time takes twice the cost reduction: 31% off.
        expect(r.secsTF).toBe(expected('secsTF', 0.69));
    });

    it('floors the time of each level of a range, not the range total (#58)', () => {
        // Levels 5, 6, 7 at robotics 10 take 69818, 209454 and 418909 s (698181 in
        // all). A quarter off each, floored: 52363 + 157090 + 314181 = 523634 s,
        // where flooring 75% of the total would give 523635 s.
        const r = compute({ tfLevelFrom: 4, tfLevelTo: 7, robotsFactoryLevel: 10, lfTerraformerRdc: 25, lfTerraformerTimeRdc: 25 });
        expect(r.secsTF).toBe(523634);
        expect(r.crysTF).toBe(4200000);
        expect(r.deutTF).toBe(8400000);
    });

    // Levels 1-4 without a robotics factory take 20571 + 48000 + 115200 + 288000
    // = 471771 s and cost 750000 crystal, 1500000 deuterium.
    it('takes twice the cost reduction off the time when no time reduction is entered', () => {
        // 40% off the cost, 80% off the time: 4114 + 9600 + 23040 + 57600.
        const r = compute({ tfLevelTo: 4, lfTerraformerRdc: 40 });
        expect(r.crysTF).toBe(450000);
        expect(r.deutTF).toBe(900000);
        expect(r.secsTF).toBe(94354);
    });

    it('uses an entered time reduction as it is', () => {
        // 10% off the time: 18513 + 43200 + 103680 + 259200.
        const r = compute({ tfLevelTo: 4, lfTerraformerRdc: 40, lfTerraformerTimeRdc: 10 });
        expect(r.crysTF).toBe(450000);
        expect(r.secsTF).toBe(424593);
    });

    it('reduces the time alone when only a time reduction is entered', () => {
        // 30% off the time: 14399 + 33600 + 80640 + 201600.
        const r = compute({ tfLevelTo: 4, lfTerraformerTimeRdc: 30 });
        expect(r.crysTF).toBe(750000);
        expect(r.deutTF).toBe(1500000);
        expect(r.secsTF).toBe(330239);
    });

    it('caps the cost reduction at 50% and the time reduction at 99%', () => {
        // 50% off the cost; 99% off the time: 205 + 480 + 1152 + 2880.
        const half = compute({ tfLevelTo: 4, lfTerraformerRdc: 50 });
        expect(half.crysTF).toBe(375000);
        expect(half.secsTF).toBe(4717);
        const more = compute({ tfLevelTo: 4, lfTerraformerRdc: 80, lfTerraformerTimeRdc: 120 });
        expect(more.crysTF).toBe(375000);
        expect(more.deutTF).toBe(750000);
        expect(more.secsTF).toBe(4717);
    });

    it('changes nothing without a reduction', () => {
        const r = compute({ tfLevelTo: 4 });
        expect(r.crysTF).toBe(750000);
        expect(r.deutTF).toBe(1500000);
        expect(r.secsTF).toBe(471771);
    });

    it('leaves the satellites alone', () => {
        const plain = compute({ tfLevelTo: 2 });
        const reduced = compute({ tfLevelTo: 2, lfTerraformerRdc: 30 });
        expect(reduced.crysSS).toBe(plain.crysSS);
        expect(reduced.secsSS).toBe(plain.secsSS);
    });
});

describe('lfTerraformerTimeRdc', () => {
    it('is 0 without either reduction', () => {
        expect(lfTerraformerTimeRdc(0, 0)).toBe(0);
    });

    it('takes an entered time reduction as it is', () => {
        expect(lfTerraformerTimeRdc(0, 30)).toBe(30);
        expect(lfTerraformerTimeRdc(40, 10)).toBe(10);
    });

    it('derives twice the cost reduction from a time of 0', () => {
        expect(lfTerraformerTimeRdc(20, 0)).toBe(40);
        expect(lfTerraformerTimeRdc(15.5, 0)).toBe(31);
    });

    it('caps the result at 99%', () => {
        expect(lfTerraformerTimeRdc(50, 0)).toBe(99);
        expect(lfTerraformerTimeRdc(80, 0)).toBe(99);
        expect(lfTerraformerTimeRdc(10, 150)).toBe(99);
    });
});
