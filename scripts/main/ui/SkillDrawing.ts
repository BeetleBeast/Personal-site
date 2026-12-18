/**
 * One small line drawing per skill. They are complete and still as written here;
 * SkillsAnimation brings them to life. Lines that get drawn have pathLength 1.
 */
export class SkillDrawing {
    private static readonly DRAWINGS: Readonly<Record<string, { name: string, markup: string }>> = {
        'Websites': {
            name: 'website',
            markup: `
                <rect x="6" y="6" width="108" height="68" rx="7"/>
                <path d="M6 20h108"/>
                <circle cx="14" cy="13" r="2"/><circle cx="21" cy="13" r="2"/><circle cx="28" cy="13" r="2"/>
                <rect class="d-block" x="16" y="30" width="36" height="32" rx="3"/>
                <path class="d-line" pathLength="1" d="M62 34h40"/>
                <path class="d-line" pathLength="1" d="M62 45h30"/>
                <path class="d-line" pathLength="1" d="M62 56h36"/>`,
        },
        'Browser extensions': {
            name: 'extension',
            markup: `
                <rect x="6" y="6" width="108" height="24" rx="6"/>
                <path d="M15 18h46"/>
                <path class="d-piece" d="M89 13h4a2.5 2.5 0 0 1 5 0h4v4a2.5 2.5 0 0 1 0 5v4H89z"/>
                <g class="d-popup">
                    <rect x="56" y="36" width="54" height="38" rx="5"/>
                    <path class="d-popup-line" pathLength="1" d="M64 48h34"/>
                    <path class="d-popup-line" pathLength="1" d="M64 60h22"/>
                </g>
                <path class="d-cursor" d="M24 50v17l4.5-4.2 3.3 7.2 3.4-1.6-3.3-7h6.3z"/>`,
        },
        'Apps': {
            name: 'app',
            markup: `
                <rect x="38" y="3" width="44" height="74" rx="8"/>
                <path d="M54 10h12"/>
                <rect x="45" y="20" width="10" height="10" rx="2"/><path class="d-tick" pathLength="1" d="M47.5 25l2.3 2.3 4-4.6"/><path class="d-row" d="M60 25h15"/>
                <rect x="45" y="37" width="10" height="10" rx="2"/><path class="d-tick" pathLength="1" d="M47.5 42l2.3 2.3 4-4.6"/><path class="d-row" d="M60 42h11"/>
                <rect x="45" y="54" width="10" height="10" rx="2"/><path class="d-tick" pathLength="1" d="M47.5 59l2.3 2.3 4-4.6"/><path class="d-row" d="M60 59h13"/>`,
        },
        'Games': {
            name: 'game',
            markup: `
                <path d="M4 72h112"/>
                <rect x="62" y="58" width="14" height="14" rx="2"/>
                <circle class="d-coin" cx="69" cy="30" r="5"/>
                <rect class="d-hero" x="14" y="56" width="14" height="16" rx="3"/>
                <path class="d-hero-eye" d="M23 62v2"/>`,
        },
    }

    /** The drawing for a skill's title, or null when it has none. */
    static for(title: string): SVGSVGElement | null {
        const drawing = SkillDrawing.DRAWINGS[title]
        if (!drawing) return null
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
        svg.setAttribute('viewBox', '0 0 120 80')
        svg.setAttribute('aria-hidden', 'true')
        svg.setAttribute('focusable', 'false')
        svg.dataset['drawing'] = drawing.name
        svg.classList.add('skill-drawing')
        // Fixed markup from this file, never content.
        svg.innerHTML = drawing.markup
        return svg
    }
}
