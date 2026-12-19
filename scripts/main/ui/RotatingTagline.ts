import { Dom } from './Dom'

/** One word of a line that changes on a timer: websites, apps, ... The caller decides whether it runs. */
export class RotatingTagline {
    /** How long a word takes to fade out; the same as word-out in main.css. */
    static readonly FADE_OUT_MS = 350

    private index = 0
    private timer: ReturnType<typeof setInterval> | null = null

    constructor(
        private readonly element: HTMLElement,
        private readonly words: string[],
        private readonly intervalMs = 1700,
    ) {
        // Left alone when it already reads the first word: it may be split into letters for an entrance.
        if (element.textContent !== words[0]) element.textContent = words[0] ?? ''
    }

    /** Changes the word every interval. Calling it again does not start a second timer. */
    start(): void {
        if (this.timer !== null || this.words.length < 2) return
        this.element.style.setProperty('--word-out-at', `${this.intervalMs - RotatingTagline.FADE_OUT_MS}ms`)
        // The first word did not fade in here, but it leaves like the others.
        this.element.classList.add('is-first')
        this.timer = setInterval(() => this.next(), this.intervalMs)
    }

    stop(): void {
        if (this.timer !== null) clearInterval(this.timer)
        this.timer = null
    }

    /** Shows the next word, wrapping round at the end, and returns it. */
    next(): string {
        this.index = (this.index + 1) % this.words.length
        const word = this.words[this.index] ?? ''
        this.element.textContent = word
        this.element.classList.remove('is-first')
        Dom.replay(this.element, 'is-new')
        return word
    }
}
