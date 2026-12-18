import { gsap } from 'gsap'
import { SplitText } from 'gsap/SplitText'
import type { DotCircle } from '../circle/DotCircle'
import { Animation } from './Animation'
import type { MotionMode } from './MotionRules'

/** Whether the opening has played: it plays once per visit, not again after every rotation. */
export interface IntroState { done: boolean }

/** The dots gather, the name and line arrive letter by letter; scrolling away pulls them apart. */
export class OpeningAnimation extends Animation {
    constructor(
        private readonly circle: DotCircle,
        private readonly mode: MotionMode,
        private readonly intro: IntroState,
    ) {
        super()
    }

    mount(): void {
        const title = document.querySelector<HTMLElement>('#opening h1')
        const tagline = document.querySelector<HTMLElement>('#opening .tagline')
        if (!title || !tagline) return

        // A heading may carry the aria-label SplitText puts on it.
        const name = SplitText.create(title, { type: 'chars', charsClass: 'char' })
        const line = this.splitTagline(tagline)

        if (this.intro.done) {
            this.circle.state.form = 1
        } else {
            this.circle.state.form = 0
            gsap.timeline({ onComplete: () => { this.intro.done = true } })
                .to(this.circle.state, { form: 1, duration: 2.8, ease: 'power2.inOut' }, 0)
                .from(name.chars, {
                    yPercent: 120,
                    rotationX: -95,
                    opacity: 0,
                    transformOrigin: '50% 100%',
                    stagger: 0.055,
                    duration: 1,
                    ease: 'back.out(1.7)',
                }, 0.45)
                .from(line.chars, { opacity: 0, y: '0.7em', stagger: 0.012, duration: 0.5, ease: 'power3.out' }, 1.15)
        }

        // Scrolling away pulls the name apart and lets the line sink.
        const leave = { trigger: '#opening', start: 'top top', end: 'bottom top', scrub: true }
        const spread = this.mode === 'full' ? 0.5 : 0.25
        const middle = (name.chars.length - 1) / 2
        gsap.to(name.chars, { xPercent: i => (i - middle) * 60 * spread, ease: 'none', scrollTrigger: leave })
        gsap.to(title, { opacity: 0, scale: 0.92, ease: 'none', scrollTrigger: leave })
        gsap.to(tagline, { yPercent: 80, opacity: 0, ease: 'none', scrollTrigger: leave })
    }

    /**
     * A paragraph may not carry an aria-label: screen readers get a whole hidden copy,
     * the letters are for the eye only.
     */
    private splitTagline(tagline: HTMLElement): SplitText {
        const text = tagline.textContent ?? ''
        const copy = document.createElement('span')
        copy.className = 'visually-hidden'
        copy.textContent = text
        const letters = document.createElement('span')
        letters.setAttribute('aria-hidden', 'true')
        letters.textContent = text
        tagline.replaceChildren(copy, letters)
        this.onUndo(() => tagline.replaceChildren(text))
        return SplitText.create(letters, { type: 'words,chars', charsClass: 'char', aria: 'none' })
    }
}
