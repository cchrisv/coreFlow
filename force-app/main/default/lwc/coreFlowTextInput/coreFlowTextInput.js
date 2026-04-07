import { LightningElement, api } from 'lwc';
import { FlowAttributeChangeEvent } from 'lightning/flowSupport';
import { FlowValidationMixin } from 'c/coreUtilityFlowValidation';

export default class CoreFlowTextInput extends FlowValidationMixin(LightningElement) {
    @api value = '';
    @api label = '';
    @api questionNumber = '1';
    @api required = false;
    @api disabled = false;
    @api readonly = false;
    @api placeholder = '';
    @api fieldLevelHelp;
    /** @type {boolean|string} Boolean in Flow; legacy screens may still pass a string token. */
    @api autocomplete = false;
    @api maxLength = 255;
    @api minLength = 0;
    @api pattern;
    @api messageWhenValueMissing = 'Complete this field.';
    @api messageWhenTooShort;
    @api messageWhenTooLong;
    @api messageWhenPatternMismatch;
    @api messageWhenBadInput;

    /** Maps Flow boolean (or legacy string hints) to lightning-input autocomplete. */
    get autocompleteForDom() {
        const a = this.autocomplete;
        if (a === true || a === 'true' || a === 'CB_TRUE') {
            return 'on';
        }
        if (typeof a === 'string' && a.trim() !== '' && a !== 'off' && a !== 'false') {
            return 'on';
        }
        return 'off';
    }

    get externalErrorOnly() {
        return (this._externalError && String(this._externalError).trim()) || '';
    }

    get isAnswered() {
        return this.value !== null && this.value !== undefined && String(this.value).trim() !== '';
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
        this.dispatchEvent(new FlowAttributeChangeEvent('value', event.detail.value));
    }
}
