import { LightningElement, api, track } from 'lwc';
import { FlowAttributeChangeEvent } from 'lightning/flowSupport';
import { FlowValidationMixin } from 'c/coreUtilityFlowValidation';

export default class CoreFlowDualListbox extends FlowValidationMixin(LightningElement) {
    @api label = '';
    @api questionNumber = '1';
    @api sourceLabel = 'Available';
    @api selectedOptionsLabel = 'Selected';
    @api required = false;
    @api disabled = false;
    @api messageWhenValueMissing = 'Please select one or more options.';
    @api messageWhenRangeOverflow = 'Too many selections.';
    @api messageWhenRangeUnderflow = 'Too few selections.';
    /** When false, limits selection to one value. Flow meta default is true; when unset, treated as multi-select. */
    @api isMultiSelect;

    /** @type {number|undefined} */
    @api min;
    /** @type {number|undefined} */
    @api max;

    @api inputMode = 'Single String Collection';
    /** @type {string[]|undefined} */
    @api choiceLabels;
    /** @type {string[]|undefined} */
    @api choiceValues;
    @api objectName;
    @api fieldName;
    @api recordTypeId;
    @api isDependentPicklist = false;
    @api controllingValuePicklist;
    @api controllingValueCheckbox;
    @api allowNone = false;
    @api sortList = false;

    @api objectApiName;
    @api displayFieldName;
    @api subtitleFieldName;
    @api valueFieldName;
    @api additionalFields;
    @api whereClause;
    @api filterFieldName;
    @api filterFieldValue;

    /** @type {string[]|undefined} */
    @api value;

    /** @type {{ label: string, value: string }[]} */
    @track _resolvedOptions = [];

    get externalErrorOnly() {
        return (this._externalError && String(this._externalError).trim()) || '';
    }

    get isAnswered() {
        return this.valueNormalized.length > 0;
    }

    get multiSelectActive() {
        const v = this.isMultiSelect;
        if (v === undefined || v === null) {
            return true;
        }
        return v === true || v === 'true' || v === 'CB_TRUE';
    }

    get valueNormalized() {
        return Array.isArray(this.value) ? this.value : [];
    }

    get resolvedOptions() {
        return this._resolvedOptions;
    }

    handleOptionsResolved(event) {
        const d = event.detail || {};
        this._resolvedOptions = Array.isArray(d.options) ? d.options : [];
    }

    get minWire() {
        if (!this.multiSelectActive && this.required) {
            return 1;
        }
        if (this.min === undefined || this.min === null || this.min === '') {
            return undefined;
        }
        const n = Number(this.min);
        return Number.isNaN(n) ? undefined : n;
    }

    get maxWire() {
        if (!this.multiSelectActive) {
            return 1;
        }
        if (this.max === undefined || this.max === null || this.max === '') {
            return undefined;
        }
        const n = Number(this.max);
        return Number.isNaN(n) ? undefined : n;
    }

    getInternalError() {
        const box = this.template.querySelector('lightning-dual-listbox');
        if (box && !box.checkValidity()) {
            return box.validationMessage || this.messageWhenValueMissing || null;
        }
        if (this.required && this.valueNormalized.length === 0) {
            return this.messageWhenValueMissing || null;
        }
        return null;
    }

    applyInnerReportValidity() {
        this.template.querySelector('lightning-dual-listbox')?.reportValidity();
    }

    handleChange(event) {
        this.markInteracted();
        const v = event.detail.value;
        this.dispatchEvent(new FlowAttributeChangeEvent('value', Array.isArray(v) ? v : []));
    }
}
