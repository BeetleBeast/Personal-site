import { gsap } from 'gsap'
import type { DotCircle } from '../circle/DotCircle'
import { Animation } from './Animation'
import { MotionRules, type MotionMode } from './MotionRules'

/**
 * Puts the circle in its place for the mode: running behind the opening, or,
 * for a visitor who turned motion off, drawn once and left still.
 */
export class CircleAnimation extends Animation {
    constructor(private readonly circle: DotCircle, private readonly mode: MotionMode) {
        super()
    }

    mount(): void {
        const { circle, mode } = this
        this.onUndo(() => gsap.killTweensOf(circle.state))

        if (mode === 'still') {
            circle.stop()
            Object.assign(circle.state, {
                x: 0.5,
                y: 0.46,
                radius: window.innerWidth < MotionRules.NARROW ? 0.45 : 0.4,
                colour: MotionRules.HOME,
                form: 1,
            })
            circle.draw(performance.now())
            return
        }

        circle.state.x = 0.5
        circle.state.y = 0.46
        circle.state.radius = mode === 'full' ? 0.4 : 0.45
        circle.state.colour = MotionRules.HOME
        circle.start()
    }
}
