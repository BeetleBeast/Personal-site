import { SplitText } from 'gsap/SplitText'

/** Splits text into pieces to animate, keeping it readable to screen readers. */
export class TextSplit {
    /**
     * Splits a paragraph into words for the eye without hiding it from screen readers:
     * no aria-label on the paragraph, no aria-hidden on the words.
     */
    static words(paragraph: Element): Element[] {
        // Spans: a div is not allowed inside a paragraph, and reads as a block of its own.
        return SplitText.create(paragraph, { type: 'words', aria: 'none', tag: 'span' }).words
    }

    /** Headings only: SplitText names the heading with aria-label and hides the letters. */
    static chars(element: Element | null): Element[] {
        return element ? SplitText.create(element, { type: 'words,chars', charsClass: 'char' }).chars : []
    }

    /** The parts matching a selector inside each of these elements. */
    static parts(elements: Element[], selector: string): Element[] {
        return elements.flatMap(element => [...element.querySelectorAll(selector)])
    }
}
