import { gsap } from 'gsap'

/** A place's blocks rise into view while the camera is still on its way. */
export class Arrival {
    private tween: gsap.core.Tween | null = null
    private line: gsap.core.Tween | null = null

    /** @param context The motion's matchMedia context: tweens made later must still belong to it. */
    constructor(private readonly context: gsap.Context) {}

    play(place: HTMLElement): void {
        this.revert()
        // Home's name and line have their own entrance (OpeningAnimation).
        if (place.dataset['place'] === 'home') return
        const selector = place.classList.contains('project-place') ? '.project-back, .info > *, .thumbs'
            : ':scope > *'
        const blocks = place.querySelectorAll(selector)
        if (blocks.length === 0) return
        this.context.add(() => {
            this.tween = gsap.from(blocks, {
                y: 40,
                opacity: 0,
                duration: 0.6,
                delay: 0.4,
                stagger: 0.05,
                ease: 'power3.out',
                clearProps: 'transform,translate,rotate,scale,opacity',
            })
            this.drawLine(place)
        })
    }

    revert(): void {
        this.tween?.revert()
        this.tween = null
        this.line?.revert()
        this.line = null
    }

    /** The line through the steps draws itself, across where they stand side by side (map.css). */
    private drawLine(place: HTMLElement): void {
        const fills = place.querySelectorAll('.step-fill')
        if (fills.length === 0) return
        const axis = window.matchMedia('(min-width: 1100px)').matches ? 'scaleX' : 'scaleY'
        this.line = gsap.from(fills, {
            [axis]: 0,
            duration: 0.5,
            delay: 0.7,
            stagger: 0.5,
            ease: 'none',
            clearProps: 'transform,translate,rotate,scale',
        })
    }
}
