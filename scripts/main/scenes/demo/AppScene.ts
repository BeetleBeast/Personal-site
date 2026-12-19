import { DemoScene } from './DemoScene'

/**
 * A task app on the web and on a phone, in step: tasks ticked on the phone are struck through on
 * both, and a new task added on the phone slides into both lists. A small stage shows the phone alone.
 * The markup is the finished frame: two tasks done and the new one in place.
 */
export class AppScene extends DemoScene {
    private static readonly LABEL = 'A task app on a phone and on the web: two tasks are ticked off on the phone and show as done on both, then a new task is added.'

    /** The list, top to bottom; the first one is added during the scene. */
    private static readonly TASKS: readonly { title: string, tag: string, time: string }[] = [
        { title: 'Book the dentist', tag: 'Health', time: '' },
        { title: 'Call the plumber', tag: 'Home', time: '09:00' },
        { title: 'Send invoice 204', tag: 'Work', time: '11:30' },
        { title: 'Pick up the parcel', tag: 'Errands', time: '14:00' },
        { title: 'Water the plants', tag: 'Home', time: '18:00' },
        { title: 'Renew the bike lock', tag: 'Errands', time: '' },
    ]

    /** The two tasks ticked off, by their place in TASKS. */
    private static readonly TICKED: readonly number[] = [1, 2]

    /** A tick box; the phone's has the mark a finger leaves on it. */
    private static check(phone: boolean): string {
        return `<span class="a-box">${phone ? '<span class="a-tap demo-pulse"></span>' : ''}<svg viewBox="0 0 12 12"><path pathLength="1" d="M2.6 6.3l2.2 2.2 4.6-4.9"/></svg></span>`
    }

    private static readonly MARKUP = `
        <div class="demo-window a-web">
            <div class="demo-bar">
                <span class="demo-dots"><i></i><i></i><i></i></span>
                <span class="demo-address"><span class="demo-url">tasks.example/today</span></span>
            </div>
            <div class="a-web-body">
                <div class="a-side">
                    <span class="a-brand">Tasks</span>
                    <span class="a-nav a-nav-on">Today</span>
                    <span class="a-nav">Upcoming</span>
                    <span class="a-nav">Projects</span>
                    <span class="a-nav">Done</span>
                </div>
                <div class="a-main">
                    <span class="a-main-title">Today</span>
                    <span class="a-main-date">Thursday 18 December</span>
                    <div class="a-list">${AppScene.rows(true)}</div>
                </div>
            </div>
        </div>
        <div class="a-phone">
            <div class="a-screen">
                <div class="a-status"><span>9:41</span><svg viewBox="0 0 30 10"><path d="M1 9h2V7H1zM5 9h2V5H5zM9 9h2V3H9zM13 9h2V1h-2z"/><rect x="18.5" y="1.5" width="9" height="7" rx="1.5" fill="none" stroke-width="1"/><rect x="20" y="3" width="5" height="4"/></svg></div>
                <div class="a-head">
                    <span class="a-title">Today</span>
                    <span class="a-add"><span class="a-tap demo-pulse"></span><svg viewBox="0 0 12 12"><path d="M6 2v8M2 6h8"/></svg></span>
                </div>
                <span class="a-date">Thursday 18 December</span>
                <div class="a-list">${AppScene.rows(false)}</div>
            </div>
        </div>`

    /** How far a hidden new row sits above its list: one row, in its own container's units. */
    private static readonly ROW_WEB = '-4.8cqw'
    private static readonly ROW_PHONE = '-21.3cqw'

    constructor() {
        super('app', AppScene.LABEL, AppScene.MARKUP)
    }

    /** One list's rows. The web shows times as well. */
    private static rows(web: boolean): string {
        return AppScene.TASKS.map(({ title, tag, time }, i) => `
            <div class="a-row${i === 0 ? ' a-new' : ''}${AppScene.TICKED.includes(i) ? ' a-done' : ''}" data-task="${i}">
                ${AppScene.check(!web)}
                <span class="a-task"><span class="a-name">${title}<i class="a-strike"></i></span>${web ? '' : `<span class="a-meta">${tag}</span>`}</span>
                ${web ? `<span class="a-tag">${tag}</span><span class="a-time">${time}</span>` : ''}
            </div>`).join('')
    }

    protected compose(loop: gsap.core.Timeline): void {
        const [first = 1, second = 2] = AppScene.TICKED
        this.touch(loop, this.part(`.a-phone [data-task="${first}"] .a-box`), 0.8)
        this.tick(loop, first, 0.9)
        this.touch(loop, this.part(`.a-phone [data-task="${second}"] .a-box`), 1.9)
        this.tick(loop, second, 2.0)
        this.touch(loop, this.part('.a-add'), 3.1, true)

        // The new task arrives at the top of both lists, pushing the others down.
        const fresh = this.parts('.a-new').reverse()
        // Each list's own row height: the phone's rows are taller.
        const hidden = (_: number, row: HTMLElement) => (row.closest('.a-phone') ? AppScene.ROW_PHONE : AppScene.ROW_WEB)
        loop.fromTo(fresh, { marginTop: hidden, autoAlpha: 0 },
            { marginTop: '0cqw', autoAlpha: 1, duration: 0.55, ease: 'power3.out', stagger: 0.2 }, 3.3)
            .fromTo(fresh, { backgroundColor: 'rgba(255, 180, 84, 0.12)' },
                { backgroundColor: 'rgba(255, 180, 84, 0)', duration: 1.2, ease: 'power1.in' }, 3.9)
            .addLabel(DemoScene.STILL, 5.2)

        // Back to the start of the day.
            .to(fresh, { marginTop: hidden, autoAlpha: 0, duration: 0.45, ease: 'power2.in' }, 6.6)
            .to(this.parts('.a-done .a-box'), { backgroundColor: 'rgba(255, 180, 84, 0)', borderColor: '#4a5168', duration: 0.3 }, 6.7)
            .to(this.parts('.a-done .a-box path'), { strokeDashoffset: 1, duration: 0.2 }, 6.7)
            .to(this.parts('.a-done .a-strike'), { scaleX: 0, transformOrigin: '100% 50%', duration: 0.3 }, 6.7)
            .to(this.parts('.a-done .a-name'), { color: '#e6e9f2', duration: 0.3 }, 6.7)
            .to({}, { duration: 0.6 })
    }

    /** A finger touching `target`, which gives a little if `press`. */
    private touch(loop: gsap.core.Timeline, target: HTMLElement, at: number, press = false): void {
        const tap = target.querySelector('.a-tap')
        loop.fromTo(tap, { scale: 0.5, autoAlpha: 0.9 }, { scale: 1.3, autoAlpha: 0, duration: 0.5, ease: 'power2.out', immediateRender: false }, at)
        if (press) loop.to(target, { scale: 0.92, duration: 0.09, yoyo: true, repeat: 1, ease: 'power1.inOut' }, at)
    }

    /** Ticks task `index` on the phone, and a moment later on the web. */
    private tick(loop: gsap.core.Timeline, index: number, at: number): void {
        // The phone's row first: it is where the tap happens.
        for (const [i, row] of this.parts(`.a-row[data-task="${index}"]`).reverse().entries()) {
            const start = at + i * 0.35
            const box = row.querySelector('.a-box')
            const check = row.querySelector('.a-box path')
            loop.fromTo(box, { backgroundColor: 'rgba(255, 180, 84, 0)', borderColor: '#4a5168' },
                { backgroundColor: 'rgba(255, 180, 84, 1)', borderColor: 'rgba(255, 180, 84, 1)', duration: 0.2 }, start)
                .fromTo(check, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.25, ease: 'power2.out' }, start + 0.1)
                .fromTo(row.querySelector('.a-strike'), { scaleX: 0, transformOrigin: '0% 50%' }, { scaleX: 1, transformOrigin: '0% 50%', duration: 0.35, ease: 'power2.inOut' }, start + 0.15)
                .fromTo(row.querySelector('.a-name'), { color: '#e6e9f2' }, { color: '#737a91', duration: 0.35 }, start + 0.15)
        }
    }
}
