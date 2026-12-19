import { site } from '../../content/site'
import { Dom } from './Dom'
import { Section } from './Section'

/** Who I am, in one large paragraph. */
export class AboutSection extends Section {
    readonly id = 'about'

    protected content(): Node[] {
        return [
            Dom.el('h2', '', site.about.heading),
            Dom.el('p', 'about-text', site.about.text),
        ]
    }
}
