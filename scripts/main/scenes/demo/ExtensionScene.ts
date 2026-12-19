import { DemoScene, type StagePoint } from './DemoScene'

/**
 * A reader on a made-up reading site opens a reading-list extension from the toolbar. It picks up
 * the title and chapter from the page, and one click saves them. Modelled on Hermidata's own popup.
 */
export class ExtensionScene extends DemoScene {
    private static readonly LABEL = 'A browser extension on a reading site: a cursor opens it from the toolbar, it fills in the title The Lantern Keeper and chapter 143 from the page, and saves them.'

    /** The extension's mark: an H with a small flag. */
    private static readonly MARK = '<svg viewBox="0 0 16 16"><path d="M4 3v10M10 3v10M4 8h6M10 3.2l3.2 1.6L10 6.4"/></svg>'
    private static readonly CHEVRON = '<svg class="x-chevron" viewBox="0 0 10 10"><path d="M2.5 4l2.5 2.5L7.5 4"/></svg>'

    private static readonly MARKUP = `
        <div class="demo-window x-window">
            <div class="demo-bar">
                <span class="demo-dots"><i></i><i></i><i></i></span>
                <span class="demo-address">
                    <svg viewBox="0 0 10 12"><path d="M2.5 5.5V3.8a2.5 2.5 0 0 1 5 0v1.7M1.5 5.5h7v5h-7z"/></svg>
                    <span class="demo-url">inkharbor.example/series/the-lantern-keeper/chapter-143</span>
                </span>
                <span class="x-icon">${ExtensionScene.MARK}</span>
            </div>
            <div class="x-page">
                <span class="x-site">InkHarbor</span>
                <span class="x-heading">The Lantern Keeper</span>
                <span class="x-chapter">Chapter 143</span>
                <span class="x-lines"><i style="width:64%"></i><i style="width:70%"></i><i style="width:58%"></i><i style="width:36%"></i></span>
                <span class="x-lines x-lines-2"><i style="width:68%"></i><i style="width:61%"></i><i style="width:66%"></i></span>
            </div>
            <div class="x-popup">
                <div class="x-pop-head">
                    <span class="x-pop-mark">${ExtensionScene.MARK}</span>
                    <span class="x-pop-name">Hermidata</span>
                    <svg class="x-gear" viewBox="0 0 16 16"><circle cx="8" cy="8" r="2.2"/><path d="M8 1.8v2M8 12.2v2M1.8 8h2M12.2 8h2M3.6 3.6l1.4 1.4M11 11l1.4 1.4M3.6 12.4L5 11M11 5l1.4-1.4"/></svg>
                </div>
                <div class="x-pop-body">
                    <span class="x-label">Title</span>
                    <span class="x-field x-field-title"><span class="x-type">The Lantern Keeper</span></span>
                    <span class="x-cells">
                        <span class="x-cell"><span class="x-label">Chapter</span><span class="x-field"><span class="x-was">142</span><svg class="x-arrow" viewBox="0 0 12 10"><path d="M1.5 5h8M6.5 2l3 3-3 3"/></svg><span class="x-type x-now">143</span></span></span>
                        <span class="x-cell"><span class="x-label">Type</span><span class="x-field"><span class="x-fade">Manhwa</span>${ExtensionScene.CHEVRON}</span></span>
                        <span class="x-cell"><span class="x-label">Status</span><span class="x-field"><span class="x-fade">Reading</span>${ExtensionScene.CHEVRON}</span></span>
                    </span>
                </div>
                <div class="x-pop-foot">
                    <span class="x-save">
                        <span class="x-save-label">Save</span>
                        <span class="x-saved"><svg viewBox="0 0 12 12"><path d="M2.5 6.2l2.3 2.3 4.7-5"/></svg><span>Saved</span></span>
                    </span>
                    <span class="x-version">v0.29.2</span>
                </div>
            </div>
        </div>
        ${DemoScene.CURSOR}`

    /** Where the reader's pointer rests on the page. */
    private static readonly READING: StagePoint = { left: 40, top: 66 }

    /** The toolbar button at rest and under the pointer. */
    private static readonly ICON_REST = 'rgba(42, 48, 66, 0)'
    private static readonly ICON_HOVER = 'rgba(42, 48, 66, 1)'
    /** Save at rest, under the pointer, and once saved. */
    private static readonly SAVE_LOOKS = [
        { backgroundColor: '#1a1f2c', borderColor: '#3a4158' },
        { backgroundColor: '#232938', borderColor: '#4a5270' },
        { backgroundColor: '#1a1f2c', borderColor: '#2e6b52' },
    ] as const

    constructor() {
        super('extension', ExtensionScene.LABEL, ExtensionScene.MARKUP)
    }

    protected compose(loop: gsap.core.Timeline): void {
        const icon = this.part('.x-icon')
        const popup = this.part('.x-popup')
        const save = this.part('.x-save')
        const cursor = this.part('.demo-cursor')
        const { READING } = ExtensionScene
        const toolbar = this.centreOf(icon)
        const button = this.centreOf(save)

        // From the page to the toolbar; the extension opens.
        loop.fromTo(cursor, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25 }, 0.2)
        this.glide(loop, READING, toolbar, 0.4, 1)
        loop.fromTo(icon, { backgroundColor: ExtensionScene.ICON_REST }, { backgroundColor: ExtensionScene.ICON_HOVER, duration: 0.15 }, 1.25)
        this.click(loop, 1.45, icon)
        loop.fromTo(popup, { autoAlpha: 0, y: -6, scale: 0.98 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.3, ease: 'power3.out' }, 1.6)
            .fromTo(icon, { backgroundColor: ExtensionScene.ICON_HOVER }, { backgroundColor: ExtensionScene.ICON_REST, duration: 0.2, immediateRender: false }, 1.7)

        // It reads the page: title and chapter type themselves in, the rest is known.
            .fromTo(this.part('.x-field-title .x-type'), { clipPath: 'inset(0% 100% 0% 0%)' },
                { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.7, ease: 'steps(18)' }, 1.95)
            .fromTo(this.part('.x-now'), { clipPath: 'inset(0% 100% 0% 0%)' },
                { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.25, ease: 'steps(3)' }, 2.6)
            .fromTo(this.parts('.x-fade'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, stagger: 0.12 }, 2.75)

        // Saved.
        this.glide(loop, toolbar, button, 3.1, 0.9)
        const [rest, hover, done] = ExtensionScene.SAVE_LOOKS
        loop.fromTo(save, rest, { ...hover, duration: 0.15 }, 3.9)
        this.click(loop, 4.15, save)
        loop.fromTo(this.part('.x-save-label'), { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.15 }, 4.25)
            .fromTo(this.part('.x-saved'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, 4.35)
            .fromTo(save, hover, { ...done, duration: 0.25, immediateRender: false }, 4.35)
            .addLabel(DemoScene.STILL, 4.8)

        // It closes, and the reader goes back to the page.
            .to(popup, { autoAlpha: 0, y: -4, duration: 0.15, ease: 'power2.in' }, 6.4)
        this.glide(loop, button, READING, 6.5, 0.9)
        loop.to({}, { duration: 0.5 })
    }
}
