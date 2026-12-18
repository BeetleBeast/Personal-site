import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { projects } from '../../content/projects'
import type { DotCircle } from '../circle/DotCircle'
import { Animation } from './Animation'
import { CardFloatAnimation } from './CardFloatAnimation'
import { CardTiltAnimation } from './CardTiltAnimation'
import { CirclePainter } from './CirclePainter'
import { HeadingAnimation } from './HeadingAnimation'
import { MotionRules, type CircleStop } from './MotionRules'
import { TextSplit } from './TextSplit'

/** Projects, wide screens: the section stays, the row moves with the scroll, the circle crosses it. */
export class PinnedRowAnimation extends Animation {
    private section!: HTMLElement
    private track!: HTMLElement
    private cards: HTMLElement[] = []
    private last!: HTMLElement

    constructor(private readonly circle: DotCircle) {
        super()
    }

    mount(): void {
        const section = document.querySelector<HTMLElement>('#projects')
        const track = section?.querySelector<HTMLElement>('.track')
        const cards = [...document.querySelectorAll<HTMLElement>('#projects .card')]
        const last = cards.at(-1)
        if (!section || !track || !last) return
        this.section = section
        this.track = track
        this.cards = cards
        this.last = last

        this.include(new HeadingAnimation(section.querySelector('h2')))
        const row = this.pinRow(this.addProgressBar())
        const pin = row.scrollTrigger!
        this.swingIn()
        this.layer(row)
        this.include(new CardFloatAnimation(cards, section, pin))
        this.include(new CardTiltAnimation(cards))
        this.followFocus(pin)
        this.moveCircle(pin)
    }

    private viewport(): number {
        return document.documentElement.clientWidth
    }

    /** How far the row travels. Measured without transforms, so it stays right while the row is moved. */
    private distance(): number {
        const rowWidth = this.last.offsetLeft + this.last.offsetWidth + parseFloat(getComputedStyle(this.track).paddingRight)
        return MotionRules.trackDistance(rowWidth, this.viewport())
    }

    /** The bar runs through the projects' own colours. */
    private addProgressBar(): HTMLElement {
        const progress = document.createElement('div')
        progress.className = 'row-progress'
        progress.setAttribute('aria-hidden', 'true')
        progress.style.setProperty('--project-colours', projects.map(project => project.colour).join(', '))
        this.section.append(progress)
        this.onUndo(() => progress.remove())
        return progress
    }

    private pinRow(progress: HTMLElement): gsap.core.Timeline {
        const { section, track } = this
        const row = gsap.timeline({
            scrollTrigger: {
                trigger: section,
                start: 'top top',
                end: () => `+=${this.distance()}`,
                pin: true,
                scrub: 0.6,
                invalidateOnRefresh: true,
            },
        })
        row.to(track, { x: () => -this.distance(), ease: 'none' }, 0)
            .fromTo(progress, { scaleX: 0 }, { scaleX: 1, ease: 'none' }, 0)

        const pin = row.scrollTrigger!
        // The scrubbed pin can render the row once more while the context reverts; finish it here first.
        this.onUndo(() => {
            pin.kill(true)
            row.revert()
            gsap.set(track, { clearProps: 'transform,translate,rotate,scale' })
        })
        return row
    }

    /** The boxes swing up into place as the section arrives. */
    private swingIn(): void {
        gsap.from(TextSplit.parts(this.cards, '.card-open'), {
            y: 180,
            rotation: i => 5 + i * 2,
            opacity: 0,
            stagger: 0.08,
            duration: 1.1,
            ease: 'power3.out',
            scrollTrigger: { trigger: this.section, start: 'top 80%' },
        })
    }

    /** Layers: inside each box the picture and the name slide at their own speeds as the box crosses. */
    private layer(row: gsap.core.Timeline): void {
        for (const card of this.cards) {
            const crossing = { trigger: card, containerAnimation: row, start: 'left right', end: 'right left', scrub: true }
            const img = card.querySelector('.card-shot img')
            if (img) gsap.fromTo(img, { xPercent: -8, scale: 1.2 }, { xPercent: 8, scale: 1.2, ease: 'none', scrollTrigger: crossing })
            gsap.fromTo(TextSplit.parts([card], '.card-label'), { x: 18 }, { x: -18, ease: 'none', scrollTrigger: crossing })
        }
    }

    /** A box reached by Tab is brought to the middle by scrolling the page, which moves the row. */
    private followFocus(pin: ScrollTrigger): void {
        const onFocus = (event: FocusEvent) => {
            const button = event.target as Element
            const card = button.closest<HTMLElement>('.card')
            if (!card || !button.matches(':focus-visible')) return
            const top = MotionRules.scrollForCard(card.offsetLeft, card.offsetWidth, this.viewport(), this.distance(), pin.start)
            const go = () => window.scrollTo({ top, behavior: 'instant' })
            go()
            // The browser may still scroll the box into view after this; have the last word.
            requestAnimationFrame(go)
        }
        this.track.addEventListener('focusin', onFocus)
        this.onUndo(() => this.track.removeEventListener('focusin', onFocus))
    }

    /** The circle follows a path down the page, crossing the row while it moves, and wears each box's colour. */
    private moveCircle(pin: ScrollTrigger): void {
        let stops: CircleStop[] = []
        const measure = () => {
            const height = window.innerHeight
            const top = (selector: string) => (document.querySelector(selector)?.getBoundingClientRect().top ?? 0) + window.scrollY
            const max = ScrollTrigger.maxScroll(window)
            const wanted: CircleStop[] = [
                { at: 0, x: 0.5, y: 0.46, radius: 0.4 },
                { at: pin.start, x: 0.78, y: 0.56, radius: 0.36 },
                { at: pin.end, x: 0.22, y: 0.56, radius: 0.36 },
                { at: top('#skills') - height * 0.15, x: 0.5, y: 0.52, radius: 0.48 },
                { at: max, x: 0.5, y: 0.38, radius: 0.3 },
            ]
            let floor = 0
            stops = wanted.map(stop => ({ ...stop, at: floor = Math.max(floor, stop.at) }))
        }
        measure()
        ScrollTrigger.addEventListener('refresh', measure)
        this.onUndo(() => ScrollTrigger.removeEventListener('refresh', measure))

        const { circle, cards } = this
        const painter = new CirclePainter(circle)
        const follow = () => {
            const target = MotionRules.circleAt(stops, window.scrollY)
            const state = circle.state
            const k = 1 - Math.pow(1 - 0.12, gsap.ticker.deltaRatio(60))
            state.x += (target.x - state.x) * k
            state.y += (target.y - state.y) * k
            state.radius += (target.radius - state.radius) * k

            const scroll = window.scrollY
            const near = window.innerHeight * 0.5
            if (scroll < pin.start - near || scroll > pin.end + near) return painter.paint(MotionRules.HOME)
            // Each box has its turn as the row passes: the first as the pin starts, the last as it ends.
            // Going by where the circle is would skip the boxes at both ends, as it moves against the row.
            painter.paint(CirclePainter.colourOf(cards[Math.round(pin.progress * (cards.length - 1))]!))
        }
        gsap.ticker.add(follow)
        this.onUndo(() => gsap.ticker.remove(follow))
    }
}
