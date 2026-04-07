import { LightningElement, api, track } from 'lwc';
import { FlowAttributeChangeEvent } from 'lightning/flowSupport';
import { FlowValidationMixin } from 'c/coreUtilityFlowValidation';

export default class CoreFlowCheckboxGroup extends FlowValidationMixin(LightningElement) {
    @api label = '';
    @api questionNumber = '1';
    @api required = false;
    @api disabled = false;
    @api messageWhenValueMissing = 'Please select one or more options.';
    /** When false, renders a single-select radio group. Flow meta default is true; when unset, treated as multi-select. */
    @api isMultiSelect;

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
        const v = this.value;
        if (Array.isArray(v)) {
            return v.map((x) => (x == null ? '' : String(x)));
        }
        if (v != null && String(v).length > 0) {
            return [String(v)];
        }
        return [];
    }

    get checkboxValue() {
        return this.valueNormalized.filter((x) => x.length > 0);
    }

    get radioValue() {
        const a = this.valueNormalized;
        return a.length ? a[0] : '';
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
            const grp = this.template.querySelector('lightning-checkbox-group');
            if (grp && !grp.checkValidity()) {
                return grp.validationMessage || this.messageWhenValueMissing || null;
            }
            if (this.required && this.checkboxValue.length === 0) {
                return this.messageWhenValueMissing || null;
            }
            return null;
        }
        const rg = this.template.querySelector('lightning-radio-group');
        if (rg && !rg.checkValidity()) {
            return rg.validationMessage || null;
        }
        if (this.required && (this.radioValue == null || this.radioValue === '')) {
            return this.messageWhenValueMissing || null;
        }
        return null;
    }

    applyInnerReportValidity() {
        this.template.querySelector('lightning-checkbox-group')?.reportValidity();
        this.template.querySelector('lightning-radio-group')?.reportValidity();
    }

    handleCheckboxChange(event) {
        this.markInteracted();
        const v = event.detail.value;
        this.dispatchEvent(new FlowAttributeChangeEvent('value', Array.isArray(v) ? v : []));
    }

    handleRadioChange(event) {
        this.markInteracted();
        const v = event.detail.value;
        this.dispatchEvent(new FlowAttributeChangeEvent('value', v == null || v === '' ? [] : [String(v)]));
    }
}
