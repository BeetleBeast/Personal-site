/** Random numbers that come out the same on every visit for the same seed (mulberry32). */
export class SeededRandom {
    constructor(private seed: number) {}

    /** A number from 0 up to, not including, 1. */
    next(): number {
        this.seed = (this.seed + 0x6d2b79f5) | 0
        return SeededRandom.mix(this.seed)
    }

    /** A number from `min` up to `max`. */
    range(min: number, max: number): number {
        return min + (max - min) * this.next()
    }

    /** A whole number from `min` to `max`, both included. */
    int(min: number, max: number): number {
        return Math.floor(this.range(min, max + 1))
    }

    /** A fixed number from 0 up to 1 for a whole number `n`: the same `n` always gives the same answer. */
    static at(n: number, seed = 0): number {
        return SeededRandom.mix((Math.imul(n | 0, 0x9e3779b1) + seed) | 0)
    }

    private static mix(value: number): number {
        let t = Math.imul(value ^ (value >>> 15), 1 | value)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}
