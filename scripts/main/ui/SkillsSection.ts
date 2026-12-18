import { site } from '../../content/site'
import { Dom } from './Dom'
import { Section } from './Section'
import { SkillDrawing } from './SkillDrawing'

/** What I can do: one box per skill, each with its drawing. */
export class SkillsSection extends Section {
    readonly id = 'skills'

    protected content(): Node[] {
        return [
            Dom.el('h2', '', 'What I can do'),
            ...site.skills.map(({ title, text }) => {
                const drawing = SkillDrawing.for(title)
                return Dom.el('div', 'skill', ...(drawing ? [drawing] : []), Dom.el('h3', '', title), Dom.el('p', '', text))
            }),
        ]
    }
}
