import { LightningElement, api } from 'lwc';
import { FlowAttributeChangeEvent } from 'lightning/flowSupport';
import { loadScript, loadStyle } from 'lightning/platformResourceLoader';
import { FlowValidationMixin } from 'c/coreUtilityFlowValidation';

import coreIntlTelInputJs from '@salesforce/resourceUrl/coreIntlTelInputJs';
import coreIntlTelInputUtils from '@salesforce/resourceUrl/coreIntlTelInputUtils';
import coreIntlTelInputCss from '@salesforce/resourceUrl/coreIntlTelInputCss';

/** intl-tel-input / libphonenumber validation error codes */
const PHONE_ERROR_DEFAULTS = [
    'Invalid number.',
    'Invalid country code.',
    'Too short.',
    'Too long.',
    'Invalid number.'
];

export default class CoreFlowTel extends FlowValidationMixin(LightningElement) {
    _surfaceInternalError = false;
    _resourcesReady = false;
    _iti = null;
    _itiInitComplete = false;
    /** Last `value` seen from Flow; avoids overwriting local edits before Flow catches up. */
    _lastSeenFlowValue;

    @api value = '';
    /** National-format number for the selected country (libphonenumber). */
    @api nationalValue = '';
    @api label = '';
    @api questionNumber = '1';
    @api required = false;
    @api disabled = false;
    @api readonly = false;
    @api placeholder = '';
    @api fieldLevelHelp;
    @api messageWhenValueMissing = 'Complete this field.';
    @api messageWhenInvalidNumber = 'Enter a valid phone number.';

    get externalErrorOnly() {
        return (this._externalError && String(this._externalError).trim()) || '';
    }

    get isAnswered() {
        return this.value !== null && this.value !== undefined && String(this.value).trim() !== '';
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

    get autocompleteAttr() {
        return 'off';
    }

    get requiredAria() {
        return this.required ? 'true' : 'false';
    }

    get ariaInvalid() {
        return this.validationMessage ? 'true' : 'false';
    }

    connectedCallback() {
        loadStyle(this, coreIntlTelInputCss)
            .then(() => loadScript(this, coreIntlTelInputUtils))
            .then(() => loadScript(this, coreIntlTelInputJs))
            .then(() => {
                this._resourcesReady = true;
                return Promise.resolve();
            })
            .then(() => this._tryInitIti())
            .catch((e) => {
                // eslint-disable-next-line no-console
                console.error('coreFlowTel: failed to load intl-tel-input resources', e);
            });
    }

    renderedCallback() {
        if (this._resourcesReady) {
            this._tryInitIti();
        }
        if (this._iti && this._itiInitComplete) {
            this._syncFromFlowIfChanged();
            this._syncDomState();
        }
    }

    disconnectedCallback() {
        this._destroyIti();
    }

    /** @param {Event} _evt */
    handleCountryChange = (_evt) => {
        this.markInteracted();
        this._syncOutputsToFlow();
    };

    /** @param {Event} _evt */
    handlePhoneInput = (_evt) => {
        this.markInteracted();
        this._syncOutputsToFlow();
    };

    /** @param {Event} _evt */
    handlePhoneBlur = (_evt) => {
        this.markInteracted();
        this._syncOutputsToFlow();
    };

    getInternalError() {
        const input = this.refs?.phoneInput;
        if (!input) {
            return null;
        }
        const trimmed = (input.value || '').trim();
        if (this.required && !trimmed) {
            return (this.messageWhenValueMissing && String(this.messageWhenValueMissing).trim()) || 'Complete this field.';
        }
        if (!trimmed) {
            return null;
        }
        if (!this._iti || !window.intlTelInputUtils) {
            return null;
        }
        const valid = this._iti.isValidNumber();
        if (valid === true) {
            return null;
        }
        if (valid === null) {
            return null;
        }
        const code = this._iti.getValidationError();
        if (typeof code === 'number' && code >= 0 && code < PHONE_ERROR_DEFAULTS.length) {
            const msg = PHONE_ERROR_DEFAULTS[code];
            return msg || this.messageWhenInvalidNumber;
        }
        return (this.messageWhenInvalidNumber && String(this.messageWhenInvalidNumber).trim()) || 'Invalid number.';
    }

    applyInnerReportValidity() {
        this._surfaceInternalError = true;
    }

    _destroyIti() {
        if (this._iti) {
            const input = this.refs?.phoneInput;
            if (input) {
                input.removeEventListener('countrychange', this.handleCountryChange);
                input.removeEventListener('input', this.handlePhoneInput);
                input.removeEventListener('blur', this.handlePhoneBlur);
            }
            try {
                this._iti.destroy();
            } catch (e) {
                /* ignore */
            }
            this._iti = null;
            this._itiInitComplete = false;
            this._lastSeenFlowValue = undefined;
        }
    }

    _tryInitIti() {
        if (!this._resourcesReady) {
            return;
        }
        const input = this.refs?.phoneInput;
        if (!input || this._iti) {
            return;
        }
        if (typeof window.intlTelInput !== 'function') {
            return;
        }

        this._iti = window.intlTelInput(input, {
            utilsScript: `${coreIntlTelInputUtils}`,
            initialCountry: 'us',
            preferredCountries: ['us'],
            separateDialCode: true,
            nationalMode: true,
            formatOnDisplay: true,
            autoPlaceholder: 'polite',
            allowDropdown: !(this.disabled || this.readonly),
            showFlags: true
        });

        input.addEventListener('countrychange', this.handleCountryChange);
        input.addEventListener('input', this.handlePhoneInput);
        input.addEventListener('blur', this.handlePhoneBlur);

        this._syncDomState();

        this._iti.promise
            .then(() => {
                this._itiInitComplete = true;
                this._syncFromFlowIfChanged();
                this._syncOutputsToFlow(true);
            })
            .catch(() => {
                this._itiInitComplete = false;
            });
    }

    _syncFromFlowIfChanged() {
        if (!this._iti || !this._itiInitComplete) {
            return;
        }
        const flowVal = this.value == null ? '' : String(this.value);
        if (this._lastSeenFlowValue === flowVal) {
            return;
        }
        this._lastSeenFlowValue = flowVal;
        if (flowVal.trim()) {
            this._iti.setNumber(flowVal);
        } else {
            this._iti.setNumber('');
        }
    }

    _syncDomState() {
        const input = this.refs?.phoneInput;
        if (!input) {
            return;
        }
        input.disabled = this.disabled === true;
        input.readOnly = this.readonly === true;
        if (this.placeholder) {
            input.setAttribute('placeholder', this.placeholder);
        }
    }

    /**
     * Push E.164 (`value`) and national (`nationalValue`) to Flow.
     * @param {boolean} [force=false] When true, dispatch even if attributes already match.
     */
    _syncOutputsToFlow(force = false) {
        if (!this._iti || !window.intlTelInputUtils) {
            return;
        }
        const nf = window.intlTelInputUtils.numberFormat;
        const e164 = this._iti.getNumber(nf.E164) || '';
        const national = this._iti.getNumber(nf.NATIONAL) || '';

        if (force || e164 !== this.value) {
            this.dispatchEvent(new FlowAttributeChangeEvent('value', e164));
        }
        if (force || national !== this.nationalValue) {
            this.dispatchEvent(new FlowAttributeChangeEvent('nationalValue', national));
        }
    }
}
