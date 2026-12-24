// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { projects } from '../scripts/content/projects'
import type { Project } from '../scripts/content/types'
import { PlaybackGate } from '../scripts/main/scenes/PlaybackGate'
import { Gallery } from '../scripts/main/ui/Gallery'
import { ProjectCard } from '../scripts/main/ui/ProjectCard'
import { ProjectDialog } from '../scripts/main/ui/ProjectDialog'

const images = [
    { src: 'a.png', alt: 'A', video: 'a.mp4' },
    { src: 'b.png', alt: 'B' },
]
const project: Project = { ...projects.find(p => p.slug === 'umbrik')!, images }

let playing: Set<HTMLMediaElement>
let reducedMotion: boolean
let show: ((onScreen: boolean) => void)[]
let motionChanged: (() => void)[]

beforeEach(() => {
    document.body.innerHTML = ''
    playing = new Set()
    reducedMotion = false
    show = []
    motionChanged = []
    PlaybackGate.paused = false
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLMediaElement) {
        playing.add(this)
        return Promise.resolve()
    })
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) {
        playing.delete(this)
    })
    vi.stubGlobal('matchMedia', () => ({
        get matches() { return reducedMotion },
        addEventListener: (_: string, listener: () => void) => { motionChanged.push(listener) },
        removeEventListener() {},
    }))
    vi.stubGlobal('IntersectionObserver', class {
        constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
            show.push(isIntersecting => callback([{ isIntersecting }]))
        }
        observe(): void {}
        disconnect(): void {}
    })
})

afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
})

test('a box plays its recording only on screen and while not paused', () => {
    const card = new ProjectCard(project, () => {})
    const video = card.element.querySelector<HTMLVideoElement>('.card-shot video')!
    expect(video.poster).toBe('a.png')
    expect(video.muted && video.loop).toBe(true)
    expect(playing.size).toBe(0)
    show.at(-1)!(true)
    expect(playing.has(video)).toBe(true)
    show.at(-1)!(false)
    expect(playing.size).toBe(0)
    show.at(-1)!(true)
    card.pause()
    expect(playing.size).toBe(0)
})

test('with motion off the picture stays', () => {
    reducedMotion = true
    new ProjectCard(project, () => {})
    show.at(-1)!(true)
    expect(playing.size).toBe(0)
})

test('turning motion off while a recording plays brings its picture back', () => {
    const load = vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {})
    new ProjectCard(project, () => {})
    show.at(-1)!(true)
    expect(playing.size).toBe(1)
    reducedMotion = true
    motionChanged.at(-1)!()
    expect(playing.size).toBe(0)
    expect(load).toHaveBeenCalledOnce()
})

test('the pause button stills every recording, also one shown later, and plays them again', () => {
    const card = new ProjectCard(project, () => {})
    show.at(-1)!(true)
    const gallery = new Gallery(images)
    document.body.append(gallery.element)
    gallery.start()
    show.at(-1)!(true)
    expect(playing.size).toBe(2)
    const button = gallery.element.querySelector<HTMLButtonElement>('.pause-button')!
    expect(button.getAttribute('aria-label')).toBe('Pause moving pictures')
    button.click()
    expect(playing.size).toBe(0)
    expect(button.getAttribute('aria-label')).toBe('Play moving pictures')
    gallery.show(1)
    expect(button.hidden).toBe(true)
    gallery.show(0)
    show.at(-1)!(true)
    expect(button.hidden).toBe(false)
    expect(playing.size).toBe(0)
    button.click()
    expect(playing.has(card.element.querySelector('video')!)).toBe(true)
    expect(playing.has(gallery.element.querySelector('video')!)).toBe(true)
    card.pause()
    gallery.stop()
})

test('the gallery swaps between a recording and a picture', () => {
    const gallery = new Gallery(images)
    gallery.start()
    show.at(-1)!(true)
    expect(gallery.element.querySelector('video.gallery-main')!.getAttribute('aria-label')).toBe('A')
    expect(playing.size).toBe(1)
    gallery.show(1)
    expect(playing.size).toBe(0)
    expect(gallery.element.querySelector('video')).toBeNull()
    expect(gallery.element.querySelector('img.gallery-main')!.getAttribute('src')).toBe('b.png')
})

test('closing the popup stops the recording', () => {
    const dialog = new ProjectDialog()
    document.body.append(dialog.element)
    dialog.open(project)
    show.at(-1)!(true)
    expect(playing.size).toBe(1)
    dialog.close()
    expect(playing.size).toBe(0)
})
