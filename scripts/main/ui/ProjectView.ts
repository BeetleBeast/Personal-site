import type { Project, ProjectStory } from '../../content/types'
import { Cover } from './Cover'
import { Dom } from './Dom'
import { Gallery } from './Gallery'
import { LinkRow } from './LinkRow'
import { PauseButton } from './PauseButton'

/** A project shown in full: pictures on the left, what it is and does on the right. */
export class ProjectView {
    /** What a project is shown with: a game's drawn cover alone, or its pictures. Whoever shows it starts and stops it. */
    static pictures(project: Project): Cover | Gallery {
        return project.cover && project.images.length === 0 ? new Cover(project.cover, true) : new Gallery(project.images)
    }

    static build(project: Project, pictures: Cover | Gallery, titleId: string): HTMLElement {
        const title = Dom.el('h2', '', project.name)
        title.id = titleId

        const info = Dom.el('div', 'info',
            title,
            Dom.el('p', 'kind', project.kind),
            Dom.el('p', 'desc', project.blurb),
            Dom.el('h3', '', 'Features'),
            Dom.el('ul', 'features', ...project.features.map(feature => Dom.el('li', '', feature))),
            ...(project.story ? ProjectView.story(project.story) : []),
            Dom.el('h3', '', 'Built with'),
            Dom.el('p', 'built', project.builtWith.join(', ')),
        )
        if (project.links.length > 0) info.append(new LinkRow(project.links).element)

        // A drawn cover sits in the same frame as a picture would.
        const shown = pictures instanceof Cover
            ? Dom.el('div', 'gallery', Dom.el('div', 'gallery-stage',
                Dom.el('div', 'gallery-frame', pictures.element), PauseButton.build()))
            : pictures.element
        return Dom.el('div', 'popup', shown, info)
    }

    private static story({ problem, hard, solved }: ProjectStory): HTMLElement[] {
        return ([['The problem', problem], ['The hard part', hard], ['How I solved it', solved]] as const)
            .flatMap(([heading, text]) => [Dom.el('h3', '', heading), Dom.el('p', 'desc', text)])
    }
}
