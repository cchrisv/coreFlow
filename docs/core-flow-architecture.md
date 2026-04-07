# Core Flow LWC architecture

This document describes **core** Lightning web components built for **Salesforce Flow screen fields**: how they run at runtime, how **Flow Builder** configures them via the shared **custom property editor (CPE)**, and how **Apex** supports lookups, datasets, and metadata pickers. It ends with **conventions and a checklist** for adding new core screen components.

---

## Naming conventions

| Artifact | Convention | Examples |
|----------|------------|----------|
| Flow screen field LWC | `coreFlow` + PascalCase feature | `coreFlowTextInput`, `coreFlowRecordPicker` |
| CPE-only / builder helpers | `coreFlowCpe` + PascalCase | `coreFlowCpeDataSource` |
| Shared UI building blocks | `core` + layer + PascalCase | `coreMoleculeQuestionField`, `coreOrganismCustomLookup`, `coreInternalInputBase` |
| Flow utilities (no UI) | `coreUtility` + PascalCase | `coreUtilityFlowValidation`, **`coreUtilityFlowChoiceEngine`** |
| Shared JS modules (no bundle UI) | `coreFlow` + camel feature + `Utils` | `coreFlowDataSourceUtils`, `coreFlowResourcePickerUtils` |
| Apex | `Core` + PascalCase + `Controller` / `Test` | **`CoreFlowChoiceEngineController`**, `CoreFlowChoiceEngineControllerTest` |

**Schema key rule:** The CPE’s `schemaData.js` entry key **must equal** the LWC **bundle API name** (e.g. `coreFlowTel`), which is what `resolveSchemaKey()` ultimately matches after Flow normalizes `c:coreFlowTel` / namespace prefixes.

---

## High-level picture

```mermaid
flowchart TB
  subgraph runtime [Flow runtime screen]
    SF[Flow Screen Field instance]
    SF --> coreFlow[coreFlow* screen LWC]
    coreFlow --> ENG[coreUtilityFlowChoiceEngine optional]
    coreFlow --> MQF[coreMoleculeQuestionField optional]
    coreFlow --> SLDS[lightning-input / picker / custom UI]
    coreFlow --> FVM[FlowValidationMixin validate/reportValidity]
  end

  subgraph builder [Flow Builder CPE]
    CPE[coreFlowPropertyEditor]
    SD[schemaData.js SCHEMAS]
    CPE --> SD
    CPE --> RP[coreFlowResourcePicker]
    CPE --> CPE_DS[coreFlowCpeDataSource]
    CPE_DS --> OLU[coreOrganismCustomLookup]
    RP --> ApexCE[CoreFlowChoiceEngineController]
    CPE_DS --> ApexCE
  end

  ENG --> ApexCE
  coreFlow --> ApexCE2[CoreFlowChoiceEngineController coreFlowLookup search/validate]
  ApexCE2 -.-> coreFlow
```

- **Runtime:** Flow passes configured **input properties** as `@api` values. Choice-style screen fields embed **`coreUtilityFlowChoiceEngine`** for collections, picklist `@wire`, and SOQL/SOSL dataset resolution (`optionsresolved` event). **`coreFlowLookup`** uses the **engine** for collection / picklist / visual-text modes (search filters normalized `{label,value}` client-side) and **Apex** for **SOQL / SOSL** server search plus dataset validation.
- **Builder:** `configurationEditor="c-core-flow-property-editor"` on each screen component’s `lightning__FlowScreen` target. The editor reads **`schemaData.SCHEMAS[componentKey]`** to render accordions, **`coreFlowResourcePicker`** for merge-field-aware inputs, and optional embedded **`coreFlowCpeDataSource`** (including **SOQL / SOSL** dataset panels and legacy lookup configuration merged into this CPE).

---

## Custom property editor (CPE)

### `coreFlowPropertyEditor`

- **Role:** Single property editor wired to **all** core Flow screen LWCs via `configurationEditor="c-core-flow-property-editor"`.
- **Inputs (Flow-provided):** `builderContext`, `elementInfo`, `inputVariables`, `automaticOutputVariables`.
- **Behavior:**
  - Resolves which schema applies using **`resolveSchemaKey(elementInfo, builderContext)`** (handles delayed hydration of `builderContext.screens` with a short retry).
  - Renders **accordion sections** from **`getActiveSections(schemaKey)`**; each section lists **plain properties** (inputs, comboboxes, text areas) or embeds **`coreFlowCpeDataSource`** where configured.
  - Emits **`configuration_editor_input_value_changed`** with `{ name, newValue, newValueDataType }` when a control changes.
- **`validate()` (builder save):**
  - Merge-field validity on **`c-core-flow-resource-picker`** (`reportValidity`).
  - Optional **regex** check for `pattern` when set.
  - **`editorRequired`** properties from the schema (non-empty before save).
  - Delegates to **`coreFlowCpeDataSource.validate()`** when that section is present.

### `schemaData.js`

- **`SCHEMAS`:** Map from component key (e.g. `coreFlowEmail`) → `{ sections: [...] }`.
- **Section shape:** `key`, `label`, `expanded`, optional `properties` (`FlowPropDef[]`), optional `component` + `componentConfig`.
- **`FlowPropDef` highlights:**
  - `supportsResource: true` → rendered as **`coreFlowResourcePicker`** (Flow variables + merge syntax).
  - `compact: true` on Boolean → toggles grouped in a compact grid.
  - `editorRequired: true` → required in CPE + described help via `description` (shown as visible hint text under the control).
- **Reusable configs:** `CPE_DATA_SOURCE_STANDARD`, `CPE_DATA_SOURCE_QUICK_CHOICE`, **`CPE_DATA_SOURCE_LOOKUP`** (same six **Input Mode** choices as **`CPE_DATA_SOURCE_STANDARD`** for **`coreFlowLookup`**; no display / card extras), **`PATTERN_PROP`** for shared URL/text pattern editing.

### `coreFlowResourcePicker` (+ `coreFlowResourcePickerUtils`)

- **Role:** Flow Builder control to pick resources or type `{!...}` literals when **`allowHardCodeReference`** is set.
- **Apex:** **`CoreFlowChoiceEngineController.getObjectFields`** for relationship drilling in the picker.

### `coreFlowCpeDataSource`

- **Role:** Editor for **choice-style** data sources shared by Combobox, Radio, Checkbox Group, Dual Listbox, Quick Choice, and **lookup dataset** (object, display/subtitle/value fields, additional fields, validate).
- **Modes:** Single collection, dual labels/values, picklist field (with dependent picklist, record type, etc.), visual text box (Quick Choice only with expanded config), **SOQL Lookup**, **SOSL Search**.
- **Apex:** **`CoreFlowChoiceEngineController`**: design-time search helpers (`searchSObjectTypes`, `searchPicklistFieldsForObject`, `searchLookupDatasetFieldsForObject`, …) and **`validateLookupConfigurationDetailed`** for dataset validation.
- **UI:** **`coreOrganismCustomLookup`** for object/field rows (**`ChoiceOption`**: `value`/`label` normalized to `id`/`title` in the organism); **`coreFlowResourcePicker`** for collection inputs.
- **`validate()`:** Enforces non-empty collections / object+field / dependent controlling values / SOQL-SOSL dataset fields; merge-field checks on nested resource pickers.

### `coreFlowCpeCheckbox`

- Small **CB_TRUE / CB_FALSE** string toggle helper for Flow checkbox wiring where used; not the main schema driver.

### Help text in the CPE

Flow Builder often does not run **`lightning-helptext`** / **`field-level-help`** popovers reliably. Core CPEs prefer **visible** **`slds-form-element__help`** text (property editor, resource picker, organism lookup, data-source panels).

---

## Runtime choice engine: `coreUtilityFlowChoiceEngine`

- **Role:** Headless LWC (`isExposed=false`) imported by choice **screen** components.
- **Resolves** `{ label, value }[]` from: collections, **`getPicklistValuesByRecordType`**, **`getRecords`** (SOQL dataset / SOSL fallback without search term), **`getSoslSearchResults`** when mode is SOSL and `soslSearchTerm` length ≥ 2.
- **Event:** `optionsresolved` — `detail: { options, loading }`.
- **Apex:** **`CoreFlowChoiceEngineController`**.

---

## Runtime validation: `coreUtilityFlowValidation`

**`FlowValidationMixin`** implements the Flow screen contract:

- **`validate()`** → `{ isValid, errorMessage }` combining Flow **`setCustomValidity`** messages and subclass **`getInternalError()`**.
- **`reportValidity()`** surfaces cached external errors and may call **`applyInnerReportValidity()`** on the inner native/Lightning control.

Screen components that need “Next” / validation behavior extend this mixin and implement **`getInternalError()`** (and optionally **`applyInnerReportValidity`**).

---

## Shared UI primitives

| LWC | Role |
|-----|------|
| **`coreMoleculeQuestionField`** | Layout wrapper: question badge, label, optional help, error slot, responsive grid. Many `coreFlow*` fields wrap inputs with this. |
| **`coreOrganismCustomLookup`** | Composable searchable lookup (used in CPE and **`coreFlowLookup`**). Accepts Apex **`ChoiceOption`** rows (`label`/`value` or legacy `title`/`id`). Supports `reportValidity` / `checkValidity` when `required`. |
| **`coreInternalInputBase`** | Internal base patterns for some inputs (exposed only if needed for embedding). |

---

## Data source runtime: `coreFlowDataSourceUtils`

Pure JS (no Apex): normalizes **`inputMode`** strings from Flow (including **SOQL** / **SOSL** labels), builds `{ label, value }[]` from:

- single string collection,
- dual collections,
- **`getPicklistValuesByRecordType`** wire helpers (via the choice engine or legacy paths),
- dependent picklist filtering,

plus display mode labels (Picklist / Radio / Visual) used by Quick Choice–style UIs.

---

## Screen components reference

Below: **component** → **purpose** and **CPE notes**. All use **`c-core-flow-property-editor`** unless stated. Properties are defined on each bundle’s **`*.js-meta.xml`** and mirrored in **`schemaData.SCHEMAS`**.

| Component | Runtime behavior (summary) | CPE / schema |
|-----------|----------------------------|--------------|
| **coreFlowTextInput** | Single-line text; pattern, length, autocomplete | display / value / constraints / validation; pattern preset row |
| **coreFlowTextArea** | Multi-line text | display / value / constraints / validation |
| **coreFlowEmail** | Email with type mismatch messaging | same pattern as text-like fields |
| **coreFlowUrl** | URL | + pattern |
| **coreFlowTel** | Phone with intl-tel-input; E.164 + national outputs; static resources **`coreIntlTelInput*`** / **`coreFlags`** | display / value / validation (phone-specific messages) |
| **coreFlowPassword** | Password input | text-like |
| **coreFlowNumber** | Numeric input | constraints, min/max/step |
| **coreFlowDate** | Date | min/max |
| **coreFlowDateTime** | Datetime | min/max |
| **coreFlowTime** | Time | style, step, min/max |
| **coreFlowToggle** | Boolean toggle | display + value (`checked`) |
| **coreFlowCheckboxButton** | Single checkbox + label/description | display + value |
| **coreFlowRichText** | Rich text (toolbar variant, disabled categories) | display / value / constraints / validation |
| **coreFlowSlider** | Integer slider | display / value / constraints |
| **coreFlowCombobox** | Combobox or dual listbox (**multi-select**); choice engine | + **dataSource** → `coreFlowCpeDataSource` |
| **coreFlowRadioGroup** | Radio / checkbox group when multi | + same |
| **coreFlowCheckboxGroup** | Checkbox group / radio when single | + data source; value = collection |
| **coreFlowDualListbox** | Dual listbox (**single** when `isMultiSelect` false) | + data source + selection min/max |
| **coreFlowQuickChoice** | Quick choice (Picklist/Radio/Visual + SOQL/SOSL via engine) | + `CPE_DATA_SOURCE_QUICK_CHOICE`; **`masterLabel`** in schema |
| **coreFlowLookup** | All six input modes; searchable organism: engine+client filter (static) or Apex (SOQL/SOSL) | **dataSource** → `coreFlowCpeDataSource` + **`CPE_DATA_SOURCE_LOOKUP`**; **filtering** (dataset); runtime embeds engine when not SOQL/SOSL |
| **coreFlowRecordPicker** | **`lightning-record-picker`** wrapper | **dataSource** section as **inline properties**; not the choice CPE |
| **coreFlowRecordPicker** | Outputs selected **record Id** | value binding for Id |

---

## Apex reference

### `CoreFlowChoiceEngineController`

- **Purpose:** Unified **choice** Apex: CPE / picker metadata, **SOQL** list + lookup search, **SOSL** search, dataset validation, resource-picker **`getObjectFields`**, and shared **`ChoiceOption`** DTO.
- **Typical methods:** `searchSObjectTypes`, `searchPicklistFieldsForObject`, `searchLookupDatasetFieldsForObject`, `getRecordTypeOptions`, `getControllerFieldApiName`, `searchControllerPicklistValues`, `getObjectFields`, `getRecords`, `getLookupSearchResultsDetailed`, `getSoslSearchResults`, `validateLookupConfiguration`, `validateLookupConfigurationDetailed`, etc.
- **Logging:** Delegates to **`CoreFlowChoiceEngineLog`** (placeholder for org **Nebula Logger** wiring if adopted).
- **Consumers:** `coreFlowCpeDataSource`, `coreUtilityFlowChoiceEngine`, `coreFlowLookup`, `coreFlowResourcePicker`.

### Tests

- **`CoreFlowChoiceEngineControllerTest`** — merged coverage for lookup + field-selector behavior, SOSL, and `ChoiceOption` shapes.

---

## How to add a new `coreFlow*` screen component

1. **Create the LWC** under `force-app/main/default/lwc/coreFlowYourFeature/`.
2. **`*.js-meta.xml`**
   - `targets`: `lightning__FlowScreen`.
   - `targetConfig`: declare every `@api` as a `<property>` with `label`, `description`, `role` (`inputOnly` vs output), `default` where appropriate.
   - Set **`configurationEditor="c-core-flow-property-editor"`** on that target.
3. **`*.js`**
   - Mirror properties with `@api`.
   - Use **`FlowAttributeChangeEvent`** (or appropriate Flow support) to write outputs.
   - If the field should block Flow “Next” when invalid, extend **`FlowValidationMixin`** and implement **`getInternalError()`** (and inner **`reportValidity`** if needed).
   - For choice-style options, prefer **`coreUtilityFlowChoiceEngine`** instead of duplicating `@wire` / Apex.
4. **`schemaData.js`**
   - Add **`SCHEMAS.coreFlowYourFeature`** with the same **property names** and types as in meta.
   - Use section keys consistent with existing components: `display`, `value`, `dataSource`, `constraints`, `filtering`, `validation`.
   - For merge-field-capable strings, set **`supportsResource: true`** on the `FlowPropDef`.
   - Mark **`editorRequired: true`** (and **`description`**) for anything that would break runtime if left blank.
   - If choices behave like Combobox, **reuse** `component: 'coreFlowCpeDataSource'` and **`CPE_DATA_SOURCE_STANDARD`** or **`CPE_DATA_SOURCE_QUICK_CHOICE`** instead of duplicating editor UI.
5. **Apex (only if needed)**
   - Prefer **`lightning/ui*`** wires at runtime when user context is OK.
   - Extend **`CoreFlowChoiceEngineController`** with `@AuraEnabled` methods and tests (bind variables, `with sharing`, USER_MODE / FLS as per org standards).
6. **Verify resolution**
   - Flow passes **`elementInfo`**; **`normalizeFlowExtensionToSchemaKey`** and **`resolveSchemaKey`** must resolve your bundle name to **`coreFlowYourFeature`**. Keep the **LWC name = schema key**.
7. **Deploy** `force-app` and smoke-test in Flow Builder: accordion sections, resource picker, save **`validate()`**, and runtime screen.

---

## Related static resources (phone)

**`coreFlowTel`** loads packaged **intl-tel-input** + libphonenumber assets (e.g. `coreIntlTelInputJs`, `coreIntlTelInputUtils`, `coreIntlTelInputCss`, `coreFlags`) scoped for core—keep them deployed alongside bundle changes.

---

## File map (quick)

| Path | Role |
|------|------|
| `lwc/coreFlowPropertyEditor/*`                                              | Main CPE + `schemaData.js` |
| `lwc/coreFlowResourcePicker/*`                                              | Merge-field picker |
| `lwc/coreFlowCpeDataSource/*`                                               | Choice + SOQL/SOSL dataset editor |
| `lwc/coreUtilityFlowChoiceEngine/*`                                         | Runtime choice resolution (headless) |
| `lwc/coreUtilityFlowValidation/*`                                           | Flow validation mixin |
| `lwc/coreFlowDataSourceUtils/*`                                             | Choice resolution helpers |
| `lwc/coreMoleculeQuestionField/*`                                           | Question layout |
| `lwc/coreOrganismCustomLookup/*`                                            | Reusable lookup organism |
| `classes/CoreFlowChoiceEngineController.cls`                                | Unified choice / lookup Apex |
| `classes/CoreFlowChoiceEngineControllerTest.cls`                            | Apex tests |
| `classes/CoreFlowChoiceEngineLog.cls`                                       | Logging adapter |

This should be enough for onboarding and extension without spelunking every bundle; drill into individual `coreFlow*` folders for property-level detail.
