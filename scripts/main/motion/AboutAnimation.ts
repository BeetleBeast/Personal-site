import { gsap } from 'gsap'
import { Animation } from './Animation'
import { HeadingAnimation } from './HeadingAnimation'
import { TextSplit } from './TextSplit'

/** About me: the paragraph waits dimmed, and its words brighten one after another with the scroll. */
export class AboutAnimation extends Animation {
    mount(): void {
        const section = document.querySelector<HTMLElement>('#about')
        const paragraph = section?.querySelector<HTMLElement>('.about-text')
        if (!section || !paragraph) return
        this.include(new HeadingAnimation(section.querySelector('h2')))

        gsap.from(TextSplit.words(paragraph), {
            opacity: 0.16,
            duration: 1,
            stagger: 0.5,
            ease: 'none',
            // Every word is lit by the time the section rests in the middle of the screen.
            scrollTrigger: { trigger: paragraph, start: 'top 92%', end: 'center 58%', scrub: 0.4 },
        })
    }
}
