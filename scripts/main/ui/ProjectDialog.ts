import type { Project } from '../../content/types'
import { Cover } from './Cover'
import { Dom } from './Dom'
import { Gallery } from './Gallery'
import { Icon } from './Icon'
import { LinkRow } from './LinkRow'

/**
 * The popup a project box opens: pictures on the left, what it is and does on the right.
 * One element, refilled per project. Closes on Escape, the close button, and a click on the
 * backdrop that both starts and ends there. A press that starts inside and is let go outside
 * (selecting text), or the other way round, keeps it open.
 */
export class ProjectDialog {
    readonly element: HTMLDialogElement
    /** Whether the pointer went down, and came up, on the backdrop itself rather than on the popup. */
    private pressedOnBackdrop = false
    private releasedOnBackdrop = false
    /** The moving cover of the project shown, if it has one. */
    private cover: Cover | null = null

    constructor() {
        const dialog = Dom.el('dialog')
        dialog.id = 'project-dialog'
        dialog.tabIndex = -1
        dialog.setAttribute('aria-labelledby', 'project-dialog-title')
        // The popup fills the whole dialog, so the dialog itself is only hit on the backdrop.
        // A press and a release on different elements send the click to their common ancestor,
        // the dialog, so the click's target alone cannot tell a backdrop click from a drag.
        dialog.addEventListener('pointerdown', event => { this.pressedOnBackdrop = event.target === dialog })
        dialog.addEventListener('pointerup', event => { this.releasedOnBackdrop = event.target === dialog })
        dialog.addEventListener('click', event => {
            if (event.target === dialog && this.pressedOnBackdrop && this.releasedOnBackdrop) this.close()
            this.pressedOnBackdrop = false
            this.releasedOnBackdrop = false
        })
        // However it closes (button, backdrop, Escape), a moving cover stops with it.
        dialog.addEventListener('close', () => this.cover?.stop())
        this.element = dialog
    }

    open(project: Project): void {
        const dialog = this.element
        dialog.style.setProperty('--accent', project.colour)
        this.cover?.stop()
        this.cover = project.cover ? new Cover(project.cover, true) : null
        dialog.replaceChildren(this.content(project))
        this.cover?.start()
        if (!dialog.open) dialog.showModal()
        // The popup itself, not its close button: no focus ring appears for a mouse user.
        dialog.focus()
        dialog.scrollTop = 0
    }

    close(): void {
        this.element.close()
    }

    private content(project: Project): HTMLElement {
        const close = Dom.el('button', 'dialog-close', Icon.close())
        close.type = 'button'
        close.setAttribute('aria-label', 'Close')
        close.addEventListener('click', () => this.close())

        const title = Dom.el('h2', '', project.name)
        title.id = 'project-dialog-title'

        const info = Dom.el('div', 'info',
            title,
            Dom.el('p', 'kind', project.kind),
            Dom.el('p', 'desc', project.blurb),
            Dom.el('h3', '', 'Features'),
            Dom.el('ul', 'features', ...project.features.map(feature => Dom.el('li', '', feature))),
            Dom.el('h3', '', 'Built with'),
            Dom.el('p', 'built', project.builtWith.join(', ')),
        )
        if (project.links.length > 0) info.append(new LinkRow(project.links).element)

        // A game with a drawn cover shows it alone, in the same frame as a picture would be.
        const pictures = this.cover
            ? Dom.el('div', 'gallery', Dom.el('div', 'gallery-frame', this.cover.element))
            : new Gallery(project.images).element
        return Dom.el('div', 'popup', close, pictures, info)
    }
}
