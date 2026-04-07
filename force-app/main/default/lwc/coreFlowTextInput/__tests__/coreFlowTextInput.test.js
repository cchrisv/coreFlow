import { createElement } from 'lwc';
import CoreFlowTextInput from 'c/coreFlowTextInput';

describe('c-core-flow-text-input', () => {
    afterEach(() => {
        while (document.body.firstChild) {
            document.body.removeChild(document.body.firstChild);
        }
    });

    it('renders internal input base when visible', () => {
        const el = createElement('c-core-flow-text-input', { is: CoreFlowTextInput });
        el.label = 'Test';
        el.value = 'hello';
        document.body.appendChild(el);
        const base = el.shadowRoot.querySelector('c-core-internal-input-base');
        expect(base).not.toBeNull();
    });
});
