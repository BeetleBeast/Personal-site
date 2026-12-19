import { gsap } from 'gsap'
import { Animation } from './Animation'

/**
 * Open box: the popup rises, the large picture opens from its middle, the small pictures
 * and the text on the right follow in turn. Plays on every opening.
 */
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
        const ease = 'power3.out'
        this.shown = gsap.timeline()
            .from(dialog, { y: 28, opacity: 0, duration: 0.4, ease })
            .from(dialog.querySelectorAll('.gallery-frame'), {
                clipPath: 'inset(8% 8% 8% 8% round 6px)', scale: 1.04, duration: 0.7, ease: 'power4.out',
            }, 0.05)
            .from(dialog.querySelectorAll('.info > :not(.features, .links), .features li, .links a'), {
                y: 14, opacity: 0, stagger: 0.035, duration: 0.45, ease,
            }, 0.12)
            .from(dialog.querySelectorAll('.dialog-close'), { rotation: -90, opacity: 0, duration: 0.4, ease }, 0.2)

        // A drawn cover has no small pictures, and GSAP warns about a tween with nothing to move.
        const thumbs = dialog.querySelectorAll('.thumbs img')
        // The pictures, not their buttons: the buttons' own opacity shows which one is current.
        if (thumbs.length > 0) this.shown.from(thumbs, { y: 12, opacity: 0, stagger: 0.04, duration: 0.4, ease }, 0.25)
    }
}
