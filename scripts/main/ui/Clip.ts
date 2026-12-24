import type { ProjectImage } from '../../content/types'
import { PlaybackGate } from '../scenes/PlaybackGate'
import { Dom } from './Dom'

/**
 * A short silent recording that loops. Like a game's drawn cover it moves only while started, on
 * screen, in a visible tab and with motion allowed; until then its picture is shown, and the
 * recording itself is not even fetched.
 */
export class Clip {
    readonly element: HTMLVideoElement
    private readonly gate: PlaybackGate

    /** `described`: whether it tells a screen reader what it shows, or is left out as decoration. */
    constructor({ src, alt }: ProjectImage, video: string, described: boolean) {
        const element = Dom.el('video')
        element.width = 1280
        element.height = 800
        element.preload = 'none'
        // Browsers only let a silent video start by itself, and phones only one that stays in the page.
        element.muted = true
        element.loop = true
        element.playsInline = true
        element.disablePictureInPicture = true
        element.poster = src
        element.src = video
        if (described) {
            element.setAttribute('role', 'img')
            element.setAttribute('aria-label', alt)
        } else {
            element.setAttribute('aria-hidden', 'true')
        }
        this.element = element
        this.gate = new PlaybackGate(element, motionChanged => {
            this.update()
            // A paused video keeps its last frame, which may be a dark one: loading it again brings the picture back.
            if (motionChanged && !this.gate.motionAllowed) element.load()
        })
    }

    start(): void {
        this.gate.start()
        this.update()
    }

    stop(): void {
        this.gate.stop()
        this.update()
    }

    private update(): void {
        // Refused (a phone saving power) or cut short by a pause: the picture stays, which is fine.
        if (this.gate.open) this.element.play()?.catch(() => {})
        else this.element.pause()
    }
}
