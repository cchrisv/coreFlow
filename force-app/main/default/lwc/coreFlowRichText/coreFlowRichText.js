import { LightningElement, api } from 'lwc';
import { FlowAttributeChangeEvent } from 'lightning/flowSupport';
import { FlowValidationMixin } from 'c/coreUtilityFlowValidation';

export default class CoreFlowRichText extends FlowValidationMixin(LightningElement) {
    _surfaceInternalError = false;

    @api value = '';
    @api label = '';
    @api questionNumber = '1';
    @api placeholder = '';
    @api variant = 'bottom-toolbar';
    @api disabledCategories = 'FORMAT_TEXT';
    @api required = false;
    @api messageWhenValueMissing = 'Complete this field.';

    get externalErrorOnly() {
        return (this._externalError && String(this._externalError).trim()) || '';
    }

    get isAnswered() {
        const plain = (this.value || '').replace(/<[^>]*>/gu, '').trim();
        return plain.length > 0;
    }

    get validationMessage() {
        const ext = this.externalErrorOnly;
        if (ext) {
            return ext;
        }
        if (!this._surfaceInternalError && !this._hasInteracted) {
            return '';
        }
        return this.getInternalError() || '';
    }

    getInternalError() {
        if (!this.required) {
            return null;
        }
        const plain = (this.value || '').replace(/<[^>]*>/gu, '').trim();
        if (!plain) {
            return this.messageWhenValueMissing || 'Complete this field.';
        }
        return null;
    }

    applyInnerReportValidity() {
        this._surfaceInternalError = true;
    }

    handleChange(event) {
        this.markInteracted();
        this.dispatchEvent(new FlowAttributeChangeEvent('value', event.detail.value));
    }
}
