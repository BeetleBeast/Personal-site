import type { Project } from '../../content/types'
import { Cover } from './Cover'
import { Dom } from './Dom'
import { Icon } from './Icon'

/**
 * One box in the project row: a picture, or a game's moving cover, and a name, opening the
 * project when pressed.
 */
export class ProjectCard {
    readonly element: HTMLElement
    private readonly cover: Cover | null

    constructor(private readonly project: Project, private readonly onOpen: (project: Project) => void) {
        // The box is named after its project; the cover adds nothing for a screen reader.
        this.cover = project.cover ? new Cover(project.cover, false) : null
        this.element = this.build()
        this.cover?.start()
    }

    /** Stills the cover, while the popup is over the row. */
    pause(): void {
        this.cover?.stop()
    }

    resume(): void {
        this.cover?.start()
    }

    private build(): HTMLElement {
        const { project } = this
        const [picture] = project.images
        const shot = this.cover ? [this.cover.element] : picture ? [Dom.picture(picture)] : []
        const arrow = Dom.el('span', 'card-arrow', Icon.forward())

        const name = Dom.el('span', 'card-name', project.name)
        name.id = `card-name-${project.slug}`

        const button = Dom.el('button', 'card-open',
            Dom.el('span', 'card-shot', ...shot),
            Dom.el('span', 'card-label', Dom.el('span', 'card-title', name, Dom.el('span', 'card-kind', project.kind)), arrow),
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
