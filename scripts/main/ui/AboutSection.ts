import { site } from '../../content/site'
import { Dom } from './Dom'
import { Section } from './Section'

/** Who I am: large opening lines, then a few paragraphs and what I work with. */
export class AboutSection extends Section {
    readonly id = 'about'

    protected content(): Node[] {
        const { heading, text, more, stack, timeline } = site.about
        return [
            Dom.el('h2', '', heading),
            Dom.el('p', 'about-text', text),
            Dom.el('div', 'about-more', ...more.map(paragraph => Dom.el('p', '', paragraph))),
            Dom.el('dl', 'about-stack', ...stack.map(({ label, items }) =>
                Dom.el('div', '', Dom.el('dt', '', label), Dom.el('dd', '', items.join(' · '))))),
            ...(timeline.length === 0 ? [] : [Dom.el('dl', 'about-timeline', ...timeline.map(entry =>
                Dom.el('div', '', Dom.el('dt', '', entry.year), Dom.el('dd', '', entry.text))))]),
        ]
    }
}
