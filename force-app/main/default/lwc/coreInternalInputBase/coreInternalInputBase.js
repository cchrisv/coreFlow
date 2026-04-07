import { LightningElement, api } from 'lwc';

const LAYOUT_FULL_WIDTH = 12;
const LAYOUT_HALF_WIDTH = 6;

/**
 * Shared lightning-input wrapper inside coreMoleculeQuestionField (not Flow-exposed).
 */
export default class CoreInternalInputBase extends LightningElement {
    /** @type {string} */
    @api type = 'text';

    /** @type {any} */
    @api value;

    /** @type {boolean} */
    @api checked = false;

    /** @type {string} */
    @api label = '';

    /** @type {string} */
    @api questionNumber = '+';

    /** @type {boolean} */
    @api required = false;

    /** @type {boolean} */
    @api disabled = false;

    /** @type {boolean} */
    @api readonly = false;

    /** @type {string} */
    @api placeholder = '';

    /** @type {string|undefined} */
    @api fieldLevelHelp;

    /** @type {string|undefined} */
    @api autocomplete;

    /** @type {string|undefined} */
    @api errorMessage;

    /** @type {number} */
    @api size = LAYOUT_FULL_WIDTH;

    /** @type {number} */
    @api mediumDeviceSize = LAYOUT_HALF_WIDTH;

    /** @type {number|undefined} */
    @api largeDeviceSize;

    /** @type {string} */
    @api padding = 'around-x-small';

    /** @type {boolean} */
    @api answered = false;

    // Text-like (camelCase public API per @lwc/lwc/valid-api)
    /** @type {number|undefined} */
    @api maxLength;
    /** @type {number|undefined} */
    @api minLength;
    /** @type {string|undefined} */
    @api pattern;

    // Number / date-like
    /** @type {any} */
    @api min;
    /** @type {any} */
    @api max;
    /** @type {number|string|undefined} */
    @api step;

    /** @type {string|undefined} */
    @api formatter;

    /** @type {string|undefined} */
    @api dateStyle;

    /** @type {string|undefined} */
    @api timeStyle;

    /** @type {string|undefined} */
    @api timezone;

    /** @type {number|undefined} */
    @api timeStepMinutes;

    /** @type {boolean|undefined} */
    @api multiple;

    // Toggle
    /** @type {string|undefined} */
    @api messageToggleActive;
    /** @type {string|undefined} */
    @api messageToggleInactive;

    // Messages
    /** @type {string|undefined} */
    @api messageWhenValueMissing;
    /** @type {string|undefined} */
    @api messageWhenTooShort;
    /** @type {string|undefined} */
    @api messageWhenTooLong;
    /** @type {string|undefined} */
    @api messageWhenPatternMismatch;
    /** @type {string|undefined} */
    @api messageWhenBadInput;
    /** @type {string|undefined} */
    @api messageWhenTypeMismatch;
    /** @type {string|undefined} */
    @api messageWhenRangeOverflow;
    /** @type {string|undefined} */
    @api messageWhenRangeUnderflow;
    /** @type {string|undefined} */
    @api messageWhenStepMismatch;

    get isToggle() {
        return this.type === 'toggle';
    }

    get inputValue() {
        if (this.isToggle) {
            return null;
        }
        return this.value;
    }

    get inputChecked() {
        if (this.isToggle) {
            return this.checked;
        }
        return null;
    }

    /**
     * @returns {boolean}
     */
    @api
    checkValidity() {
        const el = this.refs.input;
        if (!el) {
            return true;
        }
        return el.checkValidity();
    }

    /**
     * @returns {boolean}
     */
    @api
    reportValidity() {
        const el = this.refs.input;
        if (!el) {
            return true;
        }
        return el.reportValidity();
    }

    /**
     * @returns {string}
     */
    @api
    getValidationMessage() {
        const el = this.refs.input;
        if (!el || el.checkValidity()) {
            return '';
        }
        return el.validationMessage || '';
    }

    handleChange(event) {
        const el = event.target;
        const out = this.isToggle ? el.checked : el.value;
        let detail;
        if (this.isToggle) {
            detail = { checked: el.checked, value: out };
        } else {
            detail = { value: out };
        }
        this.dispatchEvent(
            new CustomEvent('valuechange', {
                bubbles: true,
                composed: true,
                detail
            })
        );
    }

    handleCommit(event) {
        const el = event.target;
        this.dispatchEvent(
            new CustomEvent('valuecommit', {
                bubbles: true,
                composed: true,
                detail: { value: el.value }
            })
        );
    }
}
