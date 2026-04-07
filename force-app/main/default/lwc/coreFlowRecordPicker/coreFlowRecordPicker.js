import { LightningElement, api } from 'lwc';
import { FlowAttributeChangeEvent } from 'lightning/flowSupport';
import { FlowValidationMixin } from 'c/coreUtilityFlowValidation';

export default class CoreFlowRecordPicker extends FlowValidationMixin(LightningElement) {
    @api objectApiName;
    @api label = 'Search';
    @api placeholder = '';
    @api required = false;
    @api disabled = false;
    @api value;
    @api primaryField;
    @api additionalDisplayField;
    @api searchField;
    @api additionalSearchField;
    @api filterJson;
    @api questionNumber = '+';
    @api messageWhenValueMissing = 'A selection is required.';

    get externalErrorOnly() {
        return (this._externalError && String(this._externalError).trim()) || '';
    }

    get isAnswered() {
        return this.value !== null && this.value !== undefined && String(this.value).trim() !== '';
    }

    get displayInfo() {
        if (!this.primaryField && !this.additionalDisplayField) {
            return undefined;
        }
        const info = {};
        if (this.primaryField) {
            info.primaryField = this.primaryField;
        }
        if (this.additionalDisplayField) {
            info.additionalFields = [this.additionalDisplayField];
        }
        return info;
    }

    get matchingInfo() {
        if (!this.searchField && !this.additionalSearchField) {
            return undefined;
        }
        const info = {};
        if (this.searchField) {
            info.primaryField = { fieldPath: this.searchField };
        }
        if (this.additionalSearchField) {
            info.additionalFields = [{ fieldPath: this.additionalSearchField }];
        }
        return info;
    }

    get filter() {
        if (!this.filterJson) {
            return undefined;
        }
        try {
            return JSON.parse(this.filterJson);
        } catch {
            return undefined;
        }
    }

    getInternalError() {
        if (!this.required) {
            return null;
        }
        if (!this.value) {
            return this.messageWhenValueMissing || 'A selection is required.';
        }
        const picker = this.template.querySelector('lightning-record-picker');
        if (!picker || picker.checkValidity()) {
            return null;
        }
        return picker.validationMessage || null;
    }

    applyInnerReportValidity() {
        this.template.querySelector('lightning-record-picker')?.reportValidity();
    }

    handleChange(event) {
        this.markInteracted();
        const rid = event.detail?.recordId ?? event.detail?.value ?? null;
        this.dispatchEvent(new FlowAttributeChangeEvent('value', rid));
    }

    handleError() {
        /* Swallow; Flow has no direct error output here */
    }
}
