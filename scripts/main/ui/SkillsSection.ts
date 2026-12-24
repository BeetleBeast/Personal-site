import { site } from '../../content/site'
import { AppScene } from '../scenes/demo/AppScene'
import type { DemoScene } from '../scenes/demo/DemoScene'
import { ExtensionScene } from '../scenes/demo/ExtensionScene'
import { GameScene } from '../scenes/demo/GameScene'
import { WebsiteScene } from '../scenes/demo/WebsiteScene'
import { Dom } from './Dom'
import { PauseButton } from './PauseButton'
import { Section } from './Section'

/** What I can do: one box per skill, each with a small moving scene of that kind of work. */
export class SkillsSection extends Section {
    private static readonly SCENES: Readonly<Record<string, new () => DemoScene>> = {
        'Websites': WebsiteScene,
        'Browser extensions': ExtensionScene,
        'Apps': AppScene,
        'Games': GameScene,
    }

    readonly id = 'skills'
    private demos: DemoScene[] = []

    /** The scenes on the page now, in skill order. */
    get scenes(): readonly DemoScene[] {
        return this.demos
    }

    /** Stills the scenes, while something covers them. */
    pauseScenes(): void {
        for (const scene of this.demos) scene.pause()
    }

    resumeScenes(): void {
        for (const scene of this.demos) scene.play()
    }

    protected content(): Node[] {
        // Built again: the old scenes are let go, timelines and all.
        for (const scene of this.demos) scene.destroy()
        this.demos = []
        const boxes = site.skills.map(({ title, text }) => {
            const Scene = SkillsSection.SCENES[title]
            const scene = Scene ? new Scene() : null
            if (scene) this.demos.push(scene)
            return Dom.el('div', 'skill',
                ...(scene ? [scene.element] : []),
                Dom.el('div', 'skill-text', Dom.el('h3', '', title), Dom.el('p', '', text)))
        })
        this.resumeScenes()
        return [Dom.el('h2', '', 'What I can do'), PauseButton.build(), ...boxes]
    }
}
