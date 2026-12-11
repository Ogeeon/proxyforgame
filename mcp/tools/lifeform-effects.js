'use strict';

const { loadBrowserScripts, readWwwJson } = require('../lib/browser-scripts');
const { ToolError } = require('../lib/protocol');
const common = require('./common');
const { computeLfAmp, lfResearchEffects } = loadBrowserScripts(
    ['ogame/calc/js/lfcosts-core.js'], ['computeLfAmp', 'lfResearchEffects']);
const EFFECTS = readWwwJson('ogame/calc/data/lf-research-effects.json');
const TECHS = readWwwJson('ogame/calc/data/lf-techs.json');
const NAMES = common.englishNames('lfcosts');
const IDS = new Map(Object.entries(TECHS).filter(([, row]) => row[1] === 2).map(([id, row]) => [row[0], Number(id)]));
const RACES = { humans: 1, rocktal: 2, mechas: 3, kaelesh: 4 };
const level = { type: 'integer', minimum: 0, maximum: 10000 };

/** @returns {import('../lib/protocol').Tool} */
function createLifeformEffectsTool() {
    return {
        name: 'ogame_lifeform_effects',
        title: 'OGame life form research effects',
        description: 'One source planet’s account-wide research contribution, raw and amplified. '
            + 'Rows accept research IDs, keys or English names; levels default to 0 and to-level to from-level. '
            + 'Astrophysics includes general research reductions. Caps after amplification and the shared 99% pool '
            + 'are assumptions awaiting in-game verification. Row contributions are uncapped.',
        inputSchema: {
            type: 'object', additionalProperties: false,
            properties: {
                planetRace: { type: 'string', enum: Object.keys(RACES), default: 'humans' },
                raceLevel: { type: 'integer', minimum: 0, maximum: 100, default: 0 },
                ampBldLevels: { type: 'object', additionalProperties: false, default: {}, properties: {
                    metropolis: { ...level, default: 0 }, hpt: { ...level, default: 0 }, cmp: { ...level, default: 0 },
                } },
                rows: { type: 'array', default: [], maxItems: 72, items: {
                    type: 'object', additionalProperties: false,
                    properties: {
                        id: { description: 'Research ID, key or English name.' },
                        level: { ...level, description: 'Alias for levelFrom; do not combine them.' },
                        levelFrom: level, levelTo: level,
                    }, required: ['id'],
                } },
            },
        },
        openWorld: false,
        async run(args) {
            const rows = args.rows.map(row => {
                if (row.level !== undefined && row.levelFrom !== undefined) throw new ToolError('Use level or levelFrom, not both.');
                if (!(typeof row.id === 'string' || (typeof row.id === 'number' && Number.isInteger(row.id)))) {
                    throw new ToolError('id must be a research ID, key or English name.');
                }
                let id = Number(row.id);
                if (!Object.hasOwn(EFFECTS, id)) {
                    const key = common.resolveKey(String(row.id), IDS.keys(), NAMES, 'id');
                    id = IDS.get(key) ?? 0;
                }
                if (!Object.hasOwn(EFFECTS, id)) throw new ToolError('Expected a life form research.');
                const levelFrom = row.levelFrom ?? row.level ?? 0;
                return { id, levelFrom, levelTo: row.levelTo ?? levelFrom };
            });
            const amp = computeLfAmp(RACES[args.planetRace], args.raceLevel, args.ampBldLevels);
            return { amplifier: 1 + amp, ...lfResearchEffects(rows, amp, EFFECTS) };
        },
    };
}

module.exports = { createLifeformEffectsTool };
