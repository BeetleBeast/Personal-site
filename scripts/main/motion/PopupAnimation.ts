import { gsap } from 'gsap'
import { Animation } from './Animation'

/** Open box: the popup rises, its text follows, the pictures fly in. Plays on every opening. */
export class PopupAnimation extends Animation {
    private shown: gsap.core.Timeline | null = null

    /** @param context The motion's matchMedia context: tweens made later, on opening, must still belong to it. */
    constructor(private readonly context: gsap.Context) {
        super()
    }

    mount(): void {
        const dialog = document.querySelector<HTMLDialogElement>('#project-dialog')
        if (!dialog) return

        const observer = new MutationObserver(() => {
            this.shown?.revert()
            this.shown = null
            if (dialog.open) this.context.add(() => this.play(dialog))
        })
        observer.observe(dialog, { attributes: true, attributeFilter: ['open'] })
        this.onUndo(() => {
            observer.disconnect()
            this.shown?.revert()
        })
    }

    private play(dialog: HTMLDialogElement): void {
        const images = [...dialog.querySelectorAll('.dialog-images img')]
        this.shown = gsap.timeline()
            .from(dialog, { y: 50, scale: 0.94, opacity: 0, duration: 0.45, ease: 'power3.out' })
            .from(dialog.querySelectorAll('.dialog-bar h2, .dialog-blurb, .dialog-links li'), {
                y: 24, opacity: 0, stagger: 0.06, duration: 0.45, ease: 'power3.out',
            }, 0.1)
            .from(images, {
                y: 160,
                x: i => (i % 2 ? 90 : -90),
                rotation: i => (i % 2 ? 9 : -9),
                scale: 0.6,
                opacity: 0,
                stagger: 0.09,
                duration: 0.9,
                ease: 'back.out(1.3)',
            }, 0.15)
    }
}
