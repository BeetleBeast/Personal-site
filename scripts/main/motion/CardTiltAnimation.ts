import { gsap } from 'gsap'
import { Animation } from './Animation'

/**
 * With a mouse, a box leans toward the pointer and its picture slides the other way.
 * The depth comes from the CSS perspective on .card.
 */
export class CardTiltAnimation extends Animation {
    constructor(private readonly cards: HTMLElement[]) {
        super()
    }

    mount(): void {
        if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
        for (const card of this.cards) this.tilt(card)
    }

    private tilt(card: HTMLElement): void {
        const button = card.querySelector<HTMLElement>('.card-open')
        const img = card.querySelector<HTMLElement>('.card-shot :is(img, video)')
        if (!button) return
        const ease = { duration: 0.6, ease: 'power3.out' }
        const turnX = gsap.quickTo(button, 'rotationX', ease)
        const turnY = gsap.quickTo(button, 'rotationY', ease)
        const shiftX = img ? gsap.quickTo(img, 'x', ease) : () => {}
        const shiftY = img ? gsap.quickTo(img, 'y', ease) : () => {}

        const move = (event: PointerEvent) => {
            const box = button.getBoundingClientRect()
            const x = (event.clientX - box.left) / box.width - 0.5
            const y = (event.clientY - box.top) / box.height - 0.5
            turnX(-y * 10)
            turnY(x * 12)
            shiftX(-x * 22)
            shiftY(-y * 14)
        }
        const rest = () => {
            turnX(0)
            turnY(0)
            shiftX(0)
            shiftY(0)
        }
        button.addEventListener('pointermove', move)
        button.addEventListener('pointerleave', rest)
        this.onUndo(() => {
            button.removeEventListener('pointermove', move)
            button.removeEventListener('pointerleave', rest)
        })
    }
}
