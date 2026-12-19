import type { ProjectImage } from '../../content/types'
import { Dom } from './Dom'

/** One large picture with a strip of small ones under it; a small one shows itself in the large one. */
export class Gallery {
    readonly element: HTMLElement
    private readonly main: HTMLImageElement
    private readonly buttons: HTMLButtonElement[]

    constructor(private readonly images: ProjectImage[]) {
        this.main = Dom.el('img', 'gallery-main')
        this.main.width = 1280
        this.main.height = 800
        this.buttons = images.length > 1 ? images.map((image, index) => this.thumb(image, index)) : []

        const frame = Dom.el('div', 'gallery-frame', this.main)
        this.element = Dom.el('div', 'gallery', frame)
        if (this.buttons.length > 0) this.element.append(Dom.el('div', 'thumbs', ...this.buttons))
        this.show(0)
    }

    /** Shows picture `index` large and marks its thumbnail. */
    show(index: number): void {
        const image = this.images[index]
        if (!image) return
        const changed = this.main.getAttribute('src') !== image.src
        this.main.src = image.src
        this.main.alt = image.alt
        this.buttons.forEach((button, i) => button.setAttribute('aria-current', String(i === index)))
        if (changed) Dom.replay(this.main, 'is-new')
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
