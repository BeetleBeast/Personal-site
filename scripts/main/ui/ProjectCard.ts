import type { Project } from '../../content/types'
import { Dom } from './Dom'

/** One box in the project row: a picture and a name, opening the project when pressed. */
export class ProjectCard {
    readonly element: HTMLElement

    constructor(private readonly project: Project, private readonly onOpen: (project: Project) => void) {
        this.element = this.build()
    }

    private build(): HTMLElement {
        const { project } = this
        const [cover] = project.images
        const arrow = Dom.el('span', 'card-arrow', '\u2197')
        arrow.setAttribute('aria-hidden', 'true')

        const name = Dom.el('span', 'card-name', project.name)
        name.id = `card-name-${project.slug}`

        const button = Dom.el('button', 'card-open',
            Dom.el('span', 'card-shot', ...(cover ? [Dom.picture(cover)] : [])),
            Dom.el('span', 'card-label', name, arrow),
        )
        button.type = 'button'
        // Named after the project, not after the picture's description.
        button.setAttribute('aria-labelledby', name.id)
        button.addEventListener('click', () => this.onOpen(project))

        const card = Dom.el('article', 'card', button)
        card.dataset['slug'] = project.slug
        card.style.setProperty('--accent', project.colour)
        return card
    }
}
