import { LightningElement, api, track } from 'lwc';
import { FlowAttributeChangeEvent } from 'lightning/flowSupport';
import { FlowValidationMixin } from 'c/coreUtilityFlowValidation';

export default class CoreFlowCombobox extends FlowValidationMixin(LightningElement) {
    /** @type {string[]|undefined} Selected values (one element when single-select). */
    @api value;
    @api label = '';
    @api questionNumber = '1';
    @api required = false;
    @api placeholder = 'Select an option...';
    @api disabled = false;
    @api messageWhenValueMissing = 'Please select a value.';
    @api isMultiSelect = false;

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

    /** @type {{ label: string, value: string }[]} */
    @track _resolvedOptions = [];

    get externalErrorOnly() {
        return (this._externalError && String(this._externalError).trim()) || '';
    }

    get isAnswered() {
        return this.valueNormalized.length > 0;
    }

    get multiSelectActive() {
        return (
            this.isMultiSelect === true || this.isMultiSelect === 'true' || this.isMultiSelect === 'CB_TRUE'
        );
    }

    /** @returns {string[]} */
    get valueNormalized() {
        const v = this.value;
        if (Array.isArray(v)) {
            return v.map((x) => (x == null ? '' : String(x)));
        }
        if (v != null && String(v).length > 0) {
            return [String(v)];
        }
        return [];
    }

    /** Single-select combobox binds a scalar. */
    get comboboxValue() {
        const a = this.valueNormalized;
        return a.length ? a[0] : '';
    }

    get dualListboxValue() {
        return this.valueNormalized.filter((x) => x.length > 0);
    }

    get dualListMin() {
        return this.required ? 1 : 0;
    }

    get resolvedOptions() {
        return this._resolvedOptions;
    }

    handleOptionsResolved(event) {
        const d = event.detail || {};
        this._resolvedOptions = Array.isArray(d.options) ? d.options : [];
    }

    getInternalError() {
        if (this.multiSelectActive) {
            const box = this.template.querySelector('lightning-dual-listbox');
            if (box && !box.checkValidity()) {
                return box.validationMessage || null;
            }
            if (this.required && this.dualListboxValue.length === 0) {
                return this.messageWhenValueMissing || null;
            }
            return null;
        }
        const box = this.template.querySelector('lightning-combobox');
        if (!box || box.checkValidity()) {
            return null;
        }
        return box.validationMessage || null;
    }

    applyInnerReportValidity() {
        this.template.querySelector('lightning-combobox')?.reportValidity();
        this.template.querySelector('lightning-dual-listbox')?.reportValidity();
    }

    handleComboboxChange(event) {
        this.markInteracted();
        const v = event.detail.value;
        const out = v == null || v === '' ? [] : [String(v)];
        this.dispatchEvent(new FlowAttributeChangeEvent('value', out));
    }

    handleDualChange(event) {
        this.markInteracted();
        const v = event.detail.value;
        this.dispatchEvent(new FlowAttributeChangeEvent('value', Array.isArray(v) ? v : []));
    }
}
