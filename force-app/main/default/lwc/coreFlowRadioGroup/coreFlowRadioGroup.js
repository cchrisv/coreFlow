import { LightningElement, api, track } from 'lwc';
import { FlowAttributeChangeEvent } from 'lightning/flowSupport';
import { FlowValidationMixin } from 'c/coreUtilityFlowValidation';

export default class CoreFlowRadioGroup extends FlowValidationMixin(LightningElement) {
    /** @type {string[]|undefined} Selected values (one entry when single-select). */
    @api value;
    @api label = '';
    @api questionNumber = '1';
    @api required = false;
    @api type = 'radio';
    @api disabled = false;
    @api messageWhenValueMissing = 'Please select an option.';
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

    get radioValue() {
        const a = this.valueNormalized;
        return a.length ? a[0] : '';
    }

    get checkboxGroupValue() {
        return this.valueNormalized.filter((x) => x.length > 0);
    }

    handleOptionsResolved(event) {
        const d = event.detail || {};
        this._resolvedOptions = Array.isArray(d.options) ? d.options : [];
    }

    get resolvedOptions() {
        return this._resolvedOptions;
    }

    getInternalError() {
        if (this.multiSelectActive) {
            const grp = this.template.querySelector('lightning-checkbox-group');
            if (grp && !grp.checkValidity()) {
                return grp.validationMessage || null;
            }
            if (this.required && this.checkboxGroupValue.length === 0) {
                return this.messageWhenValueMissing || null;
            }
            return null;
        }
        const rg = this.template.querySelector('lightning-radio-group');
        if (!rg || rg.checkValidity()) {
            return null;
        }
        return rg.validationMessage || null;
    }

    applyInnerReportValidity() {
        this.template.querySelector('lightning-radio-group')?.reportValidity();
        this.template.querySelector('lightning-checkbox-group')?.reportValidity();
    }

    handleRadioChange(event) {
        this.markInteracted();
        const v = event.detail.value;
        this.dispatchEvent(new FlowAttributeChangeEvent('value', v == null || v === '' ? [] : [String(v)]));
    }

    handleCheckboxChange(event) {
        this.markInteracted();
        const v = event.detail.value;
        this.dispatchEvent(new FlowAttributeChangeEvent('value', Array.isArray(v) ? v : []));
    }
}
