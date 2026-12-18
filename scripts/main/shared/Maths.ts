/** Small number helpers shared by the circle and the motion. */
export class Maths {
    /** Keeps a value between 0 and 1. */
    static clamp(value: number): number {
        return Math.min(1, Math.max(0, value))
    }

    /** An S-curve from 0 to 1: slow at both ends. Values outside 0..1 are held at the ends. */
    static smooth(t: number): number {
        const c = Maths.clamp(t)
        return c * c * (3 - 2 * c)
    }

    /** The value a share t of the way from one number to another. */
    static mix(from: number, to: number, t: number): number {
        return from + (to - from) * t
    }
}
