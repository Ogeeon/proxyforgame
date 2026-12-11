// ============================================================================
// ORCHESTRATOR — owns all state, wires events, delegates to layers
// ============================================================================

const options = {
    defConstraints: {
        min: -Infinity,
        max: Infinity,
        def: 0,
        allowFloat: false,
        allowNegative: false
    },
    prm: {
        effectsOn: false,
        raceLevel1: 0,
        raceLevel2: 0,
        raceLevel3: 0,
        raceLevel4: 0,
        ampMetropolis: 0,
        ampHpt: 0,
        ampCmp: 0,
        robotFactoryLevel: 0,
        naniteFactoryLevel: 0,
        universeSpeed: 1,
        ionTechLevel: 0,
        hyperTechLevel: 0,
        playerClass: 0,
        fullNumbers: false,
        tabsState: "",
        capIncrSC: 0,
        capIncrLC: 0,
        megalithLvl: 0,
        mineralResCntrLvl: 0,
        resCentreLvl: 0,
        runeTechLvl: 0,
        rbtResCentreLvl: 0,
        vortexChamberLvl: 0,
        researchCostReduction: 0,
        researchTimeReduction: 0,
        rates: [1, 1.5, 3],
        race: 1,

        validate: function (field, value) {
            switch (field) {
                case 'robotFactoryLevel':     return validateNumber(Number.parseFloat(value), 0, 100, 0);
                case 'naniteFactoryLevel':    return validateNumber(Number.parseFloat(value), 0, 100, 0);
                case 'universeSpeed':         return validateNumber(Number.parseFloat(value), 1, 10,  1);
                case 'ionTechLevel':          return validateNumber(Number.parseFloat(value), 0, 50,  0);
                case 'hyperTechLevel':        return validateNumber(Number.parseFloat(value), 0, 50,  0);
                case 'playerClass':           return validateNumber(Number.parseFloat(value), 0, 2,   0);
                case 'raceLevel1': case 'raceLevel2': case 'raceLevel3': case 'raceLevel4':
                    return Math.trunc(validateNumber(Number.parseFloat(value), 0, 100, 0));
                case 'ampMetropolis': case 'ampHpt': case 'ampCmp':
                    return Math.trunc(validateNumber(Number.parseFloat(value), 0, 10000, 0));
                case 'effectsOn': return value === 'true';
                case 'fullNumbers':           return value === 'true';
                case 'capIncrSC':             return validateNumber(Number.parseFloat(value), 0, Infinity, 0);
                case 'capIncrLC':             return validateNumber(Number.parseFloat(value), 0, Infinity, 0);
                case 'megalithLvl':           return validateNumber(Number.parseFloat(value), 0, 100, 0);
                case 'mineralResCntrLvl':     return validateNumber(Number.parseFloat(value), 0, 100, 0);
                case 'resCentreLvl':          return validateNumber(Number.parseFloat(value), 0, 100, 0);
                case 'runeTechLvl':           return validateNumber(Number.parseFloat(value), 0, 100, 0);
                case 'rbtResCentreLvl':       return validateNumber(Number.parseFloat(value), 0, 100, 0);
                case 'vortexChamberLvl':      return validateNumber(Number.parseFloat(value), 0, 100, 0);
                case 'researchCostReduction': return validateNumber(Number.parseFloat(value), 0, 50,  0);
                case 'researchTimeReduction': return validateNumber(Number.parseFloat(value), 0, 99,  0);
                case 'rates':                 return validateNumber(Number.parseFloat(value), 0.1, 100, 1);
                case 'race':                  return validateNumber(Number.parseFloat(value), 1, 4, 1);
                default: return value;
            }
        }
    },

    load: function () {
        try {
            loadFromCookie('options_lfcosts', options.prm);
        } catch (e) {
            showAlertModal(String(e), getOptionValue('dialogOk', 'OK'));
        }
    },

    save: function () {
        saveToCookie('options_lfcosts', options.prm);
    },

    techData: {},
    /** @type {Record<string, Record<string, [number, number|null]>>} */
    lfEffects: {},
    /** @type {Record<string, string>} */
    effectsText: {},
    /** @type {Record<string, string>} */
    effectsCategories: {},

    /** @type {Record<string, string>} Captions of the report's columns and rows, filled in by the template. */
    reportText: {},
};

class LfCostsOrchestrator {
    constructor(opts) {
        this.opts       = opts;          // the global options object (TPL writes into it)
        this.calculator = new LfCalculator(opts.techCosts);
        this.collector  = new LfDataCollector();
        this.renderer   = new LfRenderer(opts);
        this.techData   = opts.techData; // shared reference — keeps cookie save working
    }

    // -------------------------------------------------------------------------
    // init — replaces initializeLfCostsCalculator body
    // -------------------------------------------------------------------------

    init() {
        // Tab-state persistence. addEvent skips a strip the template did not
        // render instead of throwing, so the inner strips need no check of
        // their own.
        addEvent('#mainTabs', BS_EVENT.tabShown, () => this.storeTabsState());
        addEvent('#innerTabs0', BS_EVENT.tabShown, () => this.storeTabsState());
        addEvent('#innerTabs1', BS_EVENT.tabShown, () => this.storeTabsState());

        this.opts.load();
        this._restoreInputsFromPrm();

        // Level inputs of the building tables (outer tabs 0 and 1, inner tab 1 only).
        // The available-resource fields of the same tables are bound further down.
        [0, 1].forEach(outer => {
            document.querySelectorAll(`#table-${outer}-1 input[type=text].level-input`).forEach(inp => {
                inp.addEventListener('input', () => {
                    validateInputNumber({ currentTarget: inp });
                    this.handleRowChange(inp);
                });
                // Min/max clamping belongs on blur only — never while the value is being typed
                inp.addEventListener('blur', () => {
                    validateInputNumberOnBlurNative({ currentTarget: inp });
                    this.handleRowChange(inp);
                });
            });
            // Delegated listeners for dynamically added research rows
            const resTbl = document.getElementById(`table-${outer}-2`);
            if (resTbl) {
                const isLevelInput = (el) => el.tagName === 'INPUT' && el.type === 'text'
                    && el.classList.contains('level-input');
                resTbl.addEventListener('input', (e) => {
                    if (isLevelInput(e.target)) {
                        validateInputNumber({ currentTarget: e.target });
                        this.handleRowChange(e.target);
                    }
                });
                // 'blur' does not bubble, so the delegated clamping hangs on 'focusout'
                resTbl.addEventListener('focusout', (e) => {
                    if (isLevelInput(e.target)) {
                        validateInputNumberOnBlurNative({ currentTarget: e.target });
                        this.handleRowChange(e.target);
                    }
                });
                resTbl.addEventListener('click', (e) => {
                    const btn = /** @type {HTMLElement} */ (e.target).closest('.research-remove-btn');
                    if (btn) {
                        const row = btn.closest('tr');
                        this.removeResearchRow(row, outer);
                    }
                });
            }
        });

        // Tab 3 inputs
        document.querySelectorAll('#tab-2 input[type=text]').forEach(inp => {
            inp.addEventListener('input', () => {
                validateInputNumber({ currentTarget: inp });
                this.updateTab3();
            });
            inp.addEventListener('blur', () => {
                validateInputNumberOnBlurNative({ currentTarget: inp });
                this.updateTab3();
            });
        });

        // General settings
        document.querySelectorAll('#general-settings input[type=text]').forEach(inp => {
            inp.addEventListener('input', () => {
                validateInputNumber({ currentTarget: inp });
                this.handleParamChange();
            });
            inp.addEventListener('blur', () => {
                validateInputNumberOnBlurNative({ currentTarget: inp });
                this.handleParamChange();
            });
        });
        document.querySelectorAll('#general-settings select').forEach(sel => {
            sel.addEventListener('keyup', () => this.handleParamChange());
            sel.addEventListener('change', () => this.handleParamChange());
        });
        document.querySelectorAll('#general-settings input[type=radio]').forEach(r =>
            r.addEventListener('click', () => this.handleParamChange()));
        // Cast for the dataset lookup: querySelectorAll is typed as Element,
        // which carries no dataset, and the tab index lives in a data attribute.
        const raceDropdowns = /** @type {NodeListOf<HTMLElement>} */ (
            document.querySelectorAll('.research-race-dropdown'));
        raceDropdowns.forEach(sel => {
            sel.addEventListener('change', () => {
                this._populateResearchDropdown(Number(sel.dataset.tab));
            });
        });
        const addResearchButtons = /** @type {NodeListOf<HTMLElement>} */ (
            document.querySelectorAll('.research-add-btn'));
        addResearchButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                this.addResearchRow(Number(btn.dataset.tab));
            });
        });
        addEvent('#lf-effects-toggle', 'change', () => this.handleParamChange());
        addEvent('#full-numbers', 'click', () => this.handleParamChange());
        addEvent('#reset', 'click', () => this.resetParams());
        addEvent('#tech-types-select', 'change', () => {
            this.updateTab3();
            this.rangeTechChanged();
        });
        addEvent('#race-selector', 'change', () => this.handleRaceChange());

        // Available-resource inputs — spread across all tabs
        for (let outer = 0; outer < 3; outer++) {
            for (let inner = 1; inner < 3; inner++) {
                ['metal', 'crystal', 'deut'].forEach(res => {
                    const el = document.getElementById(`${res}-available-${outer}-${inner}`);
                    if (el) {
                        el.addEventListener('input', () => {
                            validateInputNumber({ currentTarget: el });
                            this.handleResourceInput(el);
                        });
                        el.addEventListener('blur', () => {
                            validateInputNumberOnBlurNative({ currentTarget: el });
                            this.handleResourceInput(el);
                        });
                    }
                });
            }
        }

        this._setInputConstraints();

        let theme = { value: 'light', validate: function (key, val) { return val; } };
        loadFromCookie('theme', theme);
        toggleLightBS(theme.value === 'light');
        const cbLight = inputEl('#cb-light-theme');
        if (cbLight) cbLight.addEventListener('click', () => { toggleLightBS(cbLight.checked); });

        this.restoreTabsState();
        this._populateResearchDropdown(0);
        this._populateResearchDropdown(1);
        this.renderer.renderHideNShow(Number(selectEl('#race-selector').value));
        this.updateTotals();
        this.updateTab3();
    }

    // -------------------------------------------------------------------------
    // handleRowChange — replaces updateRow (called via eval with this=input)
    // -------------------------------------------------------------------------

    /** [levelFrom, levelTo] for a row: buildings give both fields; other techs infer levelFrom = levelTo - 1. */
    _readLevelRange(row, outerTab) {
        if (outerTab === 1) {
            return [getInputNumber(row.children[2].children[0]), getInputNumber(row.children[3].children[0])];
        }
        const levelTo = getInputNumber(row.children[2].children[0]);
        return [levelTo === 0 ? 0 : levelTo - 1, levelTo];
    }

    /** Zeroes out a row's cost/time columns when the requested change is a no-op or invalid. */
    _clearRowDisplay(row, outerTab) {
        const fdc = outerTab === 1 ? 4 : 3;
        row.children[fdc    ].innerHTML = '0';
        row.children[fdc + 1].innerHTML = '0';
        row.children[fdc + 2].innerHTML = '0';
        row.children[fdc + 3].innerHTML = '0';
        row.children[fdc + 4].innerHTML = '00:00:00';
        row.children[fdc + 5].innerHTML = '0';
        if (outerTab === 0) row.children[fdc + 6].innerHTML = '0';
    }

    handleRowChange(inputEl) {
        const row = inputEl.parentNode.parentNode;
        const techID = Number(row.children[0].innerHTML);
        // Delegated listener also fires on footer rows (marker cells 'ra', 'gt'), where techID is NaN
        if (Number.isNaN(techID) || techID <= 0) return;

        const tblID = row.parentNode.parentNode.id;
        const parts = tblID.split(/-/);
        if (parts.length < 3) return;

        const outerTab = Number(parts[1]);
        const innerTab = Number(parts[2]);
        const rowKey   = techID + '-' + outerTab + '-' + innerTab;

        const [levelFrom, levelTo] = this._readLevelRange(row, outerTab);

        const params      = this.collector.collectParams();
        const rsrCostRdc  = this.calculator.computeRsrCostRdc(params);
        const ionTechLevel = (levelTo > levelFrom) ? 0 : params.ionTechLevel;
        const bldCostRdc  = this.calculator.computeBldCostRdc(techID, params.race, params.megalithLvl, params.mineralResCntrLvl);

        // Buildings can be demolished; for every other tech the new level must be strictly above the old one
        const isBuilding = techID % 1000 < 100;
        if (!(levelTo > levelFrom || isBuilding) || levelTo < 0) {
            this._clearRowDisplay(row, outerTab);
            this.techData[rowKey] = null;
            this.updateTotals();
            return;
        }

        const result = this.calculator.calculate(techID, levelFrom, levelTo, ionTechLevel, rsrCostRdc, bldCostRdc, params);
        if (result.time > 0) {
            this.renderer.renderRow(row, outerTab, techID, result);
            this.techData[rowKey] = [result.metal, result.crystal, result.deut, result.energy, result.time, result.points];
        } else {
            this.renderer.clearRow(row, outerTab);
            this.techData[rowKey] = null;
        }

        this.updateTotals();
    }

    // -------------------------------------------------------------------------
    // handleParamChange — replaces updateParams
    // -------------------------------------------------------------------------

    handleParamChange() {
        const params = this.collector.collectParams();
        // Write back to opts.prm so cookie save picks up latest values
        Object.assign(this.opts.prm, params);

        const techTypes   = new Set([1, 2]);
        const needUpd     = { 0: false, 1: false };
        const rsrCostRdc  = this.calculator.computeRsrCostRdc(params);
        const ionTechLevel = params.ionTechLevel;

        Object.entries(this.techData).forEach(([key, value]) => {
            if (value == null) return;
            const keyParts = key.split(/-/);
            if (!techTypes.has(Number.parseInt(keyParts[2], 10))) return;

            const outerTab = Number.parseInt(keyParts[1], 10);
            const innerTab = Number.parseInt(keyParts[2], 10);
            const rows     = getTableRows(`#table-${outerTab}-${innerTab}`);

            for (let idx = 1; idx < rows.length; idx++) {
                const rowID = rows[idx].children[0].innerHTML;
                if (rowID !== keyParts[0]) continue;

                let levelFrom, levelTo;
                if (outerTab === 1) {
                    levelFrom = getInputNumber(rows[idx].children[2].children[0]);
                    levelTo   = getInputNumber(rows[idx].children[3].children[0]);
                } else {
                    levelTo   = getInputNumber(rows[idx].children[2].children[0]);
                    levelFrom = levelTo === 0 ? 0 : levelTo - 1;
                }

                const techID     = Number(rowID);
                const bldCostRdc = this.calculator.computeBldCostRdc(techID, params.race, params.megalithLvl, params.mineralResCntrLvl);
                const result     = this.calculator.calculate(techID, levelFrom, levelTo, ionTechLevel, rsrCostRdc, bldCostRdc, params);

                if (result.time > 0) {
                    this.techData[key][0] = result.metal;
                    this.techData[key][1] = result.crystal;
                    this.techData[key][2] = result.deut;
                    this.techData[key][3] = result.energy;
                    this.techData[key][4] = result.time;
                    this.techData[key][5] = result.points;
                    this.renderer.renderRow(rows[idx], outerTab, techID, result);
                } else {
                    this.renderer.clearRow(rows[idx], outerTab);
                    this.techData[key] = null;
                }
                needUpd[outerTab] = true;
            }
        });

        this.updateTotals(needUpd);
        this.updateTab3();
    }

    // -------------------------------------------------------------------------
    // updateTotals — replaces updateTotals
    // -------------------------------------------------------------------------

    updateTotals(needUpd) {
        const params = this.collector.collectParams();
        Object.assign(this.opts.prm, params);

        for (let outer = 0; outer < 2; outer++) {
            if (needUpd?.[outer] === false) continue;

            const innerNums  = [1, 2];
            const grandTotals = { metal: 0, crystal: 0, deut: 0, time: 0, points: 0 };

            for (const inner of innerNums) {
                const rows   = getTableRows(`#table-${outer}-${inner}`);
                const totals = { metal: 0, crystal: 0, deut: 0, time: 0, points: 0 };

                for (let row = 1; row < rows.length - FOOTER_ROWS; row++) {
                    const techID = rows[row].children[0].innerHTML;
                    const rowKey = techID + '-' + outer + '-' + inner;
                    const cached = this.techData[rowKey];
                    if (cached && rows[row].style.display !== 'none') {
                        totals.metal   += cached[0];
                        totals.crystal += cached[1];
                        totals.deut    += cached[2];
                        totals.time    += cached[4];
                        totals.points  += cached[5];
                    }
                }

                this.renderer.renderSubtotals(outer, inner, totals);

                grandTotals.metal   += totals.metal;
                grandTotals.crystal += totals.crystal;
                grandTotals.deut    += totals.deut;
                grandTotals.time    += totals.time;
                grandTotals.points  += totals.points;
            }

            // Grand totals are the same for both inner tabs, but available resources differ
            for (const inner of innerNums) {
                const availRes = this.collector.collectAvailableResources(outer, inner);
                const totalRes = Math.max(0, grandTotals.metal - availRes.metal)
                               + Math.max(0, grandTotals.crystal - availRes.crystal)
                               + Math.max(0, grandTotals.deut - availRes.deut);
                const { needSC, needLC } = this.calculator.calculateShipCount(totalRes, params);
                this.renderer.renderGrandTotals(outer, inner, grandTotals, availRes, needSC, needLC);
            }
        }

        this.updateEffects();
        this.opts.save();
        attachTooltips(document, { refresh: true });
    }

    // -------------------------------------------------------------------------
    // updateTab3 — replaces updateOneMultTab
    // -------------------------------------------------------------------------

    updateTab3() {
        const params = this.collector.collectParams();
        Object.assign(this.opts.prm, params);

        const { techID, levelFrom, levelTo } = this.collector.collectTab3Request();
        const tbl = document.getElementById('commons-table');

        if (techID == 0) {
            this.renderer.renderTab3Empty(tbl);
            this.updateEffects();
            attachTooltips(document, { refresh: true });
            return;
        }

        // Capture focused resource input before DOM rebuild
        const inputs = ['metal', 'crystal', 'deut'];
        let focusedInputId = null;
        inputs.forEach(input => {
            const el = document.getElementById(`${input}-available-2-1`);
            if (el && el === document.activeElement) focusedInputId = `${input}-available-2-1`;
        });

        const rsrCostRdc  = this.calculator.computeRsrCostRdc(params);
        const ionTechLevel = (levelTo > levelFrom) ? 0 : params.ionTechLevel;
        const bldCostRdc  = this.calculator.computeBldCostRdc(techID, params.race, params.megalithLvl, params.mineralResCntrLvl);

        const rowResults = [];
        const totals = { metal: 0, crystal: 0, deut: 0, time: 0, points: 0 };

        for (let i = levelFrom; i < levelTo; i++) {
            const result = this.calculator.calculate(techID, i, i + 1, ionTechLevel, rsrCostRdc, bldCostRdc, params);
            rowResults.push({ level: i + 1, result });
            totals.metal   += result.metal;
            totals.crystal += result.crystal;
            totals.deut    += result.deut;
            totals.time    += result.time;
            totals.points  += result.points;
        }

        this.renderer.renderTab3Rows(tbl, rowResults, focusedInputId);

        const availRes = this.collector.collectAvailableResources(2, 1);
        const totalRes = totals.metal + totals.crystal + totals.deut;
        const { needSC, needLC } = this.calculator.calculateShipCount(totalRes, params);
        this.renderer.renderTab3Totals(tbl, totals, availRes, needSC, needLC);

        this.updateEffects();
        this.opts.save();
        attachTooltips(document, { refresh: true });
    }

    // -------------------------------------------------------------------------
    // handleRaceChange — replaces hideNShowItems
    // -------------------------------------------------------------------------

    handleRaceChange() {
        const race = Number(selectEl('#race-selector').value);
        // Stored with the other settings: the page opens on the race picked last.
        this.opts.prm.race = race;
        this.renderer.renderHideNShow(race);
        this.updateTotals();
        this.updateTab3();
    }

    // -------------------------------------------------------------------------
    // handleResourceInput — replaces spreadValue (called via eval with this=input)
    // -------------------------------------------------------------------------

    handleResourceInput(inputEl) {
        const type  = inputEl.id.match(/metal|crystal|deut/)[0];
        const value = getInputNumber(inputEl);
        for (let outer = 0; outer < 3; outer++) {
            for (let inner = 1; inner < 3; inner++) {
                setNumVal(`#${type}-available-${outer}-${inner}`, value);
            }
        }
        this.handleParamChange();
    }

    // -------------------------------------------------------------------------
    // resetParams — replaces resetParams
    // -------------------------------------------------------------------------

    resetParams() {
        const prm = this.opts.prm;
        prm.effectsOn = false;
        for (const key of ['raceLevel1', 'raceLevel2', 'raceLevel3', 'raceLevel4', 'ampMetropolis', 'ampHpt', 'ampCmp']) prm[key] = 0;
        this._restoreEffectInputs();
        prm.robotFactoryLevel    = 0;
        prm.naniteFactoryLevel   = 0;
        // 1 is the lowest value the universe-speed dropdown offers; 0 would leave
        // the select with no matching option and no speed to calculate with
        prm.universeSpeed        = 1;
        prm.ionTechLevel         = 0;
        prm.hyperTechLevel       = 0;
        prm.playerClass          = 0;
        prm.fullNumbers          = false;
        prm.capIncrSC            = 0;
        prm.capIncrLC            = 0;
        prm.megalithLvl          = 0;
        prm.mineralResCntrLvl    = 0;
        prm.resCentreLvl         = 0;
        prm.runeTechLvl          = 0;
        prm.rbtResCentreLvl      = 0;
        prm.vortexChamberLvl     = 0;
        prm.researchCostReduction = 0;
        prm.researchTimeReduction = 0;
        prm.researchRaceOneLevel = 1;
        prm.researchRaceMultLevel = 1;
        prm.rates = [1, 1.5, 3];

        setVal('#robot-factory-level', prm.robotFactoryLevel);
        setVal('#nanite-factory-level', prm.naniteFactoryLevel);
        setVal('#universe-speed', prm.universeSpeed);
        setVal('#ion-tech-level', prm.ionTechLevel);
        setVal('#hyper-tech-level', prm.hyperTechLevel);
        setNumVal('#sc-capacity-increase', prm.capIncrSC);
        setNumVal('#lc-capacity-increase', prm.capIncrLC);
        setVal('#megalith-level', prm.megalithLvl);
        setVal('#mrc-level', prm.mineralResCntrLvl);
        setVal('#research-centre-level', prm.resCentreLvl);
        setVal('#rune-tech-level', prm.runeTechLvl);
        setVal('#rbt-res-centre-level', prm.rbtResCentreLvl);
        setVal('#vortex-chamber-level', prm.vortexChamberLvl);
        setNumVal('#research-cost-reduction', prm.researchCostReduction);
        setNumVal('#research-time-reduction', prm.researchTimeReduction);
        setNumVal('#exchange-rates-m', prm.rates[0]);
        setNumVal('#exchange-rates-c', prm.rates[1]);
        setNumVal('#exchange-rates-d', prm.rates[2]);

        for (let outer = 0; outer < 2; outer++) {
            const rows = getTableRows(`#table-${outer}-1`);
            for (let row = 1; row < rows.length - FOOTER_ROWS; row++) {
                this.renderer.clearRow(rows[row], outer);
            }
            this._clearResearchRows(outer);
        }
        Object.keys(this.techData).forEach(key => { this.techData[key] = null; });

        setVal('#tech-types-select', 1);
        setVal('#tab2-from-level', 0);
        setVal('#tab2-to-level', 0);
        setChecked(`#class-${prm.playerClass}`, true);
        setChecked('#full-numbers', false);
        this._clearAvailableResourceInputs();

        this.renderer.renderHideNShow(Number(selectEl('#race-selector').value));
        this.updateTotals();
        this.updateTab3();
    }

    // -------------------------------------------------------------------------
    // Tab state persistence
    // -------------------------------------------------------------------------

    storeTabsState() {
        const activeMain   = $('#mainTabs .nav-link.active');
        const activeInner0 = $('#innerTabs0 .nav-link.active');
        const activeInner1 = $('#innerTabs1 .nav-link.active');
        this.opts.prm.tabsState = [
            activeMain   ? activeMain.dataset.bsTarget   : '',
            activeInner0 ? activeInner0.dataset.bsTarget : '',
            activeInner1 ? activeInner1.dataset.bsTarget : ''
        ].join('^');
        this.opts.save();
    }

    restoreTabsState() {
        if (!this.opts.prm.tabsState) return;
        const [t0, t1, t2] = this.opts.prm.tabsState.split('^');
        if (t0) activateTab(document.querySelector(`#mainTabs [data-bs-target="${t0}"]`));
        if (t1) activateTab(document.querySelector(`#innerTabs0 [data-bs-target="${t1}"]`));
        if (t2) activateTab(document.querySelector(`#innerTabs1 [data-bs-target="${t2}"]`));
    }

    // -------------------------------------------------------------------------
    // Private helpers
    // -------------------------------------------------------------------------

    /**
     * Declare the constraints every numeric field is clamped to on blur. A field
     * with no _constrains falls back to options.defConstraints, which has no
     * bounds at all, so it would never be clamped. The bounds mirror the ranges
     * options.prm.validate() applies to the values restored from the cookie.
     * @private
     */
    _setInputConstraints() {
        const set = (id, constrains) => {
            const el = document.getElementById(id);
            if (el) el._constrains = constrains;
        };
        const level   = (max) => ({ min: 0, max, def: 0, allowFloat: false, allowNegative: false });
        const percent = (max) => ({ min: 0, max, def: 0, allowFloat: true,  allowNegative: false });

        // Buildings and researches tabs
        for (const race of [1, 2, 3, 4]) set(`lf-race-level-${race}`, level(100));
        for (const id of ['metropolis-level', 'hpt-level', 'cmp-level']) set(id, level(10000));
        set('robot-factory-level',  level(100));
        set('nanite-factory-level', level(100));
        set('ion-tech-level',       level(50));
        set('hyper-tech-level',     level(50));

        // Lifeforms tab
        set('megalith-level',          level(100));
        set('mrc-level',               level(100));
        set('research-centre-level',   level(100));
        set('rune-tech-level',         level(100));
        set('rbt-res-centre-level',    level(100));
        set('vortex-chamber-level',    level(100));
        set('sc-capacity-increase',    percent(Infinity));
        set('lc-capacity-increase',    percent(Infinity));
        set('research-cost-reduction', percent(50));
        set('research-time-reduction', percent(99));

        // Exchange rates
        set('exchange-rates-m', { min: 0.1, max: 100, def: 1,   allowFloat: true, allowNegative: false });
        set('exchange-rates-c', { min: 0.1, max: 100, def: 1.5, allowFloat: true, allowNegative: false });
        set('exchange-rates-d', { min: 0.1, max: 100, def: 3,   allowFloat: true, allowNegative: false });

        // Tab 3 level range: no upper bound is defined for tech levels, so only
        // the lower one is declared
        set('tab2-from-level', { min: 0, def: 0, allowFloat: false, allowNegative: false });
        set('tab2-to-level',   { min: 0, def: 0, allowFloat: false, allowNegative: false });

        // Available-resource inputs, spread across all tabs
        for (let outer = 0; outer < 3; outer++) {
            for (let inner = 1; inner < 3; inner++) {
                ['metal', 'crystal', 'deut'].forEach(res => set(`${res}-available-${outer}-${inner}`,
                    { min: 0, def: 0, allowFloat: false, allowNegative: false }));
            }
        }

        // Level inputs of the statically rendered building rows
        [0, 1].forEach(outer => this._setLevelInputConstraints(document.getElementById(`table-${outer}-1`)));
    }

    /**
     * Apply the level-input constraints to every level field inside `root`.
     * Research rows are built at run time, so they need this after insertion.
     * @private
     */
    _setLevelInputConstraints(root) {
        if (!root) return;
        root.querySelectorAll('input[type=text].level-input').forEach(el => {
            el._constrains = { min: 0, def: 0, allowFloat: false, allowNegative: false };
        });
    }

    /** The form on load: the stored settings, and the range tab and the full-numbers switch. */
    _restoreInputsFromPrm() {
        this.restoreFromState();
        setVal('#tech-types-select', 1);
        setVal('#tab2-from-level', 0);
        setVal('#tab2-to-level', 0);
        setChecked('#full-numbers', this.opts.prm.fullNumbers);
    }

    /**
     * Show the settings a player profile can own - the ones kept in opts.prm -
     * in the form. The tables, the range tab and the full-numbers switch are
     * the calculator's own and stay as they are.
     */
    restoreFromState() {
        const prm = this.opts.prm;
        this._restoreEffectInputs();
        setVal('#race-selector', Number(prm.race) || 1);
        setVal('#robot-factory-level', prm.robotFactoryLevel);
        setVal('#nanite-factory-level', prm.naniteFactoryLevel);
        setVal('#universe-speed', prm.universeSpeed);
        setVal('#ion-tech-level', prm.ionTechLevel);
        setVal('#hyper-tech-level', prm.hyperTechLevel);
        setChecked(`#class-${prm.playerClass}`, true);
        setNumVal('#sc-capacity-increase', prm.capIncrSC);
        setNumVal('#lc-capacity-increase', prm.capIncrLC);
        setVal('#megalith-level', prm.megalithLvl);
        setVal('#mrc-level', prm.mineralResCntrLvl);
        setVal('#research-centre-level', prm.resCentreLvl);
        setVal('#rune-tech-level', prm.runeTechLvl);
        setVal('#rbt-res-centre-level', prm.rbtResCentreLvl);
        setVal('#vortex-chamber-level', prm.vortexChamberLvl);
        setNumVal('#research-cost-reduction', prm.researchCostReduction);
        setNumVal('#research-time-reduction', prm.researchTimeReduction);
        setNumVal('#exchange-rates-m', prm.rates[0]);
        setNumVal('#exchange-rates-c', prm.rates[1]);
        setNumVal('#exchange-rates-d', prm.rates[2]);
    }

    /**
     * Another technology was picked on the range tab and the tab recalculated.
     * A hook for lfcosts-profile.js, which fills in the planet's level there.
     */
    rangeTechChanged() {
        // Nothing to do without a profile binding.
    }

    /** Recalculate every table after the form was filled from outside. */
    recalc() {
        this.renderer.renderHideNShow(Number(getVal('#race-selector')));
        this.handleParamChange();
    }

    _restoreEffectInputs() {
        setChecked('#lf-effects-toggle', this.opts.prm.effectsOn);
        // Four permanent fields; a race switch never rewrites them (the badge and the
        // muting are applied by the renderer in renderHideNShow).
        for (const race of [1, 2, 3, 4]) setVal(`#lf-race-level-${race}`, this.opts.prm[`raceLevel${race}`]);
        setVal('#metropolis-level', this.opts.prm.ampMetropolis);
        setVal('#hpt-level', this.opts.prm.ampHpt);
        setVal('#cmp-level', this.opts.prm.ampCmp);
    }

    updateEffects() {
        const params = this.collector.collectParams();
        const amp = computeLfAmp(params.race, params[`raceLevel${params.race}`], {
            metropolis: params.ampMetropolis, hpt: params.ampHpt, cmp: params.ampCmp,
        });
        this.renderer.renderEffects(params.effectsOn, amp, [0, 1, 2].map(tab => this.collector.collectEffectRows(tab)));
    }

    _clearAvailableResourceInputs() {
        for (let outer = 0; outer < 3; outer++) {
            for (let inner = 1; inner < 3; inner++) {
                ['metal', 'crystal', 'deut'].forEach(res => {
                    const el = inputEl(`#${res}-available-${outer}-${inner}`);
                    if (el) el.value = '0';
                });
            }
        }
    }

    _populateResearchDropdown(outerTab) {
        const raceDD = selectEl(`#research-race-dd-${outerTab}`);
        const resDD  = selectEl(`#research-select-${outerTab}`);
        if (!raceDD || !resDD) return;
        const race = Number(raceDD.value);
        resDD.innerHTML = '';
        (this.opts.researchList || []).filter(r => r.race === race).forEach(r => {
            const opt = document.createElement('option');
            opt.value = r.id;
            opt.textContent = r.name;
            resDD.appendChild(opt);
        });
    }

    addResearchRow(outerTab) {
        const resDD = selectEl(`#research-select-${outerTab}`);
        if (!resDD?.value) return;
        const techID   = Number(resDD.value);
        const techName = resDD.options[resDD.selectedIndex].text;

        const rows = getTableRows(`#table-${outerTab}-2`);
        for (let i = 1; i < rows.length - FOOTER_ROWS; i++) {
            if (Number(rows[i].children[0].innerHTML) === techID) return;
        }

        const dataRowCount = rows.length - FOOTER_ROWS - 1;
        const rowClass = dataRowCount % 2 === 0 ? 'odd' : 'even';
        const removeBtn = `<button class="btn btn-sm btn-outline-danger research-remove-btn ms-1" style="padding:1px 5px;line-height:1;">&times;</button>`;

        // The locale slug names the row in a calculation-error report.
        const slug = (this.opts.researchList || []).find(r => r.id === techID)?.key ?? String(techID);
        let rowHtml = `<tr class="${rowClass}" data-report-key="${slug}"><td style="display:none;">${techID}</td>`;
        // pfg-sticky: the name stays in view while a phone scrolls the row (docs/patterns.md).
        rowHtml += `<td class="min pfg-sticky">${techName}${removeBtn}</td>`;
        if (outerTab === 1) {
            rowHtml += `<td align="center"><input type="text" class="form-control form-control-sm level-input ui-input-margin" value="0"/></td>`;
            rowHtml += `<td align="center"><input type="text" class="form-control form-control-sm level-input ui-input-margin" value="0"/></td>`;
        } else {
            rowHtml += `<td align="center"><input type="text" class="form-control form-control-sm level-input ui-input-margin" value="0"/></td>`;
        }
        const numDataCells = outerTab === 0 ? 7 : 6;
        const timeOffset   = 4;
        for (let c = 0; c < numDataCells; c++) {
            rowHtml += `<td align="center">${c === timeOffset ? '00:00:00' : '0'}</td>`;
        }
        rowHtml += '<td class="lf-effect-cell text-center"></td></tr>';

        rows[rows.length - FOOTER_ROWS].insertAdjacentHTML('beforebegin', rowHtml);
        this._setLevelInputConstraints(document.getElementById(`table-${outerTab}-2`));
        this.updateTotals();
    }

    removeResearchRow(row, outerTab) {
        const techID = Number(row.children[0].innerHTML);
        const rowKey = `${techID}-${outerTab}-2`;
        this.techData[rowKey] = null;
        row.remove();
        this.updateTotals();
    }

    _clearResearchRows(outerTab) {
        const rows = getTableRows(`#table-${outerTab}-2`);
        for (let i = rows.length - FOOTER_ROWS - 1; i >= 1; i--) {
            rows[i].remove();
        }
    }
}

/** @type {?LfCostsOrchestrator} Set once the page is wired; the profile binding drives it. */
let lfCostsApp = null;

function initializeLfCostsCalculator() {
    lfCostsApp = new LfCostsOrchestrator(options);
    lfCostsApp.init();
}
window.initializeLfCostsCalculator = initializeLfCostsCalculator;
