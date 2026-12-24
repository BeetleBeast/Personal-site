import type { Project } from '../../content/types'
import type { Cover } from './Cover'
import { Dom } from './Dom'
import type { Gallery } from './Gallery'
import { Icon } from './Icon'
import { ProjectView } from './ProjectView'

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
    /** The drawn cover or the pictures of the project shown. */
    private pictures: Cover | Gallery | null = null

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
        // However it closes (button, backdrop, Escape), what moves in it stops with it.
        dialog.addEventListener('close', () => this.pictures?.stop())
        this.element = dialog
    }

    open(project: Project): void {
        const dialog = this.element
        dialog.style.setProperty('--accent', project.colour)
        this.pictures?.stop()
        const pictures = ProjectView.pictures(project)
        this.pictures = pictures
        dialog.replaceChildren(this.content(project, pictures))
        pictures.start()
        if (!dialog.open) dialog.showModal()
        // The popup itself, not its close button: no focus ring appears for a mouse user.
        dialog.focus()
        dialog.scrollTop = 0
    }

    close(): void {
        this.element.close()
    }

    private content(project: Project, pictures: Cover | Gallery): HTMLElement {
        const close = Dom.el('button', 'dialog-close', Icon.close())
        close.type = 'button'
        close.setAttribute('aria-label', 'Close')
        close.addEventListener('click', () => this.close())

        const popup = ProjectView.build(project, pictures, 'project-dialog-title')
        popup.prepend(close)
        return popup
    }
}
