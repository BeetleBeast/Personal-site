/**
 * Turns wheel events into single moves. A place scrolls itself first; only scrolling past its end
 * gathers, and after a move the wheel is deaf until it falls quiet, so a trackpad's long glide
 * makes one flight and not several.
 */
export class WheelTravel {
    private static readonly THRESHOLD = 100
    private static readonly QUIET_MS = 200

    private total = 0
    private locked = false
    private last = -Infinity

    /** `atEdge`: the place cannot scroll further that way. Returns the move to make, or 0. */
    push(delta: number, timeMs: number, atEdge: boolean): 1 | -1 | 0 {
        if (timeMs - this.last > WheelTravel.QUIET_MS) {
            this.total = 0
            this.locked = false
        }
        this.last = timeMs
        if (this.locked) return 0
        if (!atEdge) {
            this.total = 0
            return 0
        }
        if (Math.sign(delta) !== Math.sign(this.total)) this.total = 0
        this.total += delta
        if (Math.abs(this.total) < WheelTravel.THRESHOLD) return 0
        this.locked = true
        const step = this.total > 0 ? 1 : -1
        this.total = 0
        return step
    }
}
