import { projects } from '../../content/projects'
import type { Project } from '../../content/types'
import { Cover } from '../ui/Cover'
import { Dom } from '../ui/Dom'
import { ProjectView } from '../ui/ProjectView'
import { MapRules, type Place, type PlaceId } from './MapRules'

/**
 * Turns the page's sections into places, and adds what only the map has: a place per project
 * and the corner map. Each change hands over its undo as it is made.
 */
export class MapBuilder {
    private readonly undos: (() => void)[] = []

    constructor(private readonly main: HTMLElement, private readonly places: readonly Place[]) {}

    /** The element of every place. */
    build(): Map<PlaceId, HTMLElement> {
        const elements = new Map<PlaceId, HTMLElement>()
        for (const place of this.places) {
            const element = this.element(place)
            if (!element) continue
            this.mark(element, place)
            elements.set(place.id, element)
        }
        if (!elements.has('process')) {
            // Taken out rather than hidden: the places' own display rules would show them again.
            for (const section of this.main.querySelectorAll<HTMLElement>('#process, #questions')) {
                const mark = document.createComment(section.id)
                section.replaceWith(mark)
                this.undos.push(() => mark.replaceWith(section))
            }
        }
        const top = this.places.filter(place => !place.id.startsWith('projects/'))
        this.add(document.body, this.links('corner-map', 'Map', top))
        return elements
    }

    revert(): void {
        while (this.undos.length > 0) this.undos.pop()!()
    }

    private element({ id }: Place): HTMLElement | null {
        if (id === 'home') return this.main.querySelector('#opening')
        if (id.startsWith('projects/')) {
            const project = projects.find(candidate => `projects/${candidate.slug}` === id)
            return project ? this.project(project) : null
        }
        return this.main.querySelector(`#${id}`)
    }

    private project(project: Project): HTMLElement {
        const cover = project.cover ? new Cover(project.cover, true) : null
        const back = Dom.el('a', 'project-back', '\u2190 Projects')
        back.href = '#projects'
        const section = Dom.el('section', 'project-place',
            back,
            ProjectView.build(project, cover, `project-title-${project.slug}`))
        section.style.setProperty('--accent', project.colour)
        section.setAttribute('aria-labelledby', `project-title-${project.slug}`)
        this.add(this.main, section)
        if (cover) {
            cover.start()
            this.undos.push(() => cover.stop())
        }
        return section
    }

    private mark(element: HTMLElement, { id, column, row }: Place): void {
        element.classList.add('place')
        element.dataset['place'] = id
        element.style.setProperty('--column', String(column))
        element.style.setProperty('--row', String(row))
        // Takes the focus on arrival.
        const heading = element.querySelector('h1, h2')
        heading?.setAttribute('tabindex', '-1')
        this.undos.push(() => {
            element.classList.remove('place')
            delete element.dataset['place']
            element.style.removeProperty('--column')
            element.style.removeProperty('--row')
            element.removeAttribute('inert')
            for (const name of ['class', 'style']) {
                if (element.getAttribute(name) === '') element.removeAttribute(name)
            }
            heading?.removeAttribute('tabindex')
        })
    }

    private links(className: string, label: string, places: readonly Place[]): HTMLElement {
        const nav = Dom.el('nav', className, ...places.map(place => {
            const link = Dom.el('a', '', place.label)
            link.href = MapRules.toHash(place.id) || '#'
            link.dataset['to'] = place.id
            return link
        }))
        nav.setAttribute('aria-label', label)
        return nav
    }

    private add(parent: HTMLElement, child: HTMLElement): void {
        parent.append(child)
        this.undos.push(() => child.remove())
    }
}
