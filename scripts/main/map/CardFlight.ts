import { gsap } from 'gsap'
import { Dom } from '../ui/Dom'

/** A copy of a card's picture travels between the card and the project's place as the camera flies. */
export class CardFlight {
    private copy: HTMLElement | null = null
    private tween: gsap.core.Tween | null = null
    /** The longest a landing waits for a recording to reach the frame that was carried, in ms. */
    private static readonly SEEK = 400
    /** The card's picture and the project's, out of sight while the copy stands for them. */
    private hidden: HTMLElement[] = []

    constructor(private readonly context: gsap.Context) {}

    /** `from` as it is on screen now; `to` where it will be once the camera has arrived. */
    fly(from: HTMLElement, to: HTMLElement, camera: { zoom: number, dx: number, dy: number }): void {
        // Redirected on the way: the new flight leaves from where the copy is now.
        const inFlight = this.copy?.getBoundingClientRect()
        this.revert()
        const copy = Dom.el('div', 'card-flight', ...[...from.children].map(child => CardFlight.copyOf(child)))
        copy.setAttribute('aria-hidden', 'true')
        document.body.append(copy)
        this.copy = copy

        const start = inFlight ?? from.getBoundingClientRect()
        const end = CardFlight.arrivedRect(to, camera.zoom)
        end.x += camera.dx
        end.y += camera.dy
        this.hidden = [from, to]
        for (const element of this.hidden) element.style.visibility = 'hidden'
        const video = to.querySelector('video')
        const source = from.querySelector('video')
        // The same recording at both ends goes on from the frame that is carried across.
        const moment = video && source?.getAttribute('src') === video.getAttribute('src') ? source!.currentTime : null
        if (video && moment !== null) video.currentTime = moment
        this.context.add(() => {
            this.tween = gsap.fromTo(copy,
                { x: start.left, y: start.top, width: start.width, height: start.height },
                { ...end, duration: 1, ease: 'power3.inOut', onComplete: () => this.land(video, moment) })
        })
    }

    /** Puts the real picture back, once its recording is at the frame the copy shows. */
    private land(video: HTMLVideoElement | null, moment: number | null): void {
        if (!video || moment === null || video.readyState < HTMLMediaElement.HAVE_METADATA) return this.revert()
        const copy = this.copy
        // A new flight may have replaced this one in the meantime.
        const done = (): void => { if (this.copy === copy) this.revert() }
        video.addEventListener('seeked', done, { once: true })
        window.setTimeout(done, CardFlight.SEEK)
        video.currentTime = moment
    }

    revert(): void {
        this.tween?.kill()
        this.tween = null
        this.copy?.remove()
        this.copy = null
        for (const element of this.hidden) {
            element.style.removeProperty('visibility')
            if (element.getAttribute('style') === '') element.removeAttribute('style')
        }
        this.hidden = []
    }

    /** Where an element lands: its spot inside its place, with that place centred on screen. */
    private static arrivedRect(element: HTMLElement, zoom: number): { x: number, y: number, width: number, height: number } {
        const place = element.closest<HTMLElement>('[data-place]')!
        const outer = place.getBoundingClientRect()
        const inner = element.getBoundingClientRect()
        const scale = zoom || 1
        const world = place.parentElement
        return {
            x: ((world?.clientWidth || window.innerWidth) - place.offsetWidth) / 2 + (inner.left - outer.left) / scale,
            y: ((world?.clientHeight || window.innerHeight) - place.offsetHeight) / 2 + (inner.top - outer.top) / scale,
            width: inner.width / scale,
            height: inner.height / scale,
        }
    }

    /** A canvas is copied empty and a video back at its start, so the picture on them now is drawn across. */
    private static copyOf(node: Element): Element {
        if (node instanceof HTMLVideoElement && node.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
            const still = Dom.el('canvas', node.className)
            still.width = node.videoWidth
            still.height = node.videoHeight
            still.getContext('2d')?.drawImage(node, 0, 0)
            return still
        }
        const copy = node.cloneNode(true) as Element
        if (node instanceof HTMLCanvasElement && copy instanceof HTMLCanvasElement && node.width > 0) {
            copy.getContext('2d')?.drawImage(node, 0, 0)
        }
        return copy
    }
}
