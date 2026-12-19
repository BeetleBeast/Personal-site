import { gsap } from 'gsap'
import { Animation } from './Animation'
import { HeadingAnimation } from './HeadingAnimation'
import type { MotionMode } from './MotionRules'

/**
 * Having a website made: the line draws through the steps with the scroll, across on wide screens
 * and down on narrow ones. A step's dot, number and words light up as the line reaches it.
 */
export class ProcessAnimation extends Animation {
    constructor(private readonly mode: MotionMode) {
        super()
    }

    mount(): void {
        const section = document.querySelector<HTMLElement>('#process')
        const list = section?.querySelector<HTMLElement>('.steps')
        if (!section || !list) return
        this.include(new HeadingAnimation(section.querySelector('h2')))

        const across = this.mode === 'full'
        const line = gsap.timeline({
            scrollTrigger: {
                trigger: list,
                start: 'top 82%',
                // Down a phone, the tip of the line keeps to the lower part of the screen, where one reads.
                // Clamped: on a tall screen the page ends first, and the line must still finish.
                end: across ? 'clamp(top 30%)' : 'clamp(bottom 64%)',
                scrub: 0.6,
                // With the row pinned above, measuring the page again can show the steps not yet reached
                // as finished; running the timeline through redraws them. invalidateOnRefresh would do
                // that too, but on a phone it cost the skill boxes and contact button their start.
                onRefresh: self => { self.animation!.progress(1, true).progress(self.progress, true) },
            },
        })
        for (const [i, step] of [...list.querySelectorAll<HTMLElement>('.step')].entries()) {
            const part = (selector: string) => step.querySelector<HTMLElement>(selector)
            // Step i starts as the line arrives at its dot, at time i; its stretch then takes one unit.
            line.from(part('.step-dot'), { scale: 0, duration: 0.3, ease: 'back.out(3)' }, i)
                .from(part('.step-number'), { yPercent: 35, opacity: 0.14, duration: 0.45, ease: 'power3.out' }, i)
                // Two tweens, not one with a stagger: after a refresh only a stagger's first target is redrawn.
                .from(part('h3'), { y: 16, opacity: 0.2, duration: 0.4, ease: 'power2.out' }, i)
                .from(part('p'), { y: 16, opacity: 0.2, duration: 0.4, ease: 'power2.out' }, i + 0.08)
                .from(part('.step-fill'), { [across ? 'scaleX' : 'scaleY']: 0, duration: 1, ease: 'none' }, i)
        }
    }
}
