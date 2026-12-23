import type { Project, ProjectStory } from '../../content/types'
import type { Cover } from './Cover'
import { Dom } from './Dom'
import { Gallery } from './Gallery'
import { LinkRow } from './LinkRow'

/** A project shown in full: pictures on the left, what it is and does on the right. */
export class ProjectView {
    /** `cover`: the moving drawing shown in place of pictures, if it has one. */
    static build(project: Project, cover: Cover | null, titleId: string): HTMLElement {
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

        // A game with a drawn cover shows it alone, in the same frame as a picture would be.
        const pictures = cover
            ? Dom.el('div', 'gallery', Dom.el('div', 'gallery-frame', cover.element))
            : new Gallery(project.images).element
        return Dom.el('div', 'popup', pictures, info)
    }

    private static story({ problem, hard, solved }: ProjectStory): HTMLElement[] {
        return ([['The problem', problem], ['The hard part', hard], ['How I solved it', solved]] as const)
            .flatMap(([heading, text]) => [Dom.el('h3', '', heading), Dom.el('p', 'desc', text)])
    }
}
