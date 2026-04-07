import { LightningElement, api } from 'lwc';
import { FlowAttributeChangeEvent } from 'lightning/flowSupport';
import { FlowValidationMixin } from 'c/coreUtilityFlowValidation';

export default class CoreFlowNumber extends FlowValidationMixin(LightningElement) {
    @api value;
    @api label = '';
    @api questionNumber = '1';
    @api required = false;
    @api disabled = false;
    @api readonly = false;
    @api placeholder = '';
    @api fieldLevelHelp;
    @api min;
    @api max;
    @api step;
    @api formatter;
    @api messageWhenValueMissing = 'Complete this field.';
    @api messageWhenRangeOverflow;
    @api messageWhenRangeUnderflow;
    @api messageWhenStepMismatch;
    @api messageWhenBadInput;

    get externalErrorOnly() {
        return (this._externalError && String(this._externalError).trim()) || '';
    }

    get isAnswered() {
        return this.value !== null && this.value !== undefined && String(this.value) !== '';
    }

    getInternalError() {
        const base = this.template.querySelector('c-core-internal-input-base');
        if (!base) {
            return null;
        }
        const msg = base.getValidationMessage();
        return msg && msg.trim() ? msg.trim() : null;
    }

    applyInnerReportValidity() {
        this.template.querySelector('c-core-internal-input-base')?.reportValidity();
    }

    handleValueChange(event) {
        this.markInteracted();
        const v = event.detail.value;
        const num = v === '' || v === null || v === undefined ? null : Number(v);
        this.dispatchEvent(new FlowAttributeChangeEvent('value', num));
    }
}
