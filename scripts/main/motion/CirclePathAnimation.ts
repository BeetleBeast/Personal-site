import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { DotCircle } from '../circle/DotCircle'
import { Animation } from './Animation'
import { MotionRules, type CircleStop, type MotionMode } from './MotionRules'

type Spot = Omit<CircleStop, 'at'>
type Place = 'opening' | 'projects' | 'rowStart' | 'rowEnd' | 'skills' | 'about' | 'process' | 'processRead' | 'questions' | 'end'

/**
 * The circle follows a path down the page, settling into a fitting spot behind each section.
 * Where the row of projects is pinned, the circle crosses it while it moves.
 */
export class CirclePathAnimation extends Animation {
    /** The id of the pinned row's ScrollTrigger (PinnedRowAnimation). */
    static readonly ROW = 'project-row'

    private static readonly SPOTS: Readonly<Record<'full' | 'swipe', Readonly<Partial<Record<Place, Spot>>>>> = {
        full: {
            opening: { x: 0.5, y: 0.46, radius: 0.4 },
            // Beside the paragraph.
            about: { x: 0.85, y: 0.52, radius: 0.4 },
            rowStart: { x: 0.78, y: 0.56, radius: 0.36 },
            rowEnd: { x: 0.22, y: 0.56, radius: 0.36 },
            skills: { x: 0.5, y: 0.52, radius: 0.48 },
            // Beside the steps; held there while the line draws.
            process: { x: 0.8, y: 0.5, radius: 0.34 },
            processRead: { x: 0.8, y: 0.5, radius: 0.34 },
            // The questions sit on the right, so the circle crosses to the left.
            questions: { x: 0.17, y: 0.52, radius: 0.34 },
            end: { x: 0.5, y: 0.38, radius: 0.3 },
        },
        swipe: {
            opening: { x: 0.5, y: 0.46, radius: 0.45 },
            // Off the lower right corner, under the paragraph.
            about: { x: 0.86, y: 0.8, radius: 0.46 },
            projects: { x: 0.5, y: 0.46, radius: 0.45 },
            skills: { x: 0.5, y: 0.46, radius: 0.45 },
            // Half off the right edge, away from the line and most of the words.
            process: { x: 1, y: 0.34, radius: 0.42 },
            processRead: { x: 1, y: 0.34, radius: 0.42 },
            questions: { x: 0, y: 0.6, radius: 0.42 },
            end: { x: 0.5, y: 0.4, radius: 0.42 },
        },
    }

    constructor(private readonly circle: DotCircle, private readonly mode: MotionMode) {
        super()
    }

    mount(): void {
        const spots = CirclePathAnimation.SPOTS[this.mode === 'full' ? 'full' : 'swipe']
        let stops: CircleStop[] = []
        const measure = () => { stops = CirclePathAnimation.stops(spots) }
        measure()
        ScrollTrigger.addEventListener('refresh', measure)
        this.onUndo(() => ScrollTrigger.removeEventListener('refresh', measure))

        const { circle } = this
        const follow = () => {
            const target = MotionRules.circleAt(stops, window.scrollY)
            const state = circle.state
            const k = 1 - Math.pow(1 - 0.12, gsap.ticker.deltaRatio(60))
            state.x += (target.x - state.x) * k
            state.y += (target.y - state.y) * k
            state.radius += (target.radius - state.radius) * k
        }
        gsap.ticker.add(follow)
        this.onUndo(() => gsap.ticker.remove(follow))
    }

    /** The scroll positions at which the circle reaches each spot, measured from the page as it is. */
    private static stops(spots: Readonly<Partial<Record<Place, Spot>>>): CircleStop[] {
        const height = window.innerHeight
        const box = (selector: string) => {
            const rect = document.querySelector(selector)?.getBoundingClientRect()
            return { top: (rect?.top ?? 0) + window.scrollY, height: rect?.height ?? 0 }
        }
        /** The scroll position with this section in the middle of the screen. */
        const centred = (selector: string) => box(selector).top + (box(selector).height - height) / 2
        const row = ScrollTrigger.getById(CirclePathAnimation.ROW)
        const steps = box('#process')

        const at: Record<Place, number> = {
            opening: 0,
            projects: centred('#projects'),
            rowStart: row?.start ?? 0,
            rowEnd: row?.end ?? 0,
            skills: box('#skills').top - height * 0.15,
            about: centred('#about'),
            // From the section filling the lower screen until the line through its steps is drawn.
            process: steps.top - height * 0.35,
            processRead: steps.top + steps.height - height * 0.7,
            questions: centred('#questions'),
            end: ScrollTrigger.maxScroll(window),
        }
        // Down the page in this order; a stop never lies before the one above it.
        let floor = 0
        return (Object.keys(at) as Place[]).flatMap(place => {
            const spot = spots[place]
            return spot ? [{ ...spot, at: floor = Math.max(floor, at[place]) }] : []
        })
    }
}
