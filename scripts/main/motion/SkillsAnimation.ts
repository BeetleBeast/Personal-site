import { gsap } from 'gsap'
import { Animation } from './Animation'
import { HeadingAnimation } from './HeadingAnimation'
import { TextSplit } from './TextSplit'

/** What I can do: the boxes land one after another. Their scenes move by themselves (scenes/demo). */
export class SkillsAnimation extends Animation {
    /** How far below its place a box waits, in px. */
    private static readonly DROP = 90

    mount(): void {
        const section = document.querySelector<HTMLElement>('#skills')
        if (!section) return
        this.include(new HeadingAnimation(section.querySelector('h2')))

        for (const [i, skill] of [...section.querySelectorAll<HTMLElement>('.skill')].entries()) {
            this.landing(skill, i)
        }
    }

    private landing(skill: HTMLElement, i: number): void {
        const text = skill.querySelector('p')
        const words = text ? TextSplit.words(text) : []
        // The box is measured while it waits below its place, so the start is taken that much higher.
        gsap.timeline({ scrollTrigger: { trigger: skill, start: `top-=${SkillsAnimation.DROP} 90%` }, delay: i * 0.12 })
            .from(skill, { y: SkillsAnimation.DROP,rotation: [-4, 3, -2, 4][i % 4] ?? 0, opacity: 0, duration: 0.9, ease: 'back.out(1.4)' })
            .from(skill.querySelector('h3'), { y: 20, opacity: 0, duration: 0.5, ease: 'power3.out' }, 0.25)
            .from(words, { y: 14, opacity: 0, stagger: 0.025, duration: 0.4, ease: 'power2.out' }, 0.35)
    }
}
