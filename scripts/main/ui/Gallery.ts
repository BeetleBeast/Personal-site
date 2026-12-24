import type { ProjectImage } from '../../content/types'
import { Clip } from './Clip'
import { Dom } from './Dom'
import { PauseButton } from './PauseButton'

/**
 * One large picture with a strip of small ones under it; a small one shows itself in the large one.
 * A picture with a recording plays it when large, while the gallery is started.
 */
export class Gallery {
    readonly element: HTMLElement
    private readonly main: HTMLImageElement
    private readonly frame: HTMLElement
    private readonly buttons: HTMLButtonElement[]
    /** Shown only with a recording. */
    private readonly pause = PauseButton.build()
    /** The recording shown large, if that is what is shown. */
    private clip: Clip | null = null
    private started = false
    private shown = -1

    constructor(private readonly images: ProjectImage[]) {
        this.main = Dom.el('img', 'gallery-main')
        this.main.width = 1280
        this.main.height = 800
        this.buttons = images.length > 1 ? images.map((image, index) => this.thumb(image, index)) : []

        this.frame = Dom.el('div', 'gallery-frame', this.main)
        this.element = Dom.el('div', 'gallery', Dom.el('div', 'gallery-stage', this.frame, this.pause))
        if (this.buttons.length > 0) this.element.append(Dom.el('div', 'thumbs', ...this.buttons))
        this.show(0)
    }

    /** Shows picture `index` large and marks its thumbnail. */
    show(index: number): void {
        const image = this.images[index]
        if (!image) return
        this.buttons.forEach((button, i) => button.setAttribute('aria-current', String(i === index)))
        if (index === this.shown) return
        this.shown = index
        this.clip?.stop()
        this.clip = image.video ? new Clip(image, image.video, true) : null
        if (!this.clip) {
            this.main.src = image.src
            this.main.alt = image.alt
        }
        this.pause.hidden = !this.clip
        const large = this.clip?.element ?? this.main
        large.classList.add('gallery-main')
        this.frame.replaceChildren(large)
        if (this.started) this.clip?.start()
        Dom.replay(large, 'is-new')
    }

    /** Lets a recording play. */
    start(): void {
        this.started = true
        this.clip?.start()
    }

    stop(): void {
        this.started = false
        this.clip?.stop()
    }

    private thumb(image: ProjectImage, index: number): HTMLButtonElement {
        const picture = Dom.picture({ src: image.src, alt: '' })
        const button = Dom.el('button', '', picture)
        button.type = 'button'
        button.setAttribute('aria-label', `Picture ${index + 1} of ${this.images.length}: ${image.alt}`)
        button.addEventListener('click', () => this.show(index))
        return button
    }
}
