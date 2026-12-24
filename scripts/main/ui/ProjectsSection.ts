import type { Project } from '../../content/types'
import { Dom } from './Dom'
import { PauseButton } from './PauseButton'
import { ProjectCard } from './ProjectCard'
import { Section } from './Section'

/** The row of project boxes. */
export class ProjectsSection extends Section {
    readonly id = 'projects'
    private cards: ProjectCard[] = []

    constructor(private readonly projects: readonly Project[], private readonly onOpen: (project: Project) => void) {
        super()
    }

    /** Stills the games' moving covers, while something covers the row. */
    pauseCovers(): void {
        for (const card of this.cards) card.pause()
    }

    resumeCovers(): void {
        for (const card of this.cards) card.resume()
    }

    protected content(): Node[] {
        for (const card of this.cards) card.pause()
        this.cards = this.projects.map(project => new ProjectCard(project, this.onOpen))
        const track = Dom.el('div', 'track', ...this.cards.map(card => card.element))
        track.addEventListener('focusin', event => ProjectsSection.revealFocusedCard(track, event.target as Element))
        return [Dom.el('h2', '', 'Projects'), PauseButton.build(), track]
    }

    /**
     * Browsers leave a half-hidden box where it is when Tab reaches it. Only the row
     * is scrolled, and only for the keyboard: moving a box under a pointer would lose the click.
     */
    private static revealFocusedCard(track: HTMLElement, button: Element): void {
        const card = button.closest<HTMLElement>('.card')
        const first = track.querySelector<HTMLElement>('.card')
        if (!card || !first || !button.matches(':focus-visible')) return

        const row = track.getBoundingClientRect()
        const box = card.getBoundingClientRect()
        if (box.left < row.left || box.right > row.right) track.scrollLeft = card.offsetLeft - first.offsetLeft
    }
}
