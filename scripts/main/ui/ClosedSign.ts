import { Dom } from './Dom'

/** A shop sign on two strings: no new clients for now. */
export class ClosedSign {
    readonly element: HTMLElement

    constructor() {
        const strings = Dom.el('span', 'sign-strings')
        strings.setAttribute('aria-hidden', 'true')
        this.element = Dom.el('div', 'sign',
            strings,
            Dom.el('p', 'sign-board',
                Dom.el('strong', '', 'Closed for now'),
                Dom.el('span', '', 'I\u2019m not taking clients right now. This is how it goes when I do.')))
    }
}
