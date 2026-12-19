import { gsap } from 'gsap'
import { Animation } from './Animation'
import { HeadingAnimation } from './HeadingAnimation'

/** Common questions: each pair rises into place as it comes into view. */
export class QuestionsAnimation extends Animation {
    mount(): void {
        const section = document.querySelector<HTMLElement>('#questions')
        if (!section) return
        this.include(new HeadingAnimation(section.querySelector('h2')))

        for (const pair of section.querySelectorAll('.questions > div')) {
            gsap.from(pair, { y: 40, opacity: 0, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: pair, start: 'top 90%' } })
        }
    }
}
