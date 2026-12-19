import { Maths } from '../shared/Maths'

export type MotionMode = 'full' | 'swipe' | 'still'

/** Where the circle is at one scroll position. x, y: fraction of the viewport; radius: of its smaller side. */
export interface CircleStop { at: number, x: number, y: number, radius: number }

/** The pure decisions behind the motion: which mode, how far, where. No DOM, no GSAP. */
export class MotionRules {
    /** Narrow means a viewport under this many pixels wide. */
    static readonly NARROW = 800
    /** The page's own accent: the circle wears it outside the project row. */
    static readonly HOME = '#6f8cff'

    static mode(reducedMotion: boolean, width: number): MotionMode {
        if (reducedMotion) return 'still'
        return width < MotionRules.NARROW ? 'swipe' : 'full'
    }

    /** How far the row has to move for its last box to end in view. */
    static trackDistance(trackWidth: number, viewportWidth: number): number {
        return Math.max(0, trackWidth - viewportWidth)
    }

    /**
     * The page scroll position that centres a box of the pinned row, given the box's place in the row,
     * how far the row travels, and where the pin starts. One pixel of scroll moves the row one pixel.
     */
    static scrollForCard(cardLeft: number, cardWidth: number, viewportWidth: number, distance: number, start: number): number {
        const centred = cardLeft + cardWidth / 2 - viewportWidth / 2
        return start + Math.min(distance, Math.max(0, centred))
    }

    /** The circle between the stops around this scroll position, easing out of one into the next. */
    static circleAt(stops: readonly CircleStop[], scroll: number): { x: number, y: number, radius: number } {
        const first = stops[0]
        if (!first) return { x: 0.5, y: 0.5, radius: 0.4 }
        let from = first
        for (const to of stops) {
            if (scroll < to.at) {
                const t = to.at > from.at ? Maths.smooth((scroll - from.at) / (to.at - from.at)) : 1
                return { x: Maths.mix(from.x, to.x, t), y: Maths.mix(from.y, to.y, t), radius: Maths.mix(from.radius, to.radius, t) }
            }
            from = to
        }
        return { x: from.x, y: from.y, radius: from.radius }
    }
}
