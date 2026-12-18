import { gsap } from 'gsap'
import { Animation } from './Animation'
import { TextSplit } from './TextSplit'

/** Contact: the invitation arrives in pieces and the button pops in. */
export class ContactAnimation extends Animation {
    mount(): void {
        const section = document.querySelector<HTMLElement>('#contact')
        const invitation = section?.querySelector('.contact-line')
        if (!section || !invitation) return
        const words = TextSplit.words(invitation)
        gsap.timeline({ scrollTrigger: { trigger: section, start: 'top 85%' } })
            .from(TextSplit.chars(section.querySelector('h2')), { yPercent: 110, opacity: 0, rotation: 8, stagger: 0.03, duration: 0.7, ease: 'back.out(1.6)' })
            .from(words, { y: 16, opacity: 0, stagger: 0.05, duration: 0.45, ease: 'power2.out' }, 0.3)
            .from(section.querySelector('.contact-button'), { scale: 0.5, opacity: 0, duration: 1.1, ease: 'elastic.out(1, 0.55)' }, 0.5)
            .from(section.querySelectorAll('.contact-address, .contact-github'), { y: 20, opacity: 0, stagger: 0.1, duration: 0.5 }, 0.75)
    }
}
