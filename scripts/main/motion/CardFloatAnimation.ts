import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Animation } from './Animation'

/** The boxes bob gently, each a little out of step; they rest while out of sight. */
export class CardFloatAnimation extends Animation {
    constructor(private readonly cards: HTMLElement[], private readonly section: HTMLElement) {
        super()
    }

    mount(): void {
        const { section } = this
        const float = gsap.to(this.cards, {
            y: i => (i % 2 ? 9 : -9),
            duration: 2.4,
            ease: 'sine.inOut',
            yoyo: true,
            repeat: -1,
            stagger: { each: 0.4 },
            paused: true,
        })
        this.onUndo(() => float.kill())
        ScrollTrigger.create({
            trigger: section,
            start: 'top bottom',
            end: 'bottom top',
            onToggle: self => self.isActive ? float.resume() : float.pause(),
        })
    }
}
