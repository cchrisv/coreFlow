import { LightningElement, api, track } from 'lwc';
import { FlowAttributeChangeEvent } from 'lightning/flowSupport';
import { FlowValidationMixin } from 'c/coreUtilityFlowValidation';
import getLookupSearchResultsDetailed from '@salesforce/apex/CoreFlowChoiceEngineController.getLookupSearchResultsDetailed';
import getSoslSearchResults from '@salesforce/apex/CoreFlowChoiceEngineController.getSoslSearchResults';
import validateLookupConfigurationDetailed from '@salesforce/apex/CoreFlowChoiceEngineController.validateLookupConfigurationDetailed';
import { DATA_SOURCE_MODES, normalizeInputMode } from 'c/coreFlowDataSourceUtils';

export default class CoreFlowLookup extends FlowValidationMixin(LightningElement) {
    /** Latest server validation for this configuration (filters, fields, row count). */
    @track _lookupValidation = null;

    _lookupValidationSeq = 0;
    _lookupSearchSeq = 0;

    _lookupValidationSigSent = '';

    @api inputMode = 'SOQL Lookup';

    /** Engine: collections / visual text */
    /** @type {string[]|undefined} */
    @api choiceValues;
    /** @type {string[]|undefined} */
    @api choiceLabels;

    /** Engine: picklist field */
    @api objectName;
    @api fieldName;
    @api recordTypeId;
    @api isDependentPicklist = false;
    @api controllingValuePicklist;
    @api controllingValueCheckbox;
    @api allowNone = false;
    @api sortList = false;

    /** Dataset (SOQL / SOSL) */
    @api objectApiName = 'Opportunity';
    @api displayFieldName = 'Name';
    @api subtitleFieldName;
    @api additionalFields;
    @api label = '';
    @api valueFieldName = 'Id';
    @api cascadeRole;
    @api filterFieldName;
    @api filterFieldValue;
    @api value;
    @api required = false;
    @api isMultiEntry = false;

    get isAnswered() {
        if (Array.isArray(this.value)) {
            return this.value.length > 0;
        }
        return this.value !== null && this.value !== undefined && String(this.value).trim() !== '';
    }
    @api defaultValue;
    @api questionNumber = '+';
    @api whereClause;
    @api orderByField;
    @api orderByDirection = 'DESC';
    @api queryLimit;
    @api iconName = 'utility:new';
    @api messageWhenValueMissing = 'A selection is required.';
    @api placeholder = '';
    /** @type {number|null|undefined} */
    @api scrollAfterNItems;

    /** @type {{ label: string, value: string }[]} */
    @track _resolvedOptions = [];

    /** Cached selection object passed to the child lookup.
     *  Prevents new object references on every render, which triggers
     *  the child's setter and causes a reactive render loop in Flow screens. */
    @track _cachedSelection = null;
    _cachedSelectionValue = undefined;
    _cachedSelectionLabel = undefined;

    get externalErrorOnly() {
        return (this._externalError && String(this._externalError).trim()) || '';
    }

    /** True for modes where the choice engine resolves options (not SOQL/SOSL server search). */
    get useEngine() {
        const mode = normalizeInputMode(this.inputMode);
        return mode !== DATA_SOURCE_MODES.SOQL_LOOKUP && mode !== DATA_SOURCE_MODES.SOSL_SEARCH;
    }

    _isDatasetMode() {
        const mode = normalizeInputMode(this.inputMode);
        return mode === DATA_SOURCE_MODES.SOQL_LOOKUP || mode === DATA_SOURCE_MODES.SOSL_SEARCH;
    }

    /** Shown on the question wrapper so configuration issues appear without waiting for Next. */
    get activeErrorMessage() {
        const v = this.getValidationError();
        return v || '';
    }

    get lookupConfigurationAlert() {
        const r = this._lookupValidation;
        if (!r || r.isConfigurationValid) {
            return null;
        }
        return r.configurationMessage || 'Lookup configuration is not valid.';
    }

    get lookupDatasetWarning() {
        const r = this._lookupValidation;
        if (!r || !r.isConfigurationValid || r.hasMatchingRows) {
            return null;
        }
        return r.dataAvailabilityMessage || 'No records are returned with the current filters.';
    }

    get lookupSearchHint() {
        const r = this._lookupValidation;
        if (!r || !r.isConfigurationValid || r.displayFieldSupportsSearch || !r.searchSupportMessage) {
            return null;
        }
        return r.searchSupportMessage;
    }

    renderedCallback() {
        if (!this._isDatasetMode()) {
            this._lookupValidation = null;
            this._lookupValidationSigSent = '';
            return;
        }
        if (!this._hasMinimumLookupConfigForValidation()) {
            this._lookupValidation = null;
            this._lookupValidationSigSent = '';
            return;
        }
        const sig = this._lookupConfigSignature();
        if (sig === this._lookupValidationSigSent) {
            return;
        }
        this._lookupValidationSigSent = sig;
        this._lookupValidation = null;
        const seq = ++this._lookupValidationSeq;
        const b = this._buildValidationRequest();
        validateLookupConfigurationDetailed({
            sObjectName: b.sObjectName,
            displayedFieldName: b.displayedFieldName,
            subtitleFieldName: b.subtitleFieldName,
            valueFieldName: b.valueFieldName,
            otherFields: b.otherFields,
            whereClause: b.whereClause,
            filteredFieldName: b.filteredFieldName,
            filterFieldValue: b.filterFieldValue
        })
            .then((result) => {
                if (seq !== this._lookupValidationSeq) {
                    return;
                }
                this._lookupValidation = result;
            })
            .catch(() => {
                if (seq !== this._lookupValidationSeq) {
                    return;
                }
                this._lookupValidation = {
                    isConfigurationValid: false,
                    configurationMessage: 'Could not validate lookup configuration.',
                    hasMatchingRows: false,
                    dataAvailabilityMessage: null,
                    displayFieldSupportsSearch: true,
                    searchSupportMessage: null
                };
            });
    }

    _hasMinimumLookupConfigForValidation() {
        const o = this.objectApiName != null ? String(this.objectApiName).trim() : '';
        const d = this.displayFieldName != null ? String(this.displayFieldName).trim() : '';
        const v = this.valueFieldName != null ? String(this.valueFieldName).trim() : '';
        return !!(o && d && v);
    }

    _lookupConfigSignature() {
        const s = (x) => (x == null ? '' : String(x));
        return [
            s(this.inputMode),
            s(this.objectApiName),
            s(this.displayFieldName),
            s(this.subtitleFieldName),
            s(this.valueFieldName),
            s(this.additionalFields),
            s(this.whereClause),
            s(this.filterFieldName),
            s(this.filterFieldValue)
        ].join('\u0001');
    }

    _buildValidationRequest() {
        const t = (x) => {
            if (x == null) return null;
            const z = String(x).trim();
            return z === '' ? null : z;
        };
        return {
            sObjectName: t(this.objectApiName),
            displayedFieldName: t(this.displayFieldName),
            subtitleFieldName: t(this.subtitleFieldName),
            valueFieldName: t(this.valueFieldName),
            otherFields: t(this.additionalFields),
            whereClause: t(this.whereClause),
            filteredFieldName: t(this.filterFieldName),
            filterFieldValue:
                this.filterFieldValue == null ? null : String(this.filterFieldValue),
            searchTerm: null
        };
    }

    /** @param {string} stored */
    _labelForStoredValue(stored) {
        if (stored == null || stored === '') {
            return '';
        }
        const s = String(stored);
        const found = (this._resolvedOptions || []).find((o) => String(o.value) === s);
        return found && found.label != null ? String(found.label) : s;
    }

    get initialSelection() {
        if (!this.value) {
            if (this._cachedSelection != null) {
                this._cachedSelection = null;
                this._cachedSelectionValue = undefined;
                this._cachedSelectionLabel = undefined;
            }
            return this.isMultiEntry ? [] : null;
        }
        const label = this.useEngine ? (this._labelForStoredValue(this.value) || this.value) : null;
        if (this.value === this._cachedSelectionValue && label === this._cachedSelectionLabel) {
            return this._cachedSelection;
        }
        this._cachedSelectionValue = this.value;
        this._cachedSelectionLabel = label;
        if (this.useEngine) {
            if (this.isMultiEntry) {
                this._cachedSelection = String(this.value)
                    .split(',')
                    .map((id) => id.trim())
                    .filter(Boolean)
                    .map((id) => ({
                        id,
                        title: this._labelForStoredValue(id) || id,
                        subtitle: '',
                        icon: this.iconName,
                        sObjectType: ''
                    }));
            } else {
                const v = String(this.value);
                this._cachedSelection = {
                    id: v,
                    title: this._labelForStoredValue(v) || v,
                    subtitle: '',
                    icon: this.iconName,
                    sObjectType: ''
                };
            }
        } else if (this.isMultiEntry) {
            this._cachedSelection = String(this.value)
                .split(',')
                .map((id) => id.trim())
                .filter(Boolean)
                .map((id) => ({
                    id,
                    title: id,
                    subtitle: '',
                    icon: this.iconName,
                    sObjectType: this.objectApiName
                }));
        } else {
            this._cachedSelection = {
                id: this.value,
                title: this.value,
                subtitle: '',
                icon: this.iconName,
                sObjectType: this.objectApiName
            };
        }
        return this._cachedSelection;
    }

    handleOptionsResolved(event) {
        const d = event.detail || {};
        this._resolvedOptions = Array.isArray(d.options) ? d.options : [];
    }

    getInternalError() {
        if (this._isDatasetMode()) {
            const o = this.objectApiName != null ? String(this.objectApiName).trim() : '';
            const d = this.displayFieldName != null ? String(this.displayFieldName).trim() : '';
            const v = this.valueFieldName != null ? String(this.valueFieldName).trim() : '';
            if (!o) {
                return 'Object API name is required.';
            }
            if (!d) {
                return 'Display field is required.';
            }
            if (!v) {
                return 'Value field is required.';
            }
            const vr = this._lookupValidation;
            if (vr && vr.isConfigurationValid === false && vr.configurationMessage) {
                return vr.configurationMessage;
            }
        }
        if (this.required && !this.value) {
            return this.messageWhenValueMissing || 'A selection is required.';
        }
        const lu = this.template.querySelector('c-core-organism-custom-lookup');
        if (lu && !lu.checkValidity()) {
            return this.messageWhenValueMissing || 'A selection is required.';
        }
        return null;
    }

    applyInnerReportValidity() {
        this.template.querySelector('c-core-organism-custom-lookup')?.reportValidity();
    }

    /** @param {string} term */
    _filterEngineOptionsForSearch(term) {
        const raw = (term || '').trim().toLowerCase();
        const all = Array.isArray(this._resolvedOptions) ? this._resolvedOptions : [];
        if (!raw) {
            return all;
        }
        return all.filter((o) => {
            const lab = String(o.label ?? '').toLowerCase();
            const val = String(o.value ?? '').toLowerCase();
            return lab.includes(raw) || val.includes(raw);
        });
    }

    _currentLookupElement() {
        return this.template.querySelector('c-core-organism-custom-lookup');
    }

    _applySearchResults(searchSeq, results) {
        if (searchSeq !== this._lookupSearchSeq) {
            return;
        }
        const lookup = this._currentLookupElement();
        if (!lookup || typeof lookup.setSearchResults !== 'function') {
            return;
        }
        const icon = this.iconName || '';
        const enriched = (results || []).map((r) => {
            if (r && typeof r === 'object' && !r.icon) {
                return { ...r, icon };
            }
            return r;
        });
        lookup.setSearchResults(enriched);
    }

    handleSearch(event) {
        const d = event.detail || {};
        const term =
            d.searchTerm != null && String(d.searchTerm).length > 0
                ? String(d.searchTerm)
                : d.rawSearchTerm != null
                  ? String(d.rawSearchTerm).trim().toLowerCase()
                  : '';
        const searchSeq = ++this._lookupSearchSeq;
        if (this.useEngine) {
            const filtered = this._filterEngineOptionsForSearch(term);
            const results = filtered.map((o) => ({
                label: o.label != null ? String(o.label) : '',
                value: o.value != null ? String(o.value) : ''
            }));
            this._applySearchResults(searchSeq, results);
            return;
        }
        const trimOrNull = (v) => {
            if (v == null) {
                return null;
            }
            const s = String(v).trim();
            return s === '' ? null : s;
        };
        const mode = normalizeInputMode(this.inputMode);
        if (mode === DATA_SOURCE_MODES.SOSL_SEARCH) {
            getSoslSearchResults({
                request: {
                    sObjectName: trimOrNull(this.objectApiName),
                    displayedFieldName: trimOrNull(this.displayFieldName),
                    subtitleFieldName: trimOrNull(this.subtitleFieldName),
                    valueFieldName: trimOrNull(this.valueFieldName),
                    otherFields: trimOrNull(this.additionalFields),
                    whereClause: trimOrNull(this.whereClause),
                    filteredFieldName: trimOrNull(this.filterFieldName),
                    filterFieldValue: trimOrNull(this.filterFieldValue),
                    searchTerm: term
                }
            })
                .then((results) => {
                    this._applySearchResults(searchSeq, results);
                })
                .catch(() => {
                    this._applySearchResults(searchSeq, []);
                });
            return;
        }
        getLookupSearchResultsDetailed({
            sObjectName: trimOrNull(this.objectApiName),
            displayedFieldName: trimOrNull(this.displayFieldName),
            subtitleFieldName: trimOrNull(this.subtitleFieldName),
            valueFieldName: trimOrNull(this.valueFieldName),
            otherFields: trimOrNull(this.additionalFields),
            whereClause: trimOrNull(this.whereClause),
            filteredFieldName: trimOrNull(this.filterFieldName),
            filterFieldValue: trimOrNull(this.filterFieldValue),
            searchTerm: term,
            orderByField: trimOrNull(this.orderByField),
            orderByDirection: trimOrNull(this.orderByDirection),
            queryLimit: this.queryLimit ? Number(this.queryLimit) : null
        })
            .then((results) => {
                this._applySearchResults(searchSeq, results);
            })
            .catch(() => {
                this._applySearchResults(searchSeq, []);
            });
    }

    handleSelectionChange(event) {
        this.markInteracted();
        this._lookupSearchSeq += 1;
        const ids = event?.detail?.selectedIds;
        const idList = Array.isArray(ids) ? ids.filter((x) => x != null && String(x).length > 0) : [];
        let out;
        if (this.isMultiEntry) {
            out = idList.length ? idList.join(',') : '';
        } else {
            out = idList.length ? idList[0] : null;
        }
        // Pre-cache the selection from the child so the Flow-driven re-render
        // returns the same object reference, preventing a reactive loop.
        const lookup = this._currentLookupElement();
        if (lookup && typeof lookup.getSelection === 'function') {
            const sel = lookup.getSelection();
            this._cachedSelectionValue = out;
            this._cachedSelectionLabel = this.useEngine
                ? (this._labelForStoredValue(out) || out)
                : null;
            this._cachedSelection = this.isMultiEntry ? sel : (Array.isArray(sel) ? sel[0] || null : sel);
        }
        this.dispatchEvent(new FlowAttributeChangeEvent('value', out));
    }
}
