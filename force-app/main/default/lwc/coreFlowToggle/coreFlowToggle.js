import { LightningElement, api } from 'lwc';
import { FlowAttributeChangeEvent } from 'lightning/flowSupport';
import { FlowValidationMixin } from 'c/coreUtilityFlowValidation';

export default class CoreFlowToggle extends FlowValidationMixin(LightningElement) {
    @api checked = false;
    @api label = '';
    @api questionNumber = '1';
    @api disabled = false;
    @api messageToggleActive = 'Active';
    @api messageToggleInactive = 'Inactive';

    get externalErrorOnly() {
        return (this._externalError && String(this._externalError).trim()) || '';
    }

    get isAnswered() {
        return this._hasInteracted;
    }

    getInternalError() {
        return null;
    }

    applyInnerReportValidity() {
        this.template.querySelector('c-core-internal-input-base')?.reportValidity();
    }

    handleValueChange(event) {
        this.markInteracted();
        this.dispatchEvent(new FlowAttributeChangeEvent('checked', event.detail.checked));
    }
}
