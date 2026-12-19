import { site } from '../../content/site'
import { ClosedSign } from './ClosedSign'
import { Dom } from './Dom'
import { Section } from './Section'

/**
 * Having a website made: numbered steps joined by one line, across on wide screens and down on
 * narrow ones. Each step carries its own stretch of the line, from its dot to the next.
 */
export class ProcessSection extends Section {
    readonly id = 'process'

    protected content(): Node[] {
        const steps = site.process.steps.map(({ title, text }, i) => {
            // The list already numbers the steps for a screen reader.
            const number = ProcessSection.drawing('step-number', String(i + 1))
            return Dom.el('li', 'step',
                number,
                ProcessSection.drawing('step-line', ProcessSection.drawing('step-fill')),
                ProcessSection.drawing('step-node', ProcessSection.drawing('step-dot')),
                Dom.el('h3', '', title),
                Dom.el('p', '', text))
        })
        const list = Dom.el('ol', 'steps', ...steps)
        // Some screen readers forget a list is one once its markers are gone.
        list.setAttribute('role', 'list')
        const sign = site.takingClients ? [] : [new ClosedSign().element]
        return [Dom.el('h2', '', site.process.heading), ...sign, list]
    }

    /** A part for the eye only. */
    private static drawing(className: string, ...children: (Node | string)[]): HTMLSpanElement {
        const part = Dom.el('span', className, ...children)
        part.setAttribute('aria-hidden', 'true')
        return part
    }
}
