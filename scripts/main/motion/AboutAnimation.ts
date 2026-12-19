import { gsap } from 'gsap'
import { Animation } from './Animation'
import { HeadingAnimation } from './HeadingAnimation'
import { TextSplit } from './TextSplit'

/**
 * About me: the large lines wait dimmed, and their words brighten one after another with the scroll.
 * The paragraphs and the list under them rise into place as they come into view.
 */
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
            scrollTrigger: {
                trigger: paragraph,
                start: 'top 92%',
                end: 'center 58%',
                scrub: 0.4,
                // Below the pinned row, measuring the page again can show every word but the first as lit;
                // running the tween through redraws them.
                onRefresh: self => { self.animation!.progress(1, true).progress(self.progress, true) },
            },
        })

        for (const part of section.querySelectorAll('.about-more > p, .about-stack > div')) {
            gsap.from(part, { y: 28, opacity: 0, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: part, start: 'top 90%' } })
        }
    }
}
