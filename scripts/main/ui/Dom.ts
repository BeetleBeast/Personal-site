import type { ProjectImage } from '../../content/types'

/** Builds the page's elements. */
export class Dom {
    /** Creates an element. String children become text nodes, never markup. */
    static el<K extends keyof HTMLElementTagNameMap>(
        tag: K,
        className = '',
        ...children: (Node | string)[]
    ): HTMLElementTagNameMap[K] {
        const node = document.createElement(tag)
        if (className) node.className = className
        node.append(...children)
        return node
    }

    /** A project picture, loaded when it comes near. */
    static picture({ src, alt }: ProjectImage): HTMLImageElement {
        const img = Dom.el('img')
        img.loading = 'lazy'
        img.width = 1280
        img.height = 800
        img.alt = alt
        img.src = src
        return img
    }

    /** Restarts a CSS animation: takes its class off, lets the browser notice, puts it back. */
    static replay(element: HTMLElement, className: string): void {
        element.classList.remove(className)
        void element.offsetWidth
        element.classList.add(className)
    }
}
