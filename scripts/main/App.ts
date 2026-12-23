import { projects } from '../content/projects'
import { site } from '../content/site'
import { DotCircle } from './circle/DotCircle'
import { MotionController } from './motion/MotionController'
import { AboutSection } from './ui/AboutSection'
import { ContactSection } from './ui/ContactSection'
import { Dom } from './ui/Dom'
import { NowSection } from './ui/NowSection'
import { OpeningSection } from './ui/OpeningSection'
import { ProcessSection } from './ui/ProcessSection'
import { ProjectDialog } from './ui/ProjectDialog'
import { ProjectsSection } from './ui/ProjectsSection'
import { QuestionsSection } from './ui/QuestionsSection'
import type { Section } from './ui/Section'
import { SkillsSection } from './ui/SkillsSection'

/** The whole page: its sections, the project popup, the dot circle and the motion. */
export class App {
    readonly dialog = new ProjectDialog()
    private motion: MotionController | null = null
    /** The row behind the popup and the skills below it: their moving pictures rest while the popup is open. */
    private readonly row = new ProjectsSection(projects, project => {
        this.row.pauseCovers()
        this.skills.pauseScenes()
        this.dialog.open(project)
    })
    readonly skills = new SkillsSection()

    constructor(private readonly root: HTMLElement) {
        this.dialog.element.addEventListener('close', () => {
            this.row.resumeCovers()
            this.skills.resumeScenes()
        })
    }

    /** Builds the page and starts the circle and the motion. */
    start(): void {
        this.render()
        const canvas = document.createElement('canvas')
        canvas.id = 'dot-circle'
        canvas.setAttribute('aria-hidden', 'true')
        // In the page before the circle measures it.
        document.body.prepend(canvas)
        // The motion decides per device whether the circle runs or is drawn once.
        this.motion = new MotionController(new DotCircle(canvas))
        this.motion.start()
    }

    /** Undoes all motion; the page stays, plain and readable. */
    stop(): void {
        this.motion?.stop()
    }

    /** Builds the page's content alone, without circle or motion. */
    render(): void {
        this.root.replaceChildren(
            Dom.el('main', '', ...this.sections().map(section => section.render())),
            this.dialog.element,
        )
    }

    /** The page's sections, top to bottom. Add a section here, and its animation in MotionController. */
    protected sections(): Section[] {
        return [
            new OpeningSection(),
            this.row,
            this.skills,
            new AboutSection(),
            ...(site.now.length > 0 ? [new NowSection(site.now)] : []),
            new ProcessSection(),
            new QuestionsSection(),
            new ContactSection(),
        ]
    }
}
