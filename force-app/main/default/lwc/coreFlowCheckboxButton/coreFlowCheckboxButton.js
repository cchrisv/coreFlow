import { LightningElement, api } from 'lwc';
import { FlowAttributeChangeEvent } from 'lightning/flowSupport';
import { FlowValidationMixin } from 'c/coreUtilityFlowValidation';

export default class CoreFlowCheckboxButton extends FlowValidationMixin(LightningElement) {
    @api checked = false;
    @api questionNumber = '1';
    @api fieldLabel = '';
    @api description = '';

    get showField() {
        return this.visible !== false;
    }

    get externalErrorOnly() {
        return (this._externalError && String(this._externalError).trim()) || '';
    }

    getInternalError() {
        return null;
    }

    applyInnerReportValidity() {
        /* optional field */
    }

    handleChange(event) {
        this.markInteracted();
        this.dispatchEvent(new FlowAttributeChangeEvent('checked', event.target.checked));
    }
}
