// ============================================================================
// CONSTANTS
// ============================================================================

const ENERGY_TECH_IDS = new Set([1002, 2002, 3002, 4002]);
const REDUCTABLES = new Set([1, 2, 3, 4, 12, 2001, 2002]);
const FOOTER_ROWS = 6;

// ============================================================================
// CALCULATION ENGINE
// ============================================================================

class LfCalculator {
    constructor(techCosts) {
        this.techCosts = techCosts;
    }

    /**
     * Calculate full cost for a single tech upgrade/demolition.
     * params must contain: race, megalithLvl, robotFactoryLevel, naniteFactoryLevel,
     *                      universeSpeed, researchTimeReduction
     */
    calculate(techID, levelFrom, levelTo, ionTechLevel, rsrCostRdc, bldCostRdc, params) {
        const resCost = getBuildCostLF(techID, levelFrom, levelTo, this.techCosts, ionTechLevel, rsrCostRdc, bldCostRdc);
        const energyCost = levelTo < levelFrom
            ? getDeconstrEnergyCostLF(techID, levelTo, this.techCosts, ionTechLevel, bldCostRdc)
            : getBuildEnergyCostLF(techID, levelTo, this.techCosts, bldCostRdc);
        const timeSpan = this._getAdjustedTime(techID, levelFrom, levelTo, params);
        // Points, awarded on a build and refunded on a demolition, follow the
        // undiscounted build cost of the range, so both reductions are passed as 0.
        // rsrCostRdc has to be spelled out: omitted, it made `0.01 * undefined` and
        // every research demolition reported NaN points, while buildings were fine
        // on bldCostRdc's default.
        const buildResCost = getBuildCostLF(
            techID, Math.min(levelFrom, levelTo), Math.max(levelFrom, levelTo), this.techCosts, 0, 0, 0);
        const buildPoints = Math.floor((buildResCost[0] + buildResCost[1] + buildResCost[2]) / 1000);
        const points = levelTo > levelFrom ? buildPoints : -1 * buildPoints;
        return { metal: resCost[0], crystal: resCost[1], deut: resCost[2], energy: energyCost, time: timeSpan, points };
    }

    /**
     * Calculate number of transport ships needed.
     * params must contain: hyperTechLevel, playerClass, capIncrSC, capIncrLC
     */
    calculateShipCount(totalRes, params) {
        let capSC = 5000 * (1 + 0.05 * params.hyperTechLevel);
        if (params.playerClass === 0) capSC += 5000 * 0.25;
        capSC += Math.floor(5000 * 0.01 * params.capIncrSC);
        let capLC = 25000 * (1 + 0.05 * params.hyperTechLevel);
        if (params.playerClass === 0) capLC += 25000 * 0.25;
        capLC += Math.floor(25000 * 0.01 * params.capIncrLC);
        return { needSC: Math.ceil(totalRes / capSC), needLC: Math.ceil(totalRes / capLC) };
    }

    /**
     * Compute the building cost reduction for a given techID.
     * Encapsulates the megalith + MRC reduction logic duplicated in the original.
     */
    computeBldCostRdc(techID, race, megalithLvl, mrcLvl) {
        let bldCostRdc = race === 2 ? 0.01 * megalithLvl : 0;
        const mrcRdc = race === 2 ? 0.005 * mrcLvl : 0;
        if (REDUCTABLES.has(techID)) bldCostRdc += mrcRdc;
        return bldCostRdc;
    }

    // Level of the race's research-cost/time-reduction building (research centre,
    // rune tech lab, robotics research centre or vortex chamber).
    _researchReductionBuildingLevel(params) {
        switch (params.race) {
            case 1: return params.resCentreLvl;
            case 2: return params.runeTechLvl;
            case 3: return params.rbtResCentreLvl;
            case 4: return params.vortexChamberLvl;
            default: return 0;
        }
    }

    computeRsrCostRdc(params) {
        const lvl = this._researchReductionBuildingLevel(params);
        return Math.min(50, params.researchCostReduction + 0.25 * lvl);
    }

    /**
     * The time a level range takes, getBuildTimeLF reducing it per race building.
     * An empty range is no time at all - getBuildTimeLF itself says so.
     */
    _getAdjustedTime(techID, levelFrom, levelTo, params) {
        const megalithRdc = Math.min(0.99, params.race === 2 ? 0.01 * params.megalithLvl : 0);
        const lvl = this._researchReductionBuildingLevel(params);
        const effectiveTimeRdc = Math.min(99, params.researchTimeReduction + 2 * lvl);
        return getBuildTimeLF({
            techID, techLevelFrom: levelFrom, techLevelTo: levelTo,
            techData: this.techCosts,
            robotsLevel: params.robotFactoryLevel, nanitesLevel: params.naniteFactoryLevel,
            uniSpeed: params.universeSpeed,
            rsrTimeRdc: effectiveTimeRdc, megalithRdc
        });
    }
}


/** Explicit semantics for every research effect; percentages are positive magnitudes.
 * @type {Record<string, {direction: number, cap: number|null, capGroup?: string}>}
 */
const LF_EFFECT_CATEGORIES = {};
for (const cat of ['energy', 'met', 'cry', 'deu', 'allprod', 'civ-speed', 'civ-cargo', 'all-speed',
    'fuel-recall', 'expo-res', 'expo-fleet', 'expo-dm', 'expo-speed', 'phalanx', 'den', 'crawler-eff',
    'def-stats', 'class-collector', 'class-general', 'class-discoverer',
    ...['lf', 'hf', 'cruiser', 'battleship', 'bc', 'bomber', 'destroyer', 'recycler', 'lc'].map(ship => `ship-${ship}`)]) {
    LF_EFFECT_CATEGORIES[cat] = { direction: 1, cap: cat === 'fuel-recall' ? 90 : null };
}
for (const [cat, cap] of [['fuel', 30], ['expo-loss', 50], ['crawler-energy', 50], ['discovery-speed', null]]) {
    LF_EFFECT_CATEGORIES[String(cat)] = { direction: -1, cap: /** @type {number|null} */ (cap) };
}
for (const cat of ['research-time', 'astro-time']) {
    LF_EFFECT_CATEGORIES[cat] = { direction: -1, cap: 99, capGroup: 'research' };
}
for (const target of ['espionage', 'plasma', 'energy', 'weapons', 'shielding', 'armour', 'terraformer', 'silo', 'depot']) {
    LF_EFFECT_CATEGORIES[`rdc-${target}-cost`] = { direction: -1, cap: 50 };
    LF_EFFECT_CATEGORIES[`rdc-${target}-time`] = { direction: -1, cap: 99 };
}

/** Planet amplifier fraction; each capped building is capped independently.
 * @param {number} race
 * @param {number} raceLevel
 * @param {{metropolis?: number, hpt?: number, cmp?: number}} ampBldLevels
 * @returns {number}
 */
function computeLfAmp(race, raceLevel, ampBldLevels = {}) {
    const level = Math.min(100, Math.max(0, raceLevel));
    let amp = 0.001 * level;
    if (race === 1) amp += Math.min(1, 0.005 * Math.max(0, ampBldLevels.metropolis || 0));
    if (race === 3) {
        amp += 0.003 * Math.max(0, ampBldLevels.hpt || 0);
        amp += Math.min(1, 0.004 * Math.max(0, ampBldLevels.cmp || 0));
    }
    return amp;
}

/** Raw category contributions and effective target reductions, in percent.
 * Caps after amplification and the shared Astrophysics pool are assumptions
 * awaiting comparison with in-game capped values. Astro base values remain its
 * own contribution; targetFrom/To include general research without double counting.
 * @param {Array<{id: number, levelFrom: number, levelTo: number}>} rows
 * @param {number} amp
 * @param {Record<string, Record<string, [number, number|null]>>} effectsData
 */
function lfResearchEffects(rows, amp, effectsData) {
    /** @type {Map<string, {baseFrom: number, baseTo: number}>} */
    const sums = new Map();
    for (const row of rows) {
        for (const [cat, [rate]] of Object.entries(effectsData[row.id] || {})) {
            const sum = sums.get(cat) || { baseFrom: 0, baseTo: 0 };
            sum.baseFrom += rate * row.levelFrom;
            sum.baseTo += rate * row.levelTo;
            sums.set(cat, sum);
        }
    }
    // Astrophysics benefits from general reductions even with no Supercomputer.
    if (sums.has('research-time') && !sums.has('astro-time')) sums.set('astro-time', { baseFrom: 0, baseTo: 0 });
    const categories = [...sums].map(([cat, { baseFrom, baseTo }]) => {
        const meta = LF_EFFECT_CATEGORIES[cat];
        const general = cat === 'astro-time' ? sums.get('research-time') : undefined;
        const contributionFrom = baseFrom * (1 + amp);
        const contributionTo = baseTo * (1 + amp);
        const targetFrom = contributionFrom + (general?.baseFrom || 0) * (1 + amp);
        const targetTo = contributionTo + (general?.baseTo || 0) * (1 + amp);
        const cap = meta.cap ?? Infinity;
        return { cat, baseFrom, baseTo, contributionFrom, contributionTo, targetFrom, targetTo,
            now: Math.min(cap, targetFrom), after: Math.min(cap, targetTo),
            capped: targetFrom > cap || targetTo > cap, cap: meta.cap,
            direction: meta.direction, capGroup: meta.capGroup };
    });
    return { categories };
}
