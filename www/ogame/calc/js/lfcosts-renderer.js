// ============================================================================
// RENDERER — DOM writes only
// ============================================================================

/**
 * Column layout reference (children indices, 0-based):
 *
 * outer=0 data rows:  [hidden, name, levelInput, M, C, D, time, pts, DM]
 *   firstDataCol = 3 → children[3..8]
 *
 * outer=1 data rows:  [hidden, name, fromInput, toInput, M, C, D, time, pts]
 *   firstDataCol = 4 → children[4..8]
 *
 * Subtotals row uses colspan to absorb one column into the label,
 * keeping the data at the same children indices as in data rows.
 *
 * Grand-totals / needed / transport rows use colspan on the label
 * to shift data left by one: children[2]=M, [3]=C, [4]=D, [5]=time, [6]=pts.
 */
// The result columns of every table, in display order, as the calculation-
// error report names them: a cell is marked data-report-cell="<row>.<column>",
// e.g. "lf-high-performance-transformer.metal" or "grand-total.time", and
// lfDescribeCell() turns that into a caption.
const LF_REPORT_COLUMNS = ['metal', 'crystal', 'deuterium', 'msu', 'time', 'points', 'dm'];
const LF_REPORT_TRANSPORTS = ['sc', 'lc'];

/**
 * Marks `count` consecutive result cells of a row for the report dialog.
 * @param {Element|undefined} row
 * @param {number} firstCol - index of the row's first marked cell
 * @param {string|undefined} rowKey - the row's name; nothing is marked without one
 * @param {number} count
 * @param {string[]} [columns]
 */
function markLfReportCells(row, firstCol, rowKey, count, columns = LF_REPORT_COLUMNS) {
    if (!row || !rowKey) {
        return;
    }
    for (let i = 0; i < count; i++) {
        const cell = row.children[firstCol + i];
        if (cell instanceof HTMLElement) {
            cell.dataset.reportCell = `${rowKey}.${columns[i]}`;
        }
    }
}

class LfRenderer {
    constructor(opts) {
        this.opts = opts;
    }

    // -------------------------------------------------------------------------
    // Row-level rendering
    // -------------------------------------------------------------------------

    /**
     * Write calculation result into a data row.
     * result = { metal, crystal, deut, energy, time, points }
     */
    renderRow(row, outerTab, techID, result) {
        const fdc = outerTab === 1 ? 4 : 3; // firstDataCol
        row.children[fdc    ].innerHTML = this._fmt(result.metal);
        row.children[fdc + 1].innerHTML = this._fmt(result.crystal);
        row.children[fdc + 2].innerHTML = this._fmt(result.deut);
        row.children[fdc + 3].innerHTML = this._fmt(this._msu(result));
        row.children[fdc + 4].innerHTML = this._fmtTime(result.time);
        row.children[fdc + 5].innerHTML = this._fmt(result.points);
        if (outerTab === 0) {
            row.children[fdc + 6].innerHTML = this._fmt(getHalvingCost(techID, result.time));
        }
        markLfReportCells(row, fdc, row.dataset.reportKey, outerTab === 0 ? 7 : 6);
        if (ENERGY_TECH_IDS.has(techID)) {
            this.renderEnergyTooltip(row, result.energy);
        }
    }

    /**
     * Zero out a data row's result cells. The level inputs are what the player
     * (or a profile) entered and survive the row showing no result: a row whose
     * "to" equals its "from" builds nothing, but its fields hold their levels.
     */
    clearRow(row, outerTab) {
        const fdc = outerTab === 1 ? 4 : 3;
        const numCells = outerTab === 0 ? 7 : 6;
        for (let cell = fdc; cell < fdc + numCells; cell++) {
            row.children[cell].innerHTML = (cell === fdc + 4) ? '00:00:00' : '0';
        }
        const techID = Number(row.children[0].innerHTML);
        if (ENERGY_TECH_IDS.has(techID)) this.renderEnergyTooltip(row, 0);
    }

    /** Back to an untouched row: the level inputs that clearRow leaves alone. */
    clearRowInputs(row, outerTab) {
        row.children[2].children[0].value = 0;
        if (outerTab === 1) row.children[3].children[0].value = 0;
    }

    renderEnergyTooltip(row, energyCost) {
        const hintEl = row.children[1].querySelector('.energy-cost-hint');
        setTooltipText(hintEl, this.opts.energyCostToBuildLabel + ': ' + this._fmt(energyCost));
    }

    // -------------------------------------------------------------------------
    // Subtotals (per inner tab)
    // -------------------------------------------------------------------------

    /**
     * Write the subtotals row for one inner tab.
     * totals = { metal, crystal, deut, time, points }
     */
    renderSubtotals(outerTab, innerTab, totals) {
        const rows = getTableRows(`#table-${outerTab}-${innerTab}`);
        const row = rows[rows.length - FOOTER_ROWS];
        row.children[2].innerHTML = '';
        row.children[3].innerHTML = '<b>' + this._fmt(totals.metal)   + '</b>';
        row.children[4].innerHTML = '<b>' + this._fmt(totals.crystal) + '</b>';
        row.children[5].innerHTML = '<b>' + this._fmt(totals.deut)    + '</b>';
        row.children[6].innerHTML = '<b>' + this._fmt(this._msu(totals)) + '</b>';
        row.children[7].innerHTML = '<b>' + this._fmtTime(totals.time) + '</b>';
        row.children[8].innerHTML = '<b>' + this._fmt(totals.points)  + '</b>';
        markLfReportCells(row, 3, 'total', 6);
    }

    // -------------------------------------------------------------------------
    // Grand totals (shown in every inner tab of an outer tab)
    // -------------------------------------------------------------------------

    /**
     * Write grand-total, needed-resource, and transport rows for one inner tab.
     * grandTotals = { metal, crystal, deut, time, points }
     * availRes    = { metal, crystal, deut }
     * needSC, needLC = already-computed ship counts (integers)
     */
    renderGrandTotals(outerTab, innerTab, grandTotals, availRes, needSC, needLC) {
        const rows = getTableRows(`#table-${outerTab}-${innerTab}`);
        const gtRow = rows.at(-4);

        gtRow.children[2].innerHTML = '<b>' + this._fmt(grandTotals.metal)   + '</b>';
        gtRow.children[3].innerHTML = '<b>' + this._fmt(grandTotals.crystal) + '</b>';
        gtRow.children[4].innerHTML = '<b>' + this._fmt(grandTotals.deut)    + '</b>';
        gtRow.children[5].innerHTML = '<b>' + this._fmt(this._msu(grandTotals)) + '</b>';
        gtRow.children[6].innerHTML = '<b>' + this._fmtTime(grandTotals.time) + '</b>';
        gtRow.children[7].innerHTML = '<b>' + this._fmt(grandTotals.points)  + '</b>';
        if (outerTab === 0) gtRow.children[8].innerHTML = '<b>0</b>';
        markLfReportCells(gtRow, 2, 'grand-total', 6);

        const needMet  = Math.max(0, grandTotals.metal   - availRes.metal);
        const needCrys = Math.max(0, grandTotals.crystal - availRes.crystal);
        const needDeut = Math.max(0, grandTotals.deut    - availRes.deut);
        const needRow  = rows.at(-2);
        needRow.children[2].innerHTML = '<b>' + this._fmt(needMet)  + '</b>';
        needRow.children[3].innerHTML = '<b>' + this._fmt(needCrys) + '</b>';
        needRow.children[4].innerHTML = '<b>' + this._fmt(needDeut) + '</b>';
        markLfReportCells(needRow, 2, 'res-needed', 3);

        const tRow = rows.at(-1);
        this._setCellHtml(tRow.children[2], numToLocal(needSC) + ' <abbr data-bs-toggle="tooltip" title="' + this.opts.scFull + '">' + this.opts.scShort + '</abbr>');
        this._setCellHtml(tRow.children[3], numToLocal(needLC) + ' <abbr data-bs-toggle="tooltip" title="' + this.opts.lcFull + '">' + this.opts.lcShort + '</abbr>');
        markLfReportCells(tRow, 2, 'transports', 2, LF_REPORT_TRANSPORTS);
    }

    // -------------------------------------------------------------------------
    // Race visibility
    // -------------------------------------------------------------------------

    renderHideNShow(race) {
        // The stylesheet hides by this attribute; keep it on the race shown here,
        // or a row cleared to display '' would fall back to the race stored at load.
        document.documentElement.dataset.lfRace = String(race);
        for (let outer = 0; outer < 2; outer++) {
            const rows = getTableRows(`#table-${outer}-1`);
            for (let row = 1; row < rows.length - FOOTER_ROWS; row++) {
                const rowID = Number(rows[row].children[0].innerHTML);
                rows[row].style.display = (Math.floor(rowID / 1000) == race) ? '' : 'none';
            }
        }

        let hasAmplifier = false;
        for (const element of document.querySelectorAll('#lf-effects-inputs div[data-race]')) {
            const wrapper = /** @type {HTMLElement} */ (element);
            const match = Number(wrapper.dataset.race) === race;
            wrapper.hidden = !match;
            if (match) hasAmplifier = true;
        }
        const ampGroup = document.getElementById('lf-amp-group');
        if (ampGroup) /** @type {HTMLElement} */ (ampGroup).hidden = !hasAmplifier;
        this.renderRaceLevelMarking(race);

        const raceWrappers = {
            1: ['research-centre-level-wrap'],
            2: ['rune-tech-level-wrap', 'megalith-level-wrap', 'mrc-level-wrap'],
            3: ['rbt-res-centre-level-wrap'],
            4: ['vortex-chamber-level-wrap'],
        };
        const allWrappers = ['research-centre-level-wrap', 'rune-tech-level-wrap',
                             'megalith-level-wrap', 'mrc-level-wrap',
                             'rbt-res-centre-level-wrap', 'vortex-chamber-level-wrap'];
        const visible = new Set(raceWrappers[race] || []);
        allWrappers.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.display = visible.has(id) ? 'flex' : 'none';
        });
    }

    /**
     * Mark which race-level field belongs to the planet's active race: the badge on it,
     * the other three muted. The muting is CSS opacity only — the fields of the other
     * races stay editable, players pre-set their levels.
     * @param {number} race
     */
    renderRaceLevelMarking(race) {
        for (let r = 1; r <= 4; r++) {
            const wrapper = $(`#lf-effects-inputs [data-level-race="${r}"]`);
            if (!wrapper) continue;
            const active = r === race;
            wrapper.classList.toggle('lf-race-level-active', active);
            wrapper.classList.toggle('lf-race-level-inactive', !active);
            // The badge is pre-rendered by the template; only its visibility moves here.
            const badge = wrapper.querySelector('.lf-race-level-badge');
            if (badge instanceof HTMLElement) badge.hidden = !active;
        }
    }

    // -------------------------------------------------------------------------
    // Tab 3 rendering
    // -------------------------------------------------------------------------

    /**
     * Rebuild Tab 3 data rows.
     * rowResults = array of { level, result } where result = { metal, crystal, deut, time, points }
     * focusedInputId = id of the resource input that had focus before the rebuild (or null)
     */
    renderTab3Rows(tbl, rowResults, focusedInputId) {
        // Save footer rows, clear body, reattach footer
        const allRows = Array.from(tbl.querySelectorAll('tr'));
        const footer  = allRows.slice(tbl.rows.length - 5);
        footer.forEach(r => r.remove());
        this._clearTableBodyRows(tbl);

        // Insert data rows
        rowResults.forEach(({ level, result }, i) => {
            const rowClass = (i % 2) === 0 ? 'odd' : 'even';
            let rowStr = `<tr class="${rowClass}">`;
            rowStr += `<td align="center">${level}</td>`;
            rowStr += `<td align="center">${this._fmt(result.metal)}</td>`;
            rowStr += `<td align="center">${this._fmt(result.crystal)}</td>`;
            rowStr += `<td align="center">${this._fmt(result.deut)}</td>`;
            rowStr += `<td align="center">${this._fmt(this._msu(result))}</td>`;
            rowStr += `<td align="center">${this._fmtTime(result.time)}</td>`;
            rowStr += `<td align="center">${this._fmt(Math.round(result.points))}</td>`;
            rowStr += '</tr>';
            tbl.tBodies[0].insertAdjacentHTML('beforeend', rowStr);
            markLfReportCells(tbl.tBodies[0].lastElementChild ?? undefined, 1, `level-${level}`, 6);
        });

        footer.forEach(r => tbl.tBodies[0].appendChild(r));

        // Restore focus
        if (focusedInputId) {
            const el = document.getElementById(focusedInputId);
            if (el) el.focus();
        }
    }

    /**
     * Write Tab 3 footer totals.
     * totals  = { metal, crystal, deut, time, points }
     * availRes = { metal, crystal, deut }
     * needSC, needLC = already-computed ship counts (integers)
     */
    renderTab3Totals(tbl, totals, availRes, needSC, needLC) {
        const rows      = tbl.querySelectorAll('tr');
        const totalsRow = rows.length - 4;

        // A table that lost its footer shape - an empty level range renders
        // no data rows, a stale page mix can even strip the footer itself -
        // has nowhere to write the totals. Skip rather than throw (Hawk:
        // "Cannot read properties of undefined (reading 'children')").
        const totalsCells = rows[totalsRow]?.children;
        if (!totalsCells || totalsCells.length < 7
            || !rows[totalsRow + 2] || !rows[totalsRow + 3]) {
            return;
        }

        rows[totalsRow].children[1].innerHTML = '<b>' + this._fmt(totals.metal)          + '</b>';
        rows[totalsRow].children[2].innerHTML = '<b>' + this._fmt(totals.crystal)        + '</b>';
        rows[totalsRow].children[3].innerHTML = '<b>' + this._fmt(totals.deut)           + '</b>';
        rows[totalsRow].children[4].innerHTML = '<b>' + this._fmt(this._msu(totals))     + '</b>';
        rows[totalsRow].children[5].innerHTML = '<b>' + this._fmtTime(totals.time)       + '</b>';
        rows[totalsRow].children[6].innerHTML = '<b>' + this._fmt(Math.round(totals.points)) + '</b>';
        markLfReportCells(rows[totalsRow], 1, 'total', 6);

        const needMet  = Math.max(0, totals.metal   - availRes.metal);
        const needCrys = Math.max(0, totals.crystal - availRes.crystal);
        const needDeut = Math.max(0, totals.deut    - availRes.deut);
        rows[totalsRow + 2].children[1].innerHTML = '<b>' + this._fmt(needMet)  + '</b>';
        rows[totalsRow + 2].children[2].innerHTML = '<b>' + this._fmt(needCrys) + '</b>';
        rows[totalsRow + 2].children[3].innerHTML = '<b>' + this._fmt(needDeut) + '</b>';
        markLfReportCells(rows[totalsRow + 2], 1, 'res-needed', 3);

        this._setCellHtml(rows[totalsRow + 3].children[1], numToLocal(needSC) + ' <abbr data-bs-toggle="tooltip" title="' + this.opts.scFull + '">' + this.opts.scShort + '</abbr>');
        this._setCellHtml(rows[totalsRow + 3].children[2], numToLocal(needLC) + ' <abbr data-bs-toggle="tooltip" title="' + this.opts.lcFull + '">' + this.opts.lcShort + '</abbr>');
        markLfReportCells(rows[totalsRow + 3], 1, 'transports', 2, LF_REPORT_TRANSPORTS);
    }

    /** Zero out Tab 3 when techID = 0. */
    renderTab3Empty(tbl) {
        const allRows = Array.from(tbl.querySelectorAll('tr'));
        const footer  = allRows.slice(tbl.rows.length - 5);
        footer.forEach(r => r.remove());
        this._clearTableBodyRows(tbl);
        footer.forEach(r => tbl.tBodies[0].appendChild(r));

        const rows      = tbl.querySelectorAll('tr');
        const totalsRow = rows.length - 4;
        const totalsCells = rows[totalsRow]?.children;
        if (!totalsCells || totalsCells.length < 7
            || !rows[totalsRow + 2] || !rows[totalsRow + 3]) {
            return;
        }
        rows[totalsRow].children[1].innerHTML = '<b>0</b>';
        rows[totalsRow].children[2].innerHTML = '<b>0</b>';
        rows[totalsRow].children[3].innerHTML = '<b>0</b>';
        rows[totalsRow].children[4].innerHTML = '<b>0</b>';
        rows[totalsRow].children[5].innerHTML = '<b>' + this._fmtTime(0) + '</b>';
        rows[totalsRow].children[6].innerHTML = '<b>0</b>';
        rows[totalsRow + 2].children[1].innerHTML = '<b>0</b>';
        rows[totalsRow + 2].children[2].innerHTML = '<b>0</b>';
        rows[totalsRow + 2].children[3].innerHTML = '<b>0</b>';
        this._setCellHtml(rows[totalsRow + 3].children[1], '0 <abbr data-bs-toggle="tooltip" title="' + this.opts.scFull + '">' + this.opts.scShort + '</abbr>');
        this._setCellHtml(rows[totalsRow + 3].children[2], '0 <abbr data-bs-toggle="tooltip" title="' + this.opts.lcFull + '">' + this.opts.lcShort + '</abbr>');
    }

    /** Uncapped per-row contributions; category caps are applied only in summaries. */
    renderEffects(on, amp, tabRows) {
        document.documentElement.dataset.lfEffects = on ? 'on' : 'off';
        // The amplifier belongs to the planet's race, so its name rides along.
        const raceName = selectEl('#race-selector').selectedOptions[0]?.text ?? '';
        setHtml('#lf-amp-total', `${this.opts.effectsText['amp-total']}: ×${numToLocal(Math.round((1 + amp) * 10000) / 10000)}`
            + (raceName === '' ? '' : ` (${raceName})`));
        [0, 1, 2].forEach(tab => this._renderEffectsTab(tab, amp, tabRows[tab], on));
    }

    /** The Effect column and the category summary of one tab. */
    _renderEffectsTab(tab, amp, rows, on) {
        const tbl = document.getElementById(tab === 2 ? 'commons-table' : `table-${tab}-2`);
        if (!(tbl instanceof HTMLTableElement)) return;
        tbl.dataset.effectsResearch = tab < 2 || rows.length ? 'yes' : 'no';
        const tableRows = Array.from(tbl.rows);
        tableRows.forEach((tr, index) => this._renderEffectRow(tr, index, tableRows, tab, rows, amp));
        this._renderEffectSummary(tab, rows, amp, on);
    }

    /** One row's Effect cell: the header caption, a spacer's span, or the techs. */
    _renderEffectRow(tr, index, tableRows, tab, rows, amp) {
        if (tr.classList.contains('lf-spacer')) {
            this._refitSpacerRow(tr, tableRows);
            return;
        }
        let cell = tr.querySelector('.lf-effect-cell');
        if (!cell) {
            cell = document.createElement(index === 0 ? 'th' : 'td');
            cell.className = 'lf-effect-cell text-center';
            tr.appendChild(cell);
        }
        cell.textContent = index === 0 ? this.opts.effectsText.col : '';
        const model = tab === 2
            ? this._rangeRowModel(tr, index, tableRows, rows)
            : rows.find(row => row.id === Number(tr.cells[0].textContent));
        if (model) this._renderEffectCell(cell, model, amp, tab === 1);
    }

    /**
     * Keep the separator a single empty row: it must not get an Effect cell of
     * its own (that would draw a seam), but its one cell has to span the Effect
     * column too while that column is shown.
     */
    _refitSpacerRow(tr, tableRows) {
        const stray = tr.querySelector('.lf-effect-cell');
        if (stray) stray.remove();
        let cols = 0;
        for (const c of (tableRows[0] ? tableRows[0].cells : [])) {
            if (getComputedStyle(c).display !== 'none') cols++;
        }
        if (cols && tr.cells[0]) tr.cells[0].colSpan = cols;
    }

    /**
     * A range-tab row takes its model from the one research the tab shows, the
     * level from the row itself; the footers below the levels have none.
     */
    _rangeRowModel(tr, index, tableRows, rows) {
        if (index <= 0 || index >= tableRows.length - 5 || !rows[0]) return null;
        const level = Number(tr.cells[0].textContent);
        return { ...rows[0], levelFrom: level, levelTo: level };
    }
    /** The category summary of one tab; hidden while the mode is off or nothing is listed. */
    _renderEffectSummary(tab, rows, amp, on) {
        const summary = document.getElementById(`lf-effects-summary-${tab}`);
        if (!summary) return;
        summary.hidden = !on || !rows.length;
        summary.replaceChildren();
        if (!rows.length) return;
        const title = document.createElement('h3');
        title.className = 'h6';
        title.textContent = this.opts.effectsText['summary-title'];
        summary.appendChild(title);
        const summaryTable = document.createElement('table');
        summaryTable.className = 'lined';
        const header = summaryTable.insertRow();
        for (const key of (tab === 0 ? ['col', 'base', 'now'] : ['col', 'base', 'now', 'after', 'delta'])) {
            const th = document.createElement('th');
            th.textContent = this.opts.effectsText[key];
            header.appendChild(th);
        }
        for (const cat of lfResearchEffects(rows, amp, this.opts.lfEffects).categories) {
            this._appendCategoryRow(summaryTable, cat, tab);
        }
        summary.appendChild(summaryTable);
    }

    /** One category's summary line: the contributions over the range and the cap marks. */
    _appendCategoryRow(summaryTable, cat, tab) {
        const tr = summaryTable.insertRow();
        tr.dataset.effectCategory = cat.cat;
        tr.insertCell().textContent = this.opts.effectsCategories[cat.cat];
        const base = tr.insertCell();
        base.textContent = this._effectPct(cat.baseFrom, cat.direction)
            + (tab === 0 ? '' : ` → ${this._effectPct(cat.baseTo, cat.direction)}`);
        if (cat.cat === 'astro-time') base.title = this.opts.effectsText['astro-hint'];
        const now = tr.insertCell();
        now.textContent = this._effectPct(cat.now, cat.direction) + this._capMark(cat, cat.targetFrom);
        if (tab !== 0) {
            tr.insertCell().textContent = this._effectPct(cat.after, cat.direction) + this._capMark(cat, cat.targetTo);
            tr.insertCell().textContent = this._effectPct(cat.after - cat.now, cat.direction);
        }
        if (cat.capped) {
            tr.classList.add('lf-effect-capped');
            tr.title = `${this.opts.effectsText['capped-hint']}: ${numToLocal(cat.cap ?? 0)}%`;
        }
    }

    /** The mark of a contribution the cap cut before it reached the shown value. */
    _capMark(cat, target) {
        return target > (cat.cap ?? Infinity) ? ' *' : '';
    }

    _renderEffectCell(cell, row, amp, range) {
        for (const [cat, [rate]] of Object.entries(this.opts.lfEffects[row.id] || {})) {
            const line = document.createElement('div');
            const direction = LF_EFFECT_CATEGORIES[cat].direction;
            line.textContent = `${this._effectPct(rate, direction)}: ${this._effectPct(rate * row.levelFrom * (1 + amp), direction)}`
                + (range ? ` → ${this._effectPct(rate * row.levelTo * (1 + amp), direction)}` : '');
            line.title = `${this.opts.effectsCategories[cat]}: ${this._effectPct(rate, direction)} ${this.opts.effectsText.rate}`;
            cell.appendChild(line);
        }
    }

    _effectPct(value, direction) {
        const signed = value * direction;
        return `${signed < 0 || (value === 0 && direction < 0) ? '−' : '+'}${numToLocal(Math.round(Math.abs(signed) * 100) / 100)}%`;
    }

    // -------------------------------------------------------------------------
    // Private helpers
    // -------------------------------------------------------------------------

    /**
     * Replace a cell's markup, disposing the Bootstrap tooltips it holds first:
     * an instance whose anchor has been thrown away keeps its bubble on screen.
     */
    _setCellHtml(cell, html) {
        disposeTooltips(cell);
        cell.innerHTML = html;
    }

    _fmt(num) {
        return numToDisplay(num, this.opts.unitSuffix);
    }

    _fmtTime(seconds) {
        return timespanToShortenedString(seconds, datetimeLabels(this.opts), true);
    }

    _msu(cost) {
        const rates = this.opts.prm?.rates || [1, 1.5, 3];
        const m = rates[0] || 1;
        const cMult = (rates[1] || 1.5) / m;
        const dMult = (rates[2] || 3)   / m;
        return cost.metal + cMult * cost.crystal + dMult * cost.deut;
    }

    _clearTableBodyRows(tbl) {
        for (let i = tbl.rows.length - 1; i > 0; i--) {
            tbl.rows[i].remove();
        }
    }
}
