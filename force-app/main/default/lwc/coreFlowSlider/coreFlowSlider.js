import { LightningElement, api } from 'lwc';
import { FlowAttributeChangeEvent } from 'lightning/flowSupport';
import { FlowValidationMixin } from 'c/coreUtilityFlowValidation';

export default class CoreFlowSlider extends FlowValidationMixin(LightningElement) {
    @api value = 50;
    @api label = '';
    @api questionNumber = '1';
    @api max = 99;
    @api min = 1;
    @api step = 1;
    @api disabled = false;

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
        /* slider has no constraint validation */
    }

    handleChange(event) {
        this.markInteracted();
        this.dispatchEvent(new FlowAttributeChangeEvent('value', event.detail.value));
    }
}
