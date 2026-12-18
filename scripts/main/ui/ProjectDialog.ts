import type { Project } from '../../content/types'
import { Dom } from './Dom'

/** The popup a project box opens: its text, links and pictures. One element, refilled per project. */
export class ProjectDialog {
    readonly element: HTMLDialogElement

    constructor() {
        this.element = Dom.el('dialog')
        this.element.id = 'project-dialog'
        this.element.setAttribute('aria-labelledby', 'project-dialog-title')
    }

    open(project: Project): void {
        const dialog = this.element
        dialog.style.setProperty('--accent', project.colour)
        dialog.replaceChildren(...this.content(project))
        dialog.showModal()
        dialog.scrollTop = 0
    }

    close(): void {
        this.element.close()
    }

    private content(project: Project): Node[] {
        const title = Dom.el('h2', '', project.name)
        title.id = 'project-dialog-title'

        const close = Dom.el('button', 'dialog-close', '\u00d7')
        close.type = 'button'
        close.setAttribute('aria-label', 'Close')
        close.addEventListener('click', () => this.close())

        const links = project.links.map(({ label, href }) => {
            const link = Dom.el('a', '', label)
            link.href = href
            return Dom.el('li', '', link)
        })

        return [
            Dom.el('div', 'dialog-bar', title, close),
            Dom.el('p', 'dialog-blurb', project.blurb),
            ...(links.length > 0 ? [Dom.el('ul', 'dialog-links', ...links)] : []),
            Dom.el('div', 'dialog-images', ...project.images.map(image => Dom.picture(image))),
        ]
    }
}
