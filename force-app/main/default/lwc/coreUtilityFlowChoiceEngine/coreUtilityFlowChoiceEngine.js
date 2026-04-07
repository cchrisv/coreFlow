/**
 * @typedef {{ label: string, value: string }} PicklistOption
 */

import { LightningElement, api, wire, track } from 'lwc';
import { getPicklistValuesByRecordType } from 'lightning/uiObjectInfoApi';
import getRecords from '@salesforce/apex/CoreFlowChoiceEngineController.getRecords';
import getSoslSearchResults from '@salesforce/apex/CoreFlowChoiceEngineController.getSoslSearchResults';
import {
    normalizeInputMode,
    DATA_SOURCE_MODES,
    resolveFromSingleCollection,
    resolveFromDualCollections,
    resolveFromPicklistFieldWire,
    getFieldPicklistFromByRecordType,
    filterDependentPicklistValues,
    INPUT_MODE_LABELS
} from 'c/coreFlowDataSourceUtils';

const MASTER_RT = '012000000000000AAA';

/** @param {unknown} v @returns {string} */
function trimOrEmpty(v) {
    if (v == null) {
        return '';
    }
    return String(v).trim();
}

/** @param {unknown[]} rows @returns {PicklistOption[]} */
function choiceRowsToOptions(rows) {
    if (!Array.isArray(rows)) {
        return [];
    }
    return rows.map((r) => {
        const o = r && typeof r === 'object' ? /** @type {Record<string, unknown>} */ (r) : {};
        return {
            label: o.label != null ? String(o.label) : '',
            value: o.value != null ? String(o.value) : ''
        };
    });
}

/**
 * Headless service that resolves `{ label, value }[]` for Flow choice components.
 * @fires optionsresolved — `CustomEvent` with `detail: { options: PicklistOption[], loading: boolean }`
 */
export default class CoreUtilityFlowChoiceEngine extends LightningElement {
    /** @type {string} How input options are supplied (labels match Flow `inputMode`). @default Single String Collection */
    @api inputMode = INPUT_MODE_LABELS.SINGLE_COLLECTION;

    /** @type {string[]|undefined} Single collection values (same as label). */
    @api choiceValues;
    /** @type {string[]|undefined} Labels for dual / visual modes. */
    @api choiceLabels;

    /** @type {string|undefined} Object API name for picklist mode (`@wire` LDS). */
    @api objectName;
    /** @type {string|undefined} Picklist field API name. */
    @api fieldName;
    /** @type {string|undefined} Record type Id for picklist describe. */
    @api recordTypeId;
    @api isDependentPicklist = false;
    @api controllingValuePicklist;
    @api controllingValueCheckbox;
    @api allowNone = false;
    @api sortList = false;

    /** Dataset: object for SOQL / SOSL (Flow: `objectApiName`). */
    @api objectApiName;
    @api displayFieldName;
    @api subtitleFieldName;
    @api valueFieldName;
    @api additionalFields;
    @api whereClause;
    @api filterFieldName;
    @api filterFieldValue;

    /**
     * Optional search term for SOSL mode. When length ≥ 2, {@link getSoslSearchResults} runs; otherwise a SOQL-style snapshot via {@link getRecords} is used.
     * @type {string|undefined}
     */
    @api soslSearchTerm;

    /** @type {PicklistOption[]} */
    @track _options = [];

    @track _loading = false;

    _lastSyncSignature = '';

    _fetchGeneration = 0;

    get objectApiNameWire() {
        if (normalizeInputMode(this.inputMode) !== DATA_SOURCE_MODES.PICKLIST_FIELD) {
            return undefined;
        }
        const o = this.objectName && String(this.objectName).trim();
        return o || undefined;
    }

    get recordTypeIdWire() {
        if (!this.objectApiNameWire) {
            return undefined;
        }
        const r = this.recordTypeId && String(this.recordTypeId).trim();
        return r || MASTER_RT;
    }

    @wire(getPicklistValuesByRecordType, {
        recordTypeId: '$recordTypeIdWire',
        objectApiName: '$objectApiNameWire'
    })
    wiredPicklistValues({ data, error }) {
        if (normalizeInputMode(this.inputMode) !== DATA_SOURCE_MODES.PICKLIST_FIELD) {
            return;
        }
        if (error || !data) {
            this._setOptions([], false);
            return;
        }
        const field = this.fieldName && String(this.fieldName).trim();
        if (!field) {
            this._setOptions([], false);
            return;
        }
        const row = getFieldPicklistFromByRecordType(data.picklistFieldValues, field);
        let values = row && Array.isArray(row.values) ? [...row.values] : [];
        if (this.isDependentPicklist) {
            const pv = this.controllingValuePicklist;
            const hasPick = pv !== undefined && pv !== null && String(pv).length > 0;
            const cb = this.controllingValueCheckbox;
            let ctrl;
            if (hasPick) {
                ctrl = pv;
            } else if (cb === false || cb === 'false') {
                ctrl = false;
            } else if (cb === true || cb === 'true' || cb === 'CB_TRUE') {
                ctrl = true;
            } else {
                ctrl = undefined;
            }
            values = filterDependentPicklistValues(values, ctrl, row.controllerValues);
        }
        const opts = resolveFromPicklistFieldWire(
            { values },
            this.allowNone === true || this.allowNone === 'true' || this.allowNone === 'CB_TRUE',
            this.sortList === true || this.sortList === 'true' || this.sortList === 'CB_TRUE'
        );
        this._setOptions(opts, false);
    }

    /**
     * @param {PicklistOption[]} opts
     * @param {boolean} loading
     */
    _setOptions(opts, loading) {
        this._options = Array.isArray(opts) ? opts : [];
        this._loading = loading === true;
        this._emitResolved();
    }

    _emitResolved() {
        this.dispatchEvent(
            new CustomEvent('optionsresolved', {
                bubbles: true,
                composed: true,
                detail: { options: [...this._options], loading: this._loading }
            })
        );
    }

    renderedCallback() {
        const mode = normalizeInputMode(this.inputMode);
        if (mode === DATA_SOURCE_MODES.PICKLIST_FIELD) {
            this._lastSyncSignature = '';
            return;
        }

        const sig = this._buildSyncSignature(mode);
        if (sig === this._lastSyncSignature) {
            return;
        }
        this._lastSyncSignature = sig;

        if (mode === DATA_SOURCE_MODES.SINGLE_COLLECTION) {
            this._setOptions(resolveFromSingleCollection(this.choiceValues), false);
            return;
        }
        if (mode === DATA_SOURCE_MODES.DUAL_COLLECTIONS || mode === DATA_SOURCE_MODES.VISUAL_TEXT_BOX) {
            this._setOptions(resolveFromDualCollections(this.choiceLabels, this.choiceValues), false);
            return;
        }
        if (mode === DATA_SOURCE_MODES.SOQL_LOOKUP || mode === DATA_SOURCE_MODES.SOSL_SEARCH) {
            this._refreshDataset(mode);
            return;
        }
        this._setOptions([], false);
    }

    /** @param {string} mode normalized DATA_SOURCE_MODES value */
    _buildSyncSignature(mode) {
        const base = [
            mode,
            JSON.stringify(this.choiceValues || []),
            JSON.stringify(this.choiceLabels || []),
            trimOrEmpty(this.objectApiName),
            trimOrEmpty(this.displayFieldName),
            trimOrEmpty(this.subtitleFieldName),
            trimOrEmpty(this.valueFieldName),
            trimOrEmpty(this.additionalFields),
            trimOrEmpty(this.whereClause),
            trimOrEmpty(this.filterFieldName),
            this.filterFieldValue == null ? '' : String(this.filterFieldValue),
            trimOrEmpty(this.soslSearchTerm)
        ];
        return base.join('\u001f');
    }

    /** @param {string} mode */
    _refreshDataset(mode) {
        const o = trimOrEmpty(this.objectApiName);
        const d = trimOrEmpty(this.displayFieldName);
        const v = trimOrEmpty(this.valueFieldName);
        if (!o || !d || !v) {
            this._fetchGeneration += 1;
            this._setOptions([], false);
            return;
        }

        const term = trimOrEmpty(this.soslSearchTerm);
        const gen = ++this._fetchGeneration;

        if (mode === DATA_SOURCE_MODES.SOSL_SEARCH && term.length >= 2) {
            this._loading = true;
            this._emitResolved();
            getSoslSearchResults({
                request: this._buildSearchRequest(term)
            })
                .then((rows) => {
                    if (gen !== this._fetchGeneration) {
                        return;
                    }
                    this._setOptions(choiceRowsToOptions(rows), false);
                })
                .catch(() => {
                    if (gen !== this._fetchGeneration) {
                        return;
                    }
                    this._setOptions([], false);
                });
            return;
        }

        this._loading = true;
        this._emitResolved();
        getRecords({
            request: this._buildGetRecordsRequest()
        })
            .then((rows) => {
                if (gen !== this._fetchGeneration) {
                    return;
                }
                this._setOptions(choiceRowsToOptions(rows), false);
            })
            .catch(() => {
                if (gen !== this._fetchGeneration) {
                    return;
                }
                this._setOptions([], false);
            });
    }

    _buildGetRecordsRequest() {
        const t = (x) => {
            const s = trimOrEmpty(x);
            return s === '' ? null : s;
        };
        return {
            sObjectName: t(this.objectApiName),
            valueFieldName: t(this.valueFieldName),
            otherFields: t(this.additionalFields),
            displayedFieldName: t(this.displayFieldName),
            whereClause: t(this.whereClause),
            filteredFieldName: t(this.filterFieldName),
            filterFieldValue: this.filterFieldValue == null ? null : String(this.filterFieldValue)
        };
    }

    /** @param {string} searchTerm */
    _buildSearchRequest(searchTerm) {
        const t = (x) => {
            const s = trimOrEmpty(x);
            return s === '' ? null : s;
        };
        return {
            sObjectName: t(this.objectApiName),
            displayedFieldName: t(this.displayFieldName),
            subtitleFieldName: t(this.subtitleFieldName),
            valueFieldName: t(this.valueFieldName),
            otherFields: t(this.additionalFields),
            whereClause: t(this.whereClause),
            filteredFieldName: t(this.filterFieldName),
            filterFieldValue: this.filterFieldValue == null ? null : String(this.filterFieldValue),
            searchTerm: searchTerm || null
        };
    }
}
