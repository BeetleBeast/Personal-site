import type { CoverKind } from '../../content/types'
import type { CanvasScene } from '../scenes/CanvasScene'
import { CaveCover } from '../scenes/CaveCover'
import { SightCover } from '../scenes/SightCover'
import { TowerCover } from '../scenes/TowerCover'
import { Dom } from './Dom'

/** A game's drawn cover: a canvas and the scene that moves on it. It moves only while started. */
export class Cover {
    private static readonly SCENES = { tower: TowerCover, sight: SightCover, cave: CaveCover } as const

    readonly element: HTMLCanvasElement
    private readonly scene: CanvasScene

    /** `described`: whether the cover tells a screen reader what it shows, or is left out as decoration. */
    constructor(kind: CoverKind, described: boolean) {
        const Scene = Cover.SCENES[kind]
        this.element = Dom.el('canvas', 'cover')
        this.element.dataset['cover'] = kind
        if (described) {
            this.element.setAttribute('role', 'img')
            this.element.setAttribute('aria-label', Scene.LABEL)
        } else {
            this.element.setAttribute('aria-hidden', 'true')
        }
        this.scene = new Scene(this.element)
    }

    start(): void {
        this.scene.start()
    }

    stop(): void {
        this.scene.stop()
    }
}
