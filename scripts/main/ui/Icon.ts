/** Small line icons, drawn as SVG so they stay crisp at any size. Hidden from screen readers. */
export class Icon {
    private static readonly NS = 'http://www.w3.org/2000/svg'

    /** Two crossing strokes. */
    static close(): SVGSVGElement {
        return Icon.draw(14, 'M1.5 1.5l11 11M12.5 1.5l-11 11', 1.5)
    }

    /** An arrow pointing up and out: the link leaves the page. */
    static external(): SVGSVGElement {
        return Icon.draw(10, 'M2 8l6-6M3 2h5v5', 1.4)
    }

    /** A larger arrow pointing straight on, for the project boxes: further in, not away. */
    static forward(): SVGSVGElement {
        return Icon.draw(18, 'M3 9h12M10 4l5 5-5 5', 1.75)
    }

    /** Two upright bars. */
    static pause(): SVGSVGElement {
        return Icon.draw(14, 'M4.5 2.5v9M9.5 2.5v9', 2)
    }

    /** A triangle pointing on. */
    static play(): SVGSVGElement {
        return Icon.draw(14, 'M4 2.5l7 4.5l-7 4.5z', 1.5)
    }

    private static draw(size: number, path: string, strokeWidth: number): SVGSVGElement {
        const svg = document.createElementNS(Icon.NS, 'svg')
        svg.setAttribute('width', String(size))
        svg.setAttribute('height', String(size))
        svg.setAttribute('viewBox', `0 0 ${size} ${size}`)
        svg.setAttribute('aria-hidden', 'true')
        svg.setAttribute('focusable', 'false')
        svg.setAttribute('class', 'icon')
        const line = document.createElementNS(Icon.NS, 'path')
        line.setAttribute('d', path)
        line.setAttribute('fill', 'none')
        line.setAttribute('stroke', 'currentColor')
        line.setAttribute('stroke-width', String(strokeWidth))
        line.setAttribute('stroke-linecap', 'round')
        line.setAttribute('stroke-linejoin', 'round')
        svg.append(line)
        return svg
    }
}
