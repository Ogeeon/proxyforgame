// Resource and energy production: mine and plant output, hourly deuterium
// consumption, storage capacity, and a planet's energy with every bonus on it.
// Read by the costs, production, graviton and terraformer calculators.

/**
 * Everything the production formula reads, in one object. It used to be sixteen
 * positional parameters, which is over the limit SonarQube allows
 * (javascript:S107) and, worse, put four booleans and nine numbers in a row
 * where transposing two of them produced wrong figures rather than an error.
 * Named properties are checked by name at every call site.
 *
 * @typedef {object} ProductionParams
 * @property {number} techID ID of the building - mine/synthesizer, power plant or solar satellite.
 * @property {number} techLevel building level or number of satellites
 * @property {number} energyTechLevel energy technology level
 * @property {number} plasmaTechLevel plasma technology level
 * @property {number} maxTemp max temperature on the planet
 * @property {number} pos planet's position in the solar system
 * @property {number} universeSpeedFactor universe speed multiplier
 * @property {boolean} geologist whether the Geologist is present
 * @property {boolean} engineer whether the Engineer is present
 * @property {number} productionFactor production coefficient (0..1, less than 1 if there is not enough energy)
 * @property {number} powerFactor power percentage (0..1, set by the user)
 * @property {number} boosterType booster type: 0-none, 1-bronze (10%), 2-silver (20%), 3-gold (30%), 4-platinum (40%)
 * @property {boolean} allOfficers whether all 5 officers are present
 * @property {number} playerClass player class: 0-Collector, 1-General, 2-Discoverer
 * @property {boolean} [isTrader] whether the player belongs to an alliance with the "Traders" class.
 * @property {number} [collectorClassBonusPct] percentage by which the Collector class bonus is
 *           amplified (Rock'tal Collector Enhancement, +0.2 per research level).
 *           Optional: left out, the class bonus stays at its base 25%.
 */

/**
 * Row indices of the array getProductionRateSplit returns. The production
 * calculator's table shows PLASMA..ALLIANCE_CLASS as consecutive bonus rows, so
 * a new row goes at the end, not in the middle.
 */
const PRODUCTION_ROW = Object.freeze({
	NATURAL: 0, // natural production of metal and crystal, independent of the mine
	BUILDING: 1, // the building's own output: mine, power plant or satellites
	PLASMA: 2,
	BOOSTER: 3,
	GEOLOGIST: 4,
	ENGINEER: 5,
	ALL_OFFICERS: 6,
	CLASS: 7,
	ALLIANCE_CLASS: 8,
});

/**
 * Calculates the resource (units/hour) and energy production rate.
 * @param {ProductionParams} params
 * @returns {number} Number of resource units or energy produced
 */
function getProductionRate(params) {
	let prod;
	switch (params.techID*1) {
		case 1:
		case 2:
		case 3:
			// The game floors the sum of the unrounded rows, not each row on its own
			return floorExact(getProductionRateExact(params).reduce((sum, row) => sum + row, 0));
		case 4:
		case 12:
		case 212:
			prod = getProductionRateSplit(params);
			return(prod[PRODUCTION_ROW.BUILDING]); // powerFactor is accounted for, while the engineer, officers and class bonuses need to be applied to the sum of remaining energy
		default: {
			return(0);
		}
	}
}

// The game shows every row rounded DOWN and forms its totals from the unrounded values
// (production-vs-ogame.md, section 2). A product such as 0.29 * 100 is 28.999999999999996 in
// floating point, so the floor adds a tolerance far below any real fraction (the amounts are
// whole numbers times percentages with at most four decimals) before cutting.
const FLOOR_TOLERANCE = 1e-9;

/**
 * Rounds a computed amount down the way the game's tables do.
 * @param {number} value
 * @returns {number}
 */
function floorExact(value) {
	return Math.floor(value + FLOOR_TOLERANCE);
}

/**
 * The unrounded rows of the resource and energy production, in PRODUCTION_ROW order. The natural
 * production and a mine's output at 100% are whole numbers - the game floors them before anything
 * else uses them - and every bonus row is a percentage of the output, left fractional here so a
 * caller can sum the rows the way the game does: floor of the sum, not the sum of the floors.
 *
 * Calculates the resource (units/hour) and energy production rate. When calculating metal and crystal mines, returns the natural production in row zero
 * @param {ProductionParams} params
 * @returns {number[]} Production broken down by source, indexed by PRODUCTION_ROW
 */
function getProductionRateExact(params) {
	const {
		techID, techLevel, energyTechLevel, plasmaTechLevel, maxTemp, pos,
		universeSpeedFactor, geologist, engineer, productionFactor, powerFactor,
		boosterType, allOfficers, playerClass, isTrader, collectorClassBonusPct
	} = params;
	// The Engineer and Geologist increase production by 10%. If all 5 officers are present, another 2% is added to resource and energy production.
	const geologistFactor = geologist === true ? 0.1 : 0;
	const allStaffFactor = allOfficers === true ? 0.02 : 0;
	const engineerFactor = (engineer === true) ? 0.1 : 0;
	const boostFactor = boosterType * 0.1;
	const classFactor = playerClass === 0 ? 0.25 * (1 + 0.01 * (collectorClassBonusPct || 0)) : 0;
	let allianceClassFactor = isTrader ? 0.05 : 0;
	let positionFactor = 1;
	let basePR;
	const rows = Object.values(PRODUCTION_ROW).map(() => 0);
	// A mine's output at 100% production is rounded down first; the energy coefficient and the
	// mine's own percentage then scale that whole number. The scaled amount is left unrounded: the
	// totals add it up, every bonus is a percentage of it, and each row shown is cut from it. At full
	// production it is a whole number, so the bonuses are taken from the rounded-down output; below
	// it the game does the same with the scaled one (planets with an energy deficit,
	// production-vs-ogame.md, section 2).
	const scaledOutput = (outputAt100) => floorExact(outputAt100 * universeSpeedFactor) * productionFactor * powerFactor;
	const mineBonuses = (output, plasmaPerLevel) => {
		rows[PRODUCTION_ROW.BUILDING] = output;
		rows[PRODUCTION_ROW.PLASMA] = output * plasmaPerLevel * plasmaTechLevel;
		rows[PRODUCTION_ROW.BOOSTER] = output * boostFactor;
		rows[PRODUCTION_ROW.GEOLOGIST] = output * geologistFactor;
		rows[PRODUCTION_ROW.ENGINEER] = 0; // the Engineer only boosts energy
		rows[PRODUCTION_ROW.ALL_OFFICERS] = output * allStaffFactor;
		rows[PRODUCTION_ROW.CLASS] = output * classFactor;
		rows[PRODUCTION_ROW.ALLIANCE_CLASS] = output * allianceClassFactor;
	};
	switch (techID*1) {
		case 1:
			switch (pos*1) {
				case 6: case 10: positionFactor = 1.17; break;
				case 7: case 9: positionFactor = 1.23; break;
				case 8: positionFactor = 1.35; break;
			}
			rows[PRODUCTION_ROW.NATURAL] = floorExact(30 * universeSpeedFactor * positionFactor);
			basePR = 30.0 * techLevel * Math.pow(1.1, techLevel) * positionFactor;
			mineBonuses(scaledOutput(basePR), 0.01);
			break;
		case 2:
			switch (pos*1) {
				case 1: positionFactor = 1.4; break;
				case 2: positionFactor = 1.296; break;
				case 3: positionFactor = 1.2; break;
			}
			rows[PRODUCTION_ROW.NATURAL] = floorExact(15 * universeSpeedFactor * positionFactor);
			basePR = 20.0 * techLevel * Math.pow(1.1, techLevel) * positionFactor;
			mineBonuses(scaledOutput(basePR), 0.0066);
			break;
		case 3:
			rows[PRODUCTION_ROW.NATURAL] = 0;
			basePR = 10.0 * techLevel * Math.pow(1.1, techLevel) * (1.44 - 0.004 * maxTemp);
			mineBonuses(scaledOutput(basePR), 0.0033);
			break;
		case 4:
			//productionRate = Math.floor(20.0 * techLevel * Math.pow(1.1, techLevel) * engineerFactor * powerFactor);
			basePR = floorExact(20.0 * techLevel * Math.pow(1.1, techLevel) * powerFactor);
			rows[PRODUCTION_ROW.BUILDING] = basePR;
			rows[PRODUCTION_ROW.ENGINEER] = basePR * engineerFactor;
			break;
		case 12:
			//productionRate = Math.floor(30.0 * techLevel * Math.pow((1.05 + energyTechLevel * 0.01), techLevel) * engineerFactor * powerFactor);
			basePR = floorExact(30.0 * techLevel * Math.pow((1.05 + energyTechLevel * 0.01), techLevel) * powerFactor);
			rows[PRODUCTION_ROW.BUILDING] = basePR;
			rows[PRODUCTION_ROW.ENGINEER] = basePR * engineerFactor;
			break;
		case 212:
			//productionRate = techLevel * Math.floor((maxTemp + 140) / 6) * engineerFactor * powerFactor;
			basePR = techLevel * Math.floor((maxTemp + 140) / 6) * powerFactor;
			// If a planet temperature below -140 is entered in the calculator, it would show solar satellites producing a negative amount of energy. Not good.
			if (basePR < 0) {
				basePR = 0;
			}
			rows[PRODUCTION_ROW.BUILDING] = floorExact(basePR);
	}
	return rows;
}

/**
 * Calculates the resource (units/hour) and energy production rate. When calculating metal and crystal mines, returns the natural production in row zero
 * @param {ProductionParams} params
 * @returns {number[]} Production broken down by source, indexed by PRODUCTION_ROW, every row rounded down as the game's table shows it
 */
function getProductionRateSplit(params) {
	return getProductionRateExact(params).map((amount) => floorExact(amount));
}

/**
 * Calculates energy consumption by mines and deuterium consumption by the fusion reactor
 * @param techID ID of the mine or power plant
 * @param techLevel building level
 * @param universeSpeedFactor universe speed multiplier
 * @param powerFactor power percentage (0..1, set by the user)
 * @returns Number of energy/deuterium units consumed by the building
 */
function getHourlyConsumption(techID, techLevel, universeSpeedFactor, powerFactor) {
	if (techLevel < 1)
		return 0;
	let consump;
	switch (techID*1) {
		case 1: // metal mine. consumes energy
		case 2: // crystal mine. consumes energy
			consump = Math.floor(10.0 * techLevel * Math.pow(1.1, techLevel) * powerFactor);
			break;
		case 12: // fusion reactor. consumes deuterium
			consump = Math.floor(Math.floor(10.0 * techLevel * Math.pow(1.1, techLevel) * universeSpeedFactor) * powerFactor);
			break;
		case 3: // deuterium synthesizer. consumes energy
			consump = Math.floor(20.0 * techLevel * Math.pow(1.1, techLevel) * powerFactor);
			break;
		default:
			return 0;
	}
	return consump;
}

/**
 * Calculates the resource storage capacity
 * @param techLevel building level
 * @returns Amount of resources the building can store
 */
function getStorageCapacity(level) {
	if (level < 0)
		return 0;
	if (level == 0)
		return 10000;
	return 5000 * Math.floor(2.5 * Math.exp(20.0 * level/33.0));
}

/**
 * A planet's power plants, satellites and everything that raises their output -
 * what the graviton and terraformer calculators weigh an energy requirement
 * against.
 * @typedef {object} PlanetEnergyParams
 * @property {number} solarPlantLevel
 * @property {number} solarPlantPercent power setting, 0..100
 * @property {number} fusionPlantLevel
 * @property {number} fusionPlantPercent power setting, 0..100
 * @property {number} energyTechLevel energy technology level (fusion plant output)
 * @property {number} satellites solar satellites in orbit
 * @property {number} satellitesPercent power setting, 0..100
 * @property {number} maxTemp max temperature on the planet
 * @property {number} [booster] energy booster in tens of percent: 2 is +20%
 * @property {boolean} [engineer] whether the Engineer is present (+10%)
 * @property {boolean} [fullCrew] whether all five officers are present (+2%)
 * @property {boolean} [collector] whether the player is a Collector (+10%)
 * @property {number} [collectorEnhancement] percent by which the Rock'tal
 *           Collector Enhancement raises the Collector bonus
 * @property {boolean} [trader] whether the alliance has the Trader class (+5%)
 * @property {number} [lfTechBonus] energy production bonus of the life form research, %
 * @property {number} [lfBuildingBonus] energy production bonus of the life form buildings, %
 */

/**
 * Energy the planet produces, by source. The plants and satellites give the base;
 * every bonus row is the floor of its share of that base and `total` is the floor
 * of the exact sum, not the sum of the shown rows — the rounding the game's
 * energy table uses (issue #87, production-vs-ogame.md, section 2).
 * @param {PlanetEnergyParams} p
 * @returns {{solarPlant: number, fusionPlant: number, satellites: number, booster: number,
 *   engineer: number, fullCrew: number, playerClass: number, trader: number,
 *   lfTech: number, lfBuildings: number, total: number}}
 */
function planetEnergy(p) {
	/** @param {number} techID @param {number} level @param {number} percent */
	const plant = (techID, level, percent) => getProductionRateSplit({
		techID, techLevel: level, energyTechLevel: p.energyTechLevel, plasmaTechLevel: 0,
		maxTemp: p.maxTemp, pos: 0, universeSpeedFactor: 1, geologist: false, engineer: false,
		productionFactor: 1, powerFactor: percent / 100, boosterType: 0, allOfficers: false,
		playerClass: -1,
	})[PRODUCTION_ROW.BUILDING];
	const solarPlant = plant(4, p.solarPlantLevel, p.solarPlantPercent);
	const fusionPlant = plant(12, p.fusionPlantLevel, p.fusionPlantPercent);
	const satellites = plant(212, p.satellites, p.satellitesPercent);
	const base = Math.max(solarPlant + fusionPlant + satellites, 0);

	const factors = planetEnergyFactors(p);
	/** @type {Record<keyof typeof factors, number>} */
	const bonus = {
		booster: 0, engineer: 0, fullCrew: 0, playerClass: 0, trader: 0, lfTech: 0, lfBuildings: 0,
	};
	let shares = 0;
	for (const key of /** @type {(keyof typeof factors)[]} */ (Object.keys(factors))) {
		bonus[key] = floorExact(base * factors[key]); // each row, floored as the game shows it
		shares += factors[key];
	}
	// The floor of the exact sum: the total can sit above the sum of the floored
	// rows, exactly as the game's total exceeds the rows it prints (issue #87).
	const total = floorExact(base * (1 + shares));
	return { solarPlant, fusionPlant, satellites, ...bonus, total };
}

/**
 * The share of the base energy each bonus adds.
 * @param {PlanetEnergyParams} p
 */
function planetEnergyFactors(p) {
	return {
		booster: 0.1 * (p.booster || 0),
		engineer: p.engineer ? 0.1 : 0,
		fullCrew: p.fullCrew ? 0.02 : 0,
		playerClass: p.collector ? 0.1 * (1 + 0.01 * (p.collectorEnhancement || 0)) : 0,
		trader: p.trader ? 0.05 : 0,
		lfTech: 0.01 * (p.lfTechBonus || 0),
		lfBuildings: 0.01 * (p.lfBuildingBonus || 0),
	};
}

/**
 * What one more satellite adds to the planet's energy, bonuses included, before
 * any rounding. Zero when the satellites are switched off or the planet is too
 * cold for them to yield anything.
 * @param {PlanetEnergyParams} p
 * @returns {number}
 */
function satelliteEnergyYield(p) {
	const own = Math.max(Math.floor((p.maxTemp + 140) / 6), 0) * p.satellitesPercent / 100;
	const shares = Object.values(planetEnergyFactors(p)).reduce((sum, f) => sum + f, 0);
	return own * (1 + shares);
}

/**
 * The fewest satellites to add for the planet's energy to reach `required`:
 * none when it already does, Infinity when satellites yield nothing. Each
 * candidate count is checked against planetEnergy itself, so the game's floor
 * rounding governs the answer: rows floored, total the floored exact sum
 * (issue #87).
 * @param {PlanetEnergyParams} p
 * @param {number} required
 * @returns {number}
 */
function satellitesForEnergy(p, required) {
	/** @param {number} n */
	const reaches = (n) => planetEnergy({ ...p, satellites: p.satellites + n }).total >= required;
	if (reaches(0)) {
		return 0;
	}
	const perSatellite = satelliteEnergyYield(p);
	if (perSatellite <= 0) {
		return Infinity;
	}
	// The unrounded yield lands within a satellite or two of the answer; the
	// rounding of the individual rows decides which side
	let n = Math.max(Math.ceil((required - planetEnergy(p).total) / perSatellite), 1);
	// Each step must actually move n. Around 2^53 and beyond, ±1 falls below
	// the float's ulp: the walk would never terminate, and no higher count
	// could move the rounded total either - that many satellites is out of
	// reach, like the zero-yield case above.
	while (n > 1 && reaches(n - 1)) {
		if (n - 1 === n) {
			return Infinity;
		}
		n--;
	}
	while (!reaches(n)) {
		if (n + 1 === n) {
			return Infinity;
		}
		n++;
	}
	return n;
}
