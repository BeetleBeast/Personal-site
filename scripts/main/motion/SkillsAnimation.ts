import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Animation } from './Animation'
import { HeadingAnimation } from './HeadingAnimation'
import { TextSplit } from './TextSplit'

/** What I can do: the boxes land one after another, each drawing plays on a loop while in view. */
export class SkillsAnimation extends Animation {
    mount(): void {
        const section = document.querySelector<HTMLElement>('#skills')
        if (!section) return
        this.include(new HeadingAnimation(section.querySelector('h2')))

        for (const [i, skill] of [...section.querySelectorAll<HTMLElement>('.skill')].entries()) {
            this.landing(skill, i)
            this.loopDrawing(skill)
        }
    }

    private landing(skill: HTMLElement, i: number): void {
        const text = skill.querySelector('p')
        const words = text ? TextSplit.words(text) : []
        gsap.timeline({ scrollTrigger: { trigger: skill, start: 'top 90%' }, delay: i * 0.12 })
            .from(skill, { y: 90, rotation: [-4, 3, -2, 4][i % 4] ?? 0, opacity: 0, duration: 0.9, ease: 'back.out(1.4)' })
            .from(skill.querySelector('h3'), { y: 20, opacity: 0, duration: 0.5, ease: 'power3.out' }, 0.25)
            .from(words, { y: 14, opacity: 0, stagger: 0.025, duration: 0.4, ease: 'power2.out' }, 0.35)
    }

    private loopDrawing(skill: HTMLElement): void {
        const svg = skill.querySelector<SVGSVGElement>('.skill-drawing')
        const loop = svg ? SkillsAnimation.drawingLoop(svg) : null
        if (!loop) return
        this.onUndo(() => loop.kill())
        ScrollTrigger.create({
            trigger: skill,
            start: 'top bottom',
            end: 'bottom top',
            onToggle: self => self.isActive ? loop.play() : loop.pause(),
        })
    }

    /** The paused looping timeline for one skill drawing, or null for an unknown drawing. */
    private static drawingLoop(svg: SVGSVGElement): gsap.core.Timeline | null {
        const all = (selector: string) => [...svg.querySelectorAll(selector)]
        const one = (selector: string) => svg.querySelector(selector)
        const draw = { strokeDasharray: 1, strokeDashoffset: 1 }
        const loop = gsap.timeline({ repeat: -1, repeatDelay: 0.6, paused: true, defaults: { ease: 'power2.inOut' } })

        switch (svg.dataset['drawing']) {
            case 'website':
                loop.fromTo(one('.d-block'), { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.6, ease: 'back.out(2)' })
                    .fromTo(all('.d-line'), draw, { strokeDashoffset: 0, duration: 0.5, stagger: 0.25 }, 0.3)
                    .to(svg.querySelectorAll('.d-block, .d-line'), { opacity: 0, duration: 0.4 }, '+=1.4')
                break
            case 'extension':
                loop.set(one('.d-popup'), { scale: 0, transformOrigin: '100% 0%' })
                    .fromTo(one('.d-cursor'), { x: 0, y: 0 }, { x: 68, y: -34, duration: 0.9 })
                    .to(one('.d-piece'), { scale: 0.75, transformOrigin: '50% 50%', duration: 0.12, yoyo: true, repeat: 1 })
                    .to(one('.d-popup'), { scale: 1, duration: 0.5, ease: 'back.out(1.8)' })
                    .fromTo(all('.d-popup-line'), draw, { strokeDashoffset: 0, duration: 0.4, stagger: 0.2 })
                    .to(one('.d-cursor'), { x: 0, y: 0, duration: 0.9 }, '+=0.8')
                    .to(one('.d-popup'), { scale: 0, duration: 0.4 }, '<0.3')
                break
            case 'app':
                loop.fromTo(all('.d-tick'), draw, { strokeDashoffset: 0, duration: 0.35, stagger: 0.45 })
                    .fromTo(all('.d-row'), { opacity: 1 }, { opacity: 0.35, duration: 0.3, stagger: 0.45 }, 0.2)
                    .to(svg.querySelectorAll('.d-tick'), { opacity: 0, duration: 0.3 }, '+=1')
                    .to(all('.d-row'), { opacity: 1, duration: 0.3 }, '<')
                    .set(all('.d-tick'), { opacity: 1, strokeDashoffset: 1 })
                break
            case 'game': {
                const hero = all('.d-hero, .d-hero-eye')
                loop.set(one('.d-coin'), { scale: 1, opacity: 1, transformOrigin: '50% 50%' })
                    .fromTo(hero, { x: 0, opacity: 1 }, { x: 86, duration: 2, ease: 'none' })
                    // Up over the block, through the coin, and down clear of it.
                    .to(hero, { y: -38, duration: 0.42, ease: 'power2.out' }, 0.7)
                    .to(hero, { y: 0, duration: 0.42, ease: 'power2.in' }, 1.12)
                    .to(one('.d-coin'), { scale: 1.8, opacity: 0, duration: 0.3 }, 1.05)
                    .fromTo(one('.d-coin'), { scaleX: 1 }, { scaleX: 0.2, duration: 0.25, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 0)
                    .to(hero, { opacity: 0, duration: 0.25 })
                break
            }
            default:
                return null
        }
        return loop
    }
}
