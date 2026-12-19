import type { ProjectLink } from '../../content/types'
import { Dom } from './Dom'
import { Icon } from './Icon'

/** A project's links as a row of plain text links, each with a small outward arrow. */
export class LinkRow {
    readonly element: HTMLElement

    constructor(links: ProjectLink[]) {
        this.element = Dom.el('nav', 'links', ...links.map(link => LinkRow.link(link)))
        this.element.setAttribute('aria-label', 'Links')
    }

    private static link({ label, href }: ProjectLink): HTMLAnchorElement {
        const anchor = Dom.el('a', '', Dom.el('span', '', label), Icon.external())
        anchor.href = href
        anchor.target = '_blank'
        anchor.rel = 'noopener noreferrer'
        return anchor
    }
}
