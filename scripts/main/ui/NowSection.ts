import type { NowEntry } from '../../content/types'
import { Dom } from './Dom'
import { Section } from './Section'

/** A short recap of the last few months, one entry per project. */
export class NowSection extends Section {
    readonly id = 'now'

    constructor(private readonly entries: readonly NowEntry[]) {
        super()
    }

    protected content(): Node[] {
        return [
            Dom.el('h2', '', 'Lately'),
            Dom.el('ul', 'now', ...this.entries.map(({ date, title, text }) =>
                Dom.el('li', '', Dom.el('p', 'now-date', date), Dom.el('h3', '', title), Dom.el('p', '', text)))),
        ]
    }
}
