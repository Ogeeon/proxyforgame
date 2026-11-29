'use strict';

// getProductionRateSplit returns its breakdown as an array, and the costs and
// production calculators read it slot by slot through PRODUCTION_ROW. These
// cases pin which bonus lands in which slot: inputs are chosen so that every
// bonus row of a mine carries a different value, so a reordered or shifted row
// fails here instead of moving figures between lines of the production table.

const { describe, it } = require('node:test');
const { load } = require('./load');
const { expect } = require('./expect');

const {
    PRODUCTION_ROW, getProductionRateSplit, getProductionRate,
    planetEnergy, satelliteEnergyYield, satellitesForEnergy,
} = load(
    ['ogame/calc/js/ogame-production.js'],
    ['PRODUCTION_ROW', 'getProductionRateSplit', 'getProductionRate',
        'planetEnergy', 'satelliteEnergyYield', 'satellitesForEnergy'],
);

const PLANET = {
    energyTechLevel: 12, plasmaTechLevel: 7, maxTemp: 40, pos: 8,
    universeSpeedFactor: 1, geologist: true, engineer: true,
    productionFactor: 1, powerFactor: 1, boosterType: 2,
    allOfficers: true, playerClass: 0, isTrader: true,
};

describe('getProductionRateSplit', () => {
    it('puts each metal mine bonus in its own row', () => {
        const rows = getProductionRateSplit({ ...PLANET, techID: 1, techLevel: 30 });
        expect(rows.length).toBe(Object.keys(PRODUCTION_ROW).length);
        expect(rows[PRODUCTION_ROW.NATURAL]).toBe(40);
        expect(rows[PRODUCTION_ROW.BUILDING]).toBe(21201);
        expect(rows[PRODUCTION_ROW.PLASMA]).toBe(1484);
        expect(rows[PRODUCTION_ROW.BOOSTER]).toBe(4240);
        expect(rows[PRODUCTION_ROW.GEOLOGIST]).toBe(2120);
        expect(rows[PRODUCTION_ROW.ENGINEER]).toBe(0);
        expect(rows[PRODUCTION_ROW.ALL_OFFICERS]).toBe(424);
        expect(rows[PRODUCTION_ROW.CLASS]).toBe(5300);
        expect(rows[PRODUCTION_ROW.ALLIANCE_CLASS]).toBe(1060);
    });

    it('leaves a power plant only its base output and the Engineer bonus', () => {
        const rows = getProductionRateSplit({ ...PLANET, techID: 12, techLevel: 20 });
        expect(rows[PRODUCTION_ROW.BUILDING]).toBe(13863);
        expect(rows[PRODUCTION_ROW.ENGINEER]).toBe(1386);
        const others = rows.filter((_, i) => i !== PRODUCTION_ROW.BUILDING && i !== PRODUCTION_ROW.ENGINEER);
        expect(others.every((v) => v === 0)).toBe(true);
    });
});

describe('getProductionRate', () => {
    it('sums every row for a mine', () => {
        const params = { ...PLANET, techID: 1, techLevel: 30 };
        const sum = getProductionRateSplit(params).reduce((a, b) => a + b, 0);
        expect(getProductionRate(params)).toBe(sum);
    });

    it('returns only the base output for a power plant', () => {
        expect(getProductionRate({ ...PLANET, techID: 12, techLevel: 20 })).toBe(13863);
    });
});

// A planet with every energy source and no bonus; each case switches on what it needs.
const POWER = {
    solarPlantLevel: 30, solarPlantPercent: 100, fusionPlantLevel: 20, fusionPlantPercent: 100,
    energyTechLevel: 12, satellites: 1000, satellitesPercent: 100, maxTemp: 40,
};

describe('planetEnergy', () => {
    it('takes the plants and satellites from getProductionRateSplit', () => {
        const e = planetEnergy(POWER);
        const building = (techID, techLevel) => getProductionRateSplit(
            { ...PLANET, techID, techLevel })[PRODUCTION_ROW.BUILDING];
        expect(e.solarPlant).toBe(building(4, 30));
        expect(e.fusionPlant).toBe(13863);
        expect(e.satellites).toBe(building(212, 1000));
        expect(e.total).toBe(e.solarPlant + e.fusionPlant + e.satellites);
    });

    it('floors every bonus on its own share of the base', () => {
        const base = planetEnergy(POWER).total; // 10469 + 13863 + 30000 = 54332
        expect(base).toBe(54332);
        const e = planetEnergy({
            ...POWER, booster: 2, engineer: true, fullCrew: true, collector: true,
            collectorEnhancement: 50, trader: true, lfTechBonus: 7.5, lfBuildingBonus: 4.5,
        });
        // The game floors each bonus row (#87): the exact shares here are
        // 10866.4, 5433.2, 1086.64, 8149.8, 2716.6, 4074.9 and 2444.94.
        expect(e.booster).toBe(10866);
        expect(e.engineer).toBe(5433);
        expect(e.fullCrew).toBe(1086);
        expect(e.playerClass).toBe(8149);
        expect(e.trader).toBe(2716);
        expect(e.lfTech).toBe(4074);
        expect(e.lfBuildings).toBe(2444);
        // The total is the floor of the exact sum, floor(54332 × 1.64) = 89104.48,
        // not the sum of the rounded rows: it exceeds base + rows by 4, as in the game.
        expect(e.total).toBe(89104);
        expect(e.total).toBeGreaterThan(base + e.booster + e.engineer + e.fullCrew
            + e.playerClass + e.trader + e.lfTech + e.lfBuildings);
    });

    it('floors a bonus landing exactly on .5 down, as the captured table shows', () => {
        // The #87 Collector energy row: base 17 825, 10 % is 1 782.5, the game
        // shows 1 782. 775 satellites at maxTemp 0 are 23 each; no plants.
        const e = planetEnergy({
            ...POWER, solarPlantLevel: 0, fusionPlantLevel: 0, satellites: 775, maxTemp: 0,
            collector: true, collectorEnhancement: 0,
        });
        expect(e.satellites).toBe(17825);
        expect(e.playerClass).toBe(1782); // Math.round would say 1783
        expect(e.total).toBe(19607);      // floor(17825 × 1.1) = floor(19607.5)
    });

    it("lets the total sit above the shown rows, as the game's does", () => {
        // base 518: the Engineer floor(51.8) = 51 and the staff floor(10.36) = 10
        // sum 61, while the total floor(518 × 1.12) = floor(580.16) = 580.
        const e = planetEnergy({
            solarPlantLevel: 10, solarPlantPercent: 100, fusionPlantLevel: 0, fusionPlantPercent: 100,
            energyTechLevel: 12, satellites: 0, satellitesPercent: 100, maxTemp: 40,
            engineer: true, fullCrew: true,
        });
        expect(e.solarPlant).toBe(518);
        expect(e.engineer).toBe(51);
        expect(e.fullCrew).toBe(10);
        expect(e.total).toBe(580);
        expect(e.total).toBe(e.solarPlant + e.engineer + e.fullCrew + 1);
    });

    it('scales the plants by their power setting', () => {
        const half = planetEnergy({ ...POWER, solarPlantPercent: 50, satellites: 0, fusionPlantLevel: 0 });
        expect(half.solarPlant).toBe(Math.floor(planetEnergy(POWER).solarPlant / 2));
    });
});

describe('satellitesForEnergy', () => {
    const total = (p, n) => planetEnergy({ ...p, satellites: p.satellites + n }).total;

    it('finds the fewest satellites that reach the requirement', () => {
        const p = { ...POWER, engineer: true, trader: true, lfBuildingBonus: 13.5 };
        const required = total(p, 0) + 100000;
        const n = satellitesForEnergy(p, required);
        expect(total(p, n)).toBeGreaterThanOrEqual(required);
        expect(total(p, n - 1)).toBeLessThan(required);
    });

    it('needs none when the planet already makes enough', () => {
        expect(satellitesForEnergy(POWER, planetEnergy(POWER).total)).toBe(0);
    });

    it('can never get there with satellites that yield nothing', () => {
        expect(satellitesForEnergy({ ...POWER, maxTemp: -140 }, 1e9)).toBe(Infinity);
        expect(satellitesForEnergy({ ...POWER, satellitesPercent: 0 }, 1e9)).toBe(Infinity);
    });

    it('gives up instead of freezing on an astronomical requirement', () => {
        // Terraformer level 100 asks for ~6.34e32 energy; the estimate then
        // sits past 2^53, where ±1 no longer changes the count and no higher
        // count moves the rounded total either. Must return, not spin.
        expect(satellitesForEnergy(POWER, 6.34e32)).toBe(Infinity);
        expect(satellitesForEnergy(POWER, Infinity)).toBe(Infinity);
    });

    it('still answers exactly at the last walkable count', () => {
        // Estimate ~2^53-1 satellites: right below the ulp cliff, the answer
        // is exact rather than Infinity.
        const required = planetEnergy(POWER).total + 30 * (2 ** 53 - 1);
        expect(satellitesForEnergy(POWER, required)).toBe(2 ** 53 - 1);
    });

    it('counts every bonus on a cold planet\'s satellite, however small its share', () => {
        // floor((-120 + 140) / 6) = 3 per satellite; the 45% building bonus adds
        // 1.35 on top of it, which a rounded share would lose entirely
        const cold = { ...POWER, maxTemp: -120, lfBuildingBonus: 45 };
        expect(satelliteEnergyYield(cold)).toBeCloseTo(3 * 1.45);
    });
});
