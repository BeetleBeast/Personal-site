import { DemoScene } from './DemoScene'

/**
 * A small figure runs and jumps across platforms at night, collecting coins on the way to a flag.
 * The markup is the finished frame: at the flag, flag up, all four coins taken.
 */
export class GameScene extends DemoScene {
    private static readonly LABEL = 'A small game: a figure runs and jumps across platforms, collecting coins on the way to a flag.'

    /** Platforms, in percent of the stage: left edge, top and width; ground reaches the bottom, ledges float. */
    private static readonly PLATFORMS = [
        { left: -2, top: 76, width: 27, ground: true },
        { left: 33, top: 63, width: 16, ground: false },
        { left: 56, top: 49, width: 15, ground: false },
        { left: 78, top: 67, width: 24, ground: true },
    ] as const

    /** Coins, where their top-left corner is. */
    private static readonly COINS = [
        { left: 27.6, top: 40 },
        { left: 50.4, top: 26 },
        { left: 72.2, top: 30 },
        { left: 86.2, top: 52 },
    ] as const

    /** The figure's height in percent of the stage height, so it stands on a platform's top. */
    private static readonly FIGURE_HEIGHT = 8.8

    private static readonly MARKUP = `
        <div class="g-sky">
            <span class="g-moon"></span>
            <span class="g-stars"><i style="left:8%;top:14%"></i><i style="left:22%;top:30%"></i><i style="left:37%;top:10%"></i><i style="left:48%;top:20%"></i><i style="left:63%;top:8%"></i><i style="left:70%;top:24%"></i><i style="left:15%;top:46%"></i></span>
            <svg class="g-hills" viewBox="0 0 160 100" preserveAspectRatio="none">
                <path class="g-far" d="M0 62C18 48 30 46 46 56s30 4 44-8 30-10 44 2 20 10 26 8V100H0z"/>
                <path class="g-near" d="M0 78c16-8 30-10 44-2s26 6 40-4 28-8 42 0 24 8 34 4V100H0z"/>
            </svg>
        </div>
        ${GameScene.PLATFORMS.map(({ left, top, width, ground }) => `<span class="g-platform${ground ? '' : ' g-ledge'}" style="left:${left}%;top:${top}%;width:${width}%"></span>`).join('')}
        <span class="g-flag"><i class="g-pole"></i><i class="g-cloth"></i></span>
        ${GameScene.COINS.map(({ left, top }) => `<span class="g-coin" style="left:${left}%;top:${top}%"><i></i></span>`).join('')}
        <span class="g-figure"><span class="g-body"><i class="g-eye"></i></span></span>
        <div class="g-hud">
            <span class="g-count"><svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="4.6"/><path d="M6 3.6v4.8"/></svg>&times;<span class="g-number">4</span></span>
            <span class="g-level">1-2</span>
        </div>
        <span class="g-fade"></span>`

    constructor() {
        super('game', GameScene.LABEL, GameScene.MARKUP)
    }

    protected compose(loop: gsap.core.Timeline): void {
        const figure = this.part('.g-figure')
        const body = this.part('.g-body')
        const coins = this.parts('.g-coin')
        const number = this.part('.g-number')
        const stand = (platform: number) => `${(GameScene.PLATFORMS[platform]?.top ?? 0) - GameScene.FIGURE_HEIGHT}%`

        loop.fromTo(figure, { left: '5%', top: stand(0) }, { left: '19%', duration: 0.7, ease: 'none' }, 0)
            .fromTo(number, { textContent: 0 }, { textContent: 0, duration: 0.01 }, 0)
            .fromTo(this.part('.g-cloth'), { yPercent: 460 }, { yPercent: 460, duration: 0.01 }, 0)
            .fromTo(this.part('.g-fade'), { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.4 }, 0)
        // The markup is the finished frame, every coin taken; each round starts with all four.
        loop.set(coins, { autoAlpha: 1, yPercent: 0 }, 0)
        // The coins turn the whole time.
        for (const [i, coin] of coins.entries()) {
            loop.fromTo(coin.firstElementChild, { scaleX: 1 }, { scaleX: 0.18, duration: 0.45, yoyo: true, repeat: 15, ease: 'sine.inOut' }, i * 0.2)
        }

        // Three jumps, each through a coin, and a short run between them.
        let time = 0.7
        const jumps = [
            { from: 19, to: 36, apex: '38%', land: 1, up: 0.36, down: 0.36, coin: 0 },
            { from: 41, to: 58, apex: '24%', land: 2, up: 0.36, down: 0.36, coin: 1 },
            { from: 62, to: 80, apex: '27%', land: 3, up: 0.3, down: 0.46, coin: 2 },
        ]
        for (const [i, { from, to, apex, land, up, down, coin }] of jumps.entries()) {
            const air = up + down
            loop.to(body, { scaleY: 0.82, scaleX: 1.1, duration: 0.08, ease: 'power1.out' }, time - 0.08)
                .to(body, { scaleY: 1.08, scaleX: 0.94, duration: 0.14, ease: 'power1.out' }, time)
                .fromTo(figure, { left: `${from}%` }, { left: `${to}%`, duration: air, ease: 'none', immediateRender: false }, time)
                .to(figure, { top: apex, duration: up, ease: 'power2.out' }, time)
                .to(figure, { top: stand(land), duration: down, ease: 'power2.in' }, time + up)
            this.collect(loop, coin, time + up - 0.04)
            time += air
            loop.to(body, { scaleY: 0.8, scaleX: 1.14, duration: 0.07, ease: 'power1.out' }, time)
                .to(body, { scaleY: 1, scaleX: 1, duration: 0.22, ease: 'back.out(3)' }, time + 0.07)
            const next = jumps[i + 1]
            if (next) {
                loop.to(figure, { left: `${next.from}%`, duration: 0.3, ease: 'none' }, time + 0.05)
                time += 0.35
            }
        }

        // The last coin on the way to the flag, and the flag goes up.
        loop.to(figure, { left: '89%', duration: 0.7, ease: 'power1.out' }, time + 0.05)
        this.collect(loop, 3, time + 0.3)
        loop.to(this.part('.g-cloth'), { yPercent: 0, duration: 0.6, ease: 'power2.out' }, time + 0.75)
            .addLabel(DemoScene.STILL, time + 1.5)

        // Dark, and again.
            .to(this.part('.g-fade'), { autoAlpha: 1, duration: 0.5, ease: 'power2.in' }, time + 3)
            .to({}, { duration: 0.15 })
    }

    /** Coin `index` jumps up, fades out, and the count goes up. */
    private collect(loop: gsap.core.Timeline, index: number, at: number): void {
        const coin = this.parts('.g-coin')[index]
        if (!coin) return
        loop.fromTo(coin, { yPercent: 0, autoAlpha: 1 }, { yPercent: -90, autoAlpha: 0, duration: 0.35, ease: 'power2.out', immediateRender: false }, at)
            .to(this.part('.g-number'), { textContent: index + 1, snap: { textContent: 1 }, duration: 0.01 }, at)
            .fromTo(this.part('.g-count'), { scale: 1 }, { scale: 1.18, duration: 0.1, yoyo: true, repeat: 1, ease: 'power1.inOut', immediateRender: false }, at)
    }
}
