import { LightningElement, api } from 'lwc';
import { FlowAttributeChangeEvent } from 'lightning/flowSupport';
import { FlowValidationMixin } from 'c/coreUtilityFlowValidation';

export default class CoreFlowTextArea extends FlowValidationMixin(LightningElement) {
    @api value = '';
    @api label = '';
    @api questionNumber = '1';
    @api required = false;
    @api placeholder = '';
    @api maxLength;
    @api minLength;
    @api messageWhenValueMissing = 'Complete this field.';

    get externalErrorOnly() {
        return (this._externalError && String(this._externalError).trim()) || '';
    }

    get isAnswered() {
        return this.value !== null && this.value !== undefined && String(this.value).trim() !== '';
    }

    getInternalError() {
        const ta = this.template.querySelector('lightning-textarea');
        if (!ta || ta.checkValidity()) {
            return null;
        }
        return ta.validationMessage || null;
    }

    applyInnerReportValidity() {
        this.template.querySelector('lightning-textarea')?.reportValidity();
    }

    handleChange(event) {
        this.markInteracted();
        this.dispatchEvent(new FlowAttributeChangeEvent('value', event.detail.value));
    }
}
