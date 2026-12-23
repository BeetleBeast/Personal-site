import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import type { DotCircle } from '../circle/DotCircle'
import { AboutAnimation } from './AboutAnimation'
import type { Animation } from './Animation'
import { CircleAnimation } from './CircleAnimation'
import { CirclePathAnimation } from './CirclePathAnimation'
import { ContactAnimation } from './ContactAnimation'
import { MapAnimation } from './MapAnimation'
import { MotionRules, type MotionMode } from './MotionRules'
import { OpeningAnimation, type IntroState } from './OpeningAnimation'
import { PopupAnimation } from './PopupAnimation'
import { ProcessAnimation } from './ProcessAnimation'
import { QuestionsAnimation } from './QuestionsAnimation'
import { SkillsAnimation } from './SkillsAnimation'
import { SwipeRowAnimation } from './SwipeRowAnimation'

/**
 * Runs the page's motion for the device as it is now, and sets it up again whenever its width or
 * motion setting changes. Motion is decoration: if any animation throws while mounting, everything
 * mounted so far is undone and the page stays plain and fully readable.
 */
export class MotionController {
    static {
        gsap.registerPlugin(ScrollTrigger, SplitText)
        // A phone's address bar coming and going is not a reason to measure everything again.
        ScrollTrigger.config({ ignoreMobileResize: true })
    }

    /** GSAP runs the setup only while at least one condition matches; reduce or moving always does. */
    private static readonly CONDITIONS = {
        reduce: '(prefers-reduced-motion: reduce)',
        moving: '(prefers-reduced-motion: no-preference)',
        wide: `(min-width: ${MotionRules.NARROW}px)`,
    }

    private media: gsap.MatchMedia | null = null
    private readonly intro: IntroState = { done: false }

    constructor(private readonly circle: DotCircle) {}

    start(): void {
        this.stop()
        this.media = gsap.matchMedia()
        this.media.add(MotionController.CONDITIONS, context => this.setUp(context))
    }

    /** Undoes all motion: every style, pin and listener it added. */
    stop(): void {
        this.media?.revert()
        this.media = null
    }

    /**
     * The animations for a mode, in the order they are set up. Add a new animation here, in page
     * order. The circle comes first, as later ones read and move it. Wide screens are a map and
     * do not scroll; narrow ones scroll, and the circle's path comes last but the popup.
     */
    protected animations(mode: MotionMode, context: gsap.Context): Animation[] {
        const { circle } = this
        if (mode === 'still') return [new CircleAnimation(circle, mode)]
        const opening = [new CircleAnimation(circle, mode), new OpeningAnimation(circle, mode, this.intro)]
        if (mode === 'full') return [...opening, new MapAnimation(circle, context)]
        return [
            ...opening,
            new SwipeRowAnimation(circle),
            new SkillsAnimation(),
            new AboutAnimation(),
            new ProcessAnimation(),
            new QuestionsAnimation(),
            new ContactAnimation(),
            new CirclePathAnimation(circle),
            new PopupAnimation(context),
        ]
    }

    private setUp(context: gsap.Context): (() => void) | undefined {
        const { reduce, wide } = context.conditions ?? {}
        // The width as the media query saw it, so the mode always agrees with the query that chose it.
        const width = wide ? Math.max(window.innerWidth, MotionRules.NARROW) : Math.min(window.innerWidth, MotionRules.NARROW - 1)
        const mode = MotionRules.mode(Boolean(reduce), width)
        const root = document.documentElement

        const mounted: Animation[] = []
        const undo = () => {
            while (mounted.length > 0) mounted.pop()!.revert()
            delete root.dataset['motion']
        }

        try {
            root.dataset['motion'] = mode
            for (const animation of this.animations(mode, context)) {
                // Listed before mounting, so a throw halfway through still gets its changes undone.
                mounted.push(animation)
                animation.mount()
            }
        } catch (error) {
            console.error('Motion turned off after an error:', error)
            context.revert()
            undo()
            this.circle.state.form = 1
            return undefined
        }
        return undo
    }
}
