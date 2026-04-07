import { LightningElement, api, track } from 'lwc';
import { FlowAttributeChangeEvent } from 'lightning/flowSupport';
import { FlowValidationMixin } from 'c/coreUtilityFlowValidation';
import QUICKCHOICE_IMAGES from '@salesforce/resourceUrl/Quickchoice_Images';
import {
    normalizeInputMode,
    DATA_SOURCE_MODES,
    buildVisualCardItems,
    allLabelsAndValuesFromOptions,
    INPUT_MODE_LABELS
} from 'c/coreFlowDataSourceUtils';

export default class CoreFlowQuickChoice extends FlowValidationMixin(LightningElement) {
    @api masterLabel = '';
    @api questionNumber = '1';
    @api fieldLevelHelp;
    @api style_width = 320;
    @api required = false;
    @api disabled = false;
    @api messageWhenValueMissing = 'Please make a selection.';

    @api displayMode = 'Picklist';
    @api inputMode = INPUT_MODE_LABELS.SINGLE_COLLECTION;
    @api isMultiSelect = false;

    /** @type {string[]|undefined} */
    @api choiceLabels;
    /** @type {string[]|undefined} */
    @api choiceValues;
    /** @type {string[]|undefined} */
    @api choiceIcons;

    @api objectName;
    @api fieldName;
    @api recordTypeId;
    @api isDependentPicklist = false;
    @api controllingValuePicklist;
    @api controllingValueCheckbox;
    @api allowNone = false;
    @api sortList = false;

    @api objectApiName;
    @api displayFieldName;
    @api subtitleFieldName;
    @api valueFieldName;
    @api additionalFields;
    @api whereClause;
    @api filterFieldName;
    @api filterFieldValue;

    @api includeIcons = false;
    @api iconSize = 'medium';
    @api numberOfColumns = '1';
    @api makeResponsive = false;
    @api useRichText = false;

    /** @type {string[]} */
    _selectedValues = [];

    _selectedLabel = '';

    /** @type {{ label: string, value: string }[]} */
    @track _engineListOptions = [];

    /** @type {string[]} */
    _allValues = [];
    /** @type {string[]} */
    _allLabels = [];

    @api get value() {
        return this._selectedValues;
    }

    set value(v) {
        if (Array.isArray(v)) {
            this._selectedValues = v.map((x) => (x == null ? '' : String(x)));
        } else if (v == null || v === '') {
            this._selectedValues = [];
        } else {
            this._selectedValues = [String(v)];
        }
        this.syncSelectedLabelFromListOptions();
    }

    @api get selectedLabel() {
        return this._selectedLabel || '';
    }

    set selectedLabel(v) {
        this._selectedLabel = v == null ? '' : String(v);
    }

    @api get allValues() {
        return this._allValues;
    }

    set allValues(v) {
        this._allValues = Array.isArray(v) ? v : [];
    }

    @api get allLabels() {
        return this._allLabels;
    }

    set allLabels(v) {
        this._allLabels = Array.isArray(v) ? v : [];
    }

    get externalErrorOnly() {
        return (this._externalError && String(this._externalError).trim()) || '';
    }

    get isAnswered() {
        return this._selectedValues.length > 0;
    }

    get multiSelectActive() {
        return (
            this.isMultiSelect === true || this.isMultiSelect === 'true' || this.isMultiSelect === 'CB_TRUE'
        );
    }

    get showVisual() {
        const d = (this.displayMode && String(this.displayMode)) || '';
        return d === 'Visual' || d === 'Card';
    }

    get showPicklist() {
        return (this.displayMode && String(this.displayMode)) === 'Picklist';
    }

    get showRadio() {
        return !this.showPicklist && !this.showVisual;
    }

    get showEngine() {
        return !this.showVisual;
    }

    get bodyClass() {
        const r =
            this.makeResponsive === true ||
            this.makeResponsive === 'true' ||
            this.makeResponsive === 'CB_TRUE';
        return `qc-body${r ? ' qc-responsive' : ''}`;
    }

    get visualRows() {
        return this.visualItems.map((item, i) => ({
            ...item,
            domId: `qcvis_${i}`
        }));
    }

    get inputStyle() {
        const w = this.style_width != null ? Number(this.style_width) : 320;
        if (w && !Number.isNaN(w)) {
            return `max-width: ${w}px`;
        }
        return '';
    }

    get dualColumns() {
        return String(this.numberOfColumns) === '2' && this.showVisual;
    }

    get gridClass() {
        return this.dualColumns
            ? 'slds-form-element__control slds-grid slds-gutters_medium slds-wrap slds-grid_vertical-align-center'
            : 'slds-form-element__control';
    }

    get columnClass() {
        return this.dualColumns
            ? 'slds-visual-picker slds-visual-picker_vertical slds-col slds-size_1-of-2'
            : 'slds-visual-picker slds-visual-picker_vertical';
    }

    get resolvedListOptions() {
        if (this.showVisual) {
            return [];
        }
        const mode = normalizeInputMode(this.inputMode);
        if (mode === DATA_SOURCE_MODES.VISUAL_TEXT_BOX) {
            return [];
        }
        return this._engineListOptions;
    }

    get visualItems() {
        if (normalizeInputMode(this.inputMode) !== DATA_SOURCE_MODES.VISUAL_TEXT_BOX) {
            return [];
        }
        const include =
            this.includeIcons === true || this.includeIcons === 'true' || this.includeIcons === 'CB_TRUE';
        return buildVisualCardItems(
            this.choiceLabels,
            this.choiceValues,
            this.choiceIcons,
            include,
            QUICKCHOICE_IMAGES
        );
    }

    get comboboxValue() {
        return this._selectedValues.length ? this._selectedValues[0] : '';
    }

    get dualListboxValue() {
        return this._selectedValues.filter((x) => x.length > 0);
    }

    get dualListMin() {
        return this.required ? 1 : 0;
    }

    get checkboxGroupValue() {
        return this.dualListboxValue;
    }

    get radioGroupValue() {
        return this.comboboxValue;
    }

    handleOptionsResolved(event) {
        const d = event.detail || {};
        this._engineListOptions = Array.isArray(d.options) ? d.options : [];
        this.emitAllOutputsIfChanged();
        this.syncSelectedLabelFromListOptions();
    }

    /** @type {string} */
    _lastOptionsSignature = '';
    /** @type {string} */
    _lastVisualSignature = '';

    renderedCallback() {
        const mode = normalizeInputMode(this.inputMode);
        if (mode === DATA_SOURCE_MODES.VISUAL_TEXT_BOX) {
            const sig = JSON.stringify(this.visualItems);
            if (sig !== this._lastVisualSignature) {
                this._lastVisualSignature = sig;
                this.emitAllOutputs();
            }
        } else if (!this.showVisual) {
            this.emitAllOutputsIfChanged();
        }
        if (!this.showVisual) {
            return;
        }
        const inputs = this.template.querySelectorAll('input.qc-visual-input');
        if (this.multiSelectActive) {
            const sel = new Set(this._selectedValues);
            inputs.forEach((r) => {
                r.checked = sel.has(r.value);
            });
        } else if (this._selectedValues.length) {
            const v = this._selectedValues[0];
            inputs.forEach((r) => {
                r.checked = r.value === v;
            });
        }
    }

    emitAllOutputsIfChanged() {
        if (this.showVisual) {
            return;
        }
        const opts = this.resolvedListOptions;
        const sig = JSON.stringify(opts);
        if (sig === this._lastOptionsSignature) {
            return;
        }
        this._lastOptionsSignature = sig;
        this.emitAllOutputs();
    }

    emitAllOutputs() {
        const mode = normalizeInputMode(this.inputMode);
        let allLabels;
        let allValues;
        if (mode === DATA_SOURCE_MODES.VISUAL_TEXT_BOX) {
            const items = this.visualItems;
            allLabels = items.map((i) => i.name);
            allValues = items.map((i) => i.description);
        } else {
            const pair = allLabelsAndValuesFromOptions(this.resolvedListOptions);
            allLabels = pair.allLabels;
            allValues = pair.allValues;
        }
        this._allValues = allValues;
        this._allLabels = allLabels;
        this.dispatchEvent(new FlowAttributeChangeEvent('allValues', allValues));
        this.dispatchEvent(new FlowAttributeChangeEvent('allLabels', allLabels));
    }

    syncSelectedLabelFromListOptions() {
        if (this.showVisual) {
            return;
        }
        if (!this._selectedValues.length) {
            return;
        }
        const first = this._selectedValues[0];
        const opts = this.resolvedListOptions;
        const found = (opts || []).find((o) => o.value === first);
        if (found && found.label) {
            this._selectedLabel = this.multiSelectActive ? this._selectedValues.map(String).join(', ') : found.label;
            this.dispatchEvent(new FlowAttributeChangeEvent('selectedLabel', this._selectedLabel));
        }
    }

    dispatchValue() {
        this.dispatchEvent(new FlowAttributeChangeEvent('value', [...this._selectedValues]));
    }

    handleComboboxChange(event) {
        this.markInteracted();
        const v = event.detail.value;
        this._selectedValues = v == null || v === '' ? [] : [String(v)];
        this.syncSelectedLabelFromListOptions();
        this.dispatchValue();
    }

    handleDualListChange(event) {
        this.markInteracted();
        const v = event.detail.value;
        this._selectedValues = Array.isArray(v) ? v.map(String) : [];
        this.syncSelectedLabelFromListOptions();
        this.dispatchValue();
    }

    handleRadioChange(event) {
        this.markInteracted();
        const v = event.detail.value;
        this._selectedValues = v == null || v === '' ? [] : [String(v)];
        this.syncSelectedLabelFromListOptions();
        this.dispatchValue();
    }

    handleCheckboxGroupChange(event) {
        this.markInteracted();
        const v = event.detail.value;
        this._selectedValues = Array.isArray(v) ? v.map(String) : [];
        this.syncSelectedLabelFromListOptions();
        this.dispatchValue();
    }

    handleVisualChange(event) {
        this.markInteracted();
        const v = event.target.value;
        const checked = event.target.checked === true;
        if (this.multiSelectActive) {
            const set = new Set(this._selectedValues);
            if (checked) {
                set.add(v);
            } else {
                set.delete(v);
            }
            this._selectedValues = [...set];
        } else {
            this._selectedValues = v ? [String(v)] : [];
        }
        const item = this.visualItems.find((i) => i.value === v || i.name === v);
        if (item && !this.multiSelectActive) {
            this._selectedLabel = item.name;
            this.dispatchEvent(new FlowAttributeChangeEvent('selectedLabel', this._selectedLabel));
        } else if (this.multiSelectActive) {
            this._selectedLabel = this._selectedValues.join(', ');
            this.dispatchEvent(new FlowAttributeChangeEvent('selectedLabel', this._selectedLabel));
        }
        this.dispatchValue();
    }

    getInternalError() {
        if (this.showPicklist && !this.multiSelectActive) {
            const box = this.template.querySelector('lightning-combobox');
            if (box && !box.checkValidity()) {
                return box.validationMessage || this.messageWhenValueMissing;
            }
        } else if (this.showPicklist && this.multiSelectActive) {
            const box = this.template.querySelector('lightning-dual-listbox');
            if (box && !box.checkValidity()) {
                return box.validationMessage || this.messageWhenValueMissing;
            }
            if (this.required && this.dualListboxValue.length === 0) {
                return this.messageWhenValueMissing;
            }
        } else if (this.showRadio && !this.multiSelectActive) {
            const rg = this.template.querySelector('lightning-radio-group');
            if (rg && !rg.checkValidity()) {
                return rg.validationMessage || this.messageWhenValueMissing;
            }
        } else if (this.showRadio && this.multiSelectActive) {
            const cg = this.template.querySelector('lightning-checkbox-group');
            if (cg && !cg.checkValidity()) {
                return cg.validationMessage || this.messageWhenValueMissing;
            }
            if (this.required && this.checkboxGroupValue.length === 0) {
                return this.messageWhenValueMissing;
            }
        } else if (this.required && this._selectedValues.length === 0) {
            return this.messageWhenValueMissing;
        }
        return null;
    }

    applyInnerReportValidity() {
        this.template.querySelector('lightning-combobox')?.reportValidity();
        this.template.querySelector('lightning-dual-listbox')?.reportValidity();
        this.template.querySelector('lightning-radio-group')?.reportValidity();
        this.template.querySelector('lightning-checkbox-group')?.reportValidity();
    }
}
