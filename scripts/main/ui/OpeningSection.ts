import { site } from '../../content/site'
import { Dom } from './Dom'
import { Section } from './Section'

/** The name and the line under it, in front of the circle. */
export class OpeningSection extends Section {
    readonly id = 'opening'

    protected content(): Node[] {
        return [
            Dom.el('h1', '', site.name),
            Dom.el('p', 'tagline', site.tagline),
        ]
    }
}
