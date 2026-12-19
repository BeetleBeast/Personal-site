import { site } from '../../content/site'
import { Dom } from './Dom'
import { Section } from './Section'

/** Common questions about having a website made, each with its answer in the open. */
export class QuestionsSection extends Section {
    readonly id = 'questions'

    protected content(): Node[] {
        const pairs = site.questions.items.map(({ question, answer }) =>
            Dom.el('div', '', Dom.el('dt', '', question), Dom.el('dd', '', answer)))
        return [Dom.el('h2', '', site.questions.heading), Dom.el('dl', 'questions', ...pairs)]
    }
}
