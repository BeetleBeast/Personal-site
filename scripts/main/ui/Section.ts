import { Dom } from './Dom'

/**
 * One section of the page. A subclass names its id and builds its content;
 * the matching animation in motion/ finds it by that id.
 */
export abstract class Section {
    /** The section element's id, also its anchor: `#opening`, `#projects`, ... */
    abstract readonly id: string

    /** The section's children, top to bottom. */
    protected abstract content(): Node[]

    render(): HTMLElement {
        const section = Dom.el('section', '', ...this.content())
        section.id = this.id
        return section
    }
}
