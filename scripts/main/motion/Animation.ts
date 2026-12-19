/**
 * One piece of motion: an entrance, a pinned row, a hover effect. `mount()` sets it up and hands
 * over an undo for every change the moment it makes it, so `revert()` puts the page back even
 * after a throw halfway through `mount()`.
 *
 * GSAP tweens and ScrollTriggers made during `mount()` belong to the MotionController's
 * gsap.matchMedia context, which reverts them; only changes outside GSAP need `onUndo`.
 */
export abstract class Animation {
    private readonly undos: (() => void)[] = []

    abstract mount(): void

    /** Undoes everything registered, newest first. Safe to call more than once. */
    revert(): void {
        while (this.undos.length > 0) this.undos.pop()!()
    }

    /** Registers how to undo a change, as soon as the change is made. */
    protected onUndo(undo: () => void): void {
        this.undos.push(undo)
    }

    /** Mounts a smaller animation as part of this one; reverting this one reverts it too. */
    protected include(part: Animation): void {
        this.onUndo(() => part.revert())
        part.mount()
    }
}
