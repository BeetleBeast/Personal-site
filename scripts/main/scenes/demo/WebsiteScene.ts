import { DemoScene, type StagePoint } from './DemoScene'

/** An empty browser fills with a small studio's home page; a cursor books a visit. */
export class WebsiteScene extends DemoScene {
    private static readonly LABEL = 'A website being built in a browser: a header, a picture, a heading and a button appear, and a cursor clicks the button.'

    private static readonly MARKUP = `
        <div class="demo-window w-window">
            <div class="demo-bar">
                <span class="demo-dots"><i></i><i></i><i></i></span>
                <span class="demo-address">
                    <svg viewBox="0 0 10 12"><path d="M2.5 5.5V3.8a2.5 2.5 0 0 1 5 0v1.7M1.5 5.5h7v5h-7z"/></svg>
                    <span class="demo-url">harlow-studio.example</span>
                </span>
            </div>
            <div class="w-page">
                <div class="w-head">
                    <span class="w-logo">Harlow</span>
                    <span class="w-nav"><span>Work</span><span>Studio</span><span>Contact</span></span>
                </div>
                <div class="w-picture"><div class="w-photo">
                    <svg viewBox="0 0 360 400" preserveAspectRatio="xMidYMid slice">
                        <rect width="360" height="400" fill="#d9cab0"/>
                        <rect x="196" y="44" width="124" height="178" fill="#ece4d4"/>
                        <path d="M258 44v178M196 133h124" stroke="#c9b799" stroke-width="5"/>
                        <rect x="196" y="44" width="124" height="178" fill="none" stroke="#c9b799" stroke-width="6"/>
                        <rect y="306" width="360" height="94" fill="#b99e7b"/>
                        <rect y="304" width="360" height="4" fill="#a68a66"/>
                        <rect x="30" y="300" width="196" height="10" fill="#a68a66"/>
                        <rect x="34" y="226" width="184" height="12" fill="#4f3826"/>
                        <rect x="48" y="238" width="9" height="68" fill="#4f3826"/>
                        <rect x="195" y="238" width="9" height="68" fill="#4f3826"/>
                        <rect x="84" y="190" width="24" height="36" rx="5" fill="#2f3b34"/>
                        <path d="M96 190c-2-22 6-38 22-48M97 176c-10-8-14-18-14-28" stroke="#4d5f4c" stroke-width="3" fill="none"/>
                        <rect x="150" y="214" width="40" height="12" fill="#d9cab0"/>
                        <rect x="232" y="252" width="72" height="10" fill="#3a291c"/>
                        <rect x="294" y="168" width="10" height="94" fill="#3a291c"/>
                        <rect x="236" y="262" width="8" height="44" fill="#3a291c"/>
                        <rect x="294" y="262" width="8" height="44" fill="#3a291c"/>
                    </svg>
                </div></div>
                <div class="w-copy">
                    <span class="w-kicker">Handmade furniture</span>
                    <span class="w-title"><span class="w-mask"><span class="w-line">Furniture made</span></span><span class="w-mask"><span class="w-line">to be used.</span></span></span>
                    <span class="w-text">Tables, chairs and shelves, built by hand in a small workshop.</span>
                    <span class="w-button">Book a visit</span>
                </div>
                <div class="w-toast">
                    <svg viewBox="0 0 12 12"><path d="M2.5 6.2l2.3 2.3 4.7-5"/></svg>
                    Visit requested
                </div>
            </div>
        </div>
        ${DemoScene.CURSOR}`

    /** Where the cursor comes from and goes to, off the bottom edge. */
    private static readonly ENTER: StagePoint = { left: 78, top: 112 }
    private static readonly LEAVE: StagePoint = { left: 46, top: 112 }

    private static readonly BUTTON_REST = '#1d1b18'
    private static readonly BUTTON_HOVER = '#3b352d'

    constructor() {
        super('website', WebsiteScene.LABEL, WebsiteScene.MARKUP)
    }

    protected compose(loop: gsap.core.Timeline): void {
        const head = this.part('.w-head')
        const picture = this.part('.w-picture')
        const button = this.part('.w-button')
        const toast = this.part('.w-toast')
        const cursor = this.part('.demo-cursor')
        const target = this.centreOf(button)
        const built = [head, picture, this.part('.w-kicker'), ...this.parts('.w-line'), this.part('.w-text'), button]

        // The page builds itself, top to bottom.
        loop.fromTo(head, { yPercent: -100, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.6, ease: 'power3.out' }, 0.3)
            .fromTo(picture, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'power3.inOut' }, 0.6)
            .fromTo(this.part('.w-photo'), { scale: 1.12 }, { scale: 1, duration: 1.4, ease: 'power3.out' }, 0.6)
            .fromTo(this.part('.w-kicker'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 0.95)
            .fromTo(this.parts('.w-line'), { yPercent: 110 }, { yPercent: 0, duration: 0.7, stagger: 0.1, ease: 'power3.out' }, 1.05)
            .fromTo(this.part('.w-text'), { autoAlpha: 0, yPercent: 30 }, { autoAlpha: 1, yPercent: 0, duration: 0.6, ease: 'power2.out' }, 1.45)
            .fromTo(button, { autoAlpha: 0, yPercent: 20 }, { autoAlpha: 1, yPercent: 0, duration: 0.5, ease: 'power2.out' }, 1.7)

        // A visitor arrives and books.
            .fromTo(cursor, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, 2.2)
        this.glide(loop, WebsiteScene.ENTER, target, 2.2, 1.1)
        loop.fromTo(button, { backgroundColor: WebsiteScene.BUTTON_REST }, { backgroundColor: WebsiteScene.BUTTON_HOVER, duration: 0.15 }, 3.2)
        this.click(loop, 3.5, button)
        loop.fromTo(toast, { autoAlpha: 0, yPercent: -40 }, { autoAlpha: 1, yPercent: 0, duration: 0.45, ease: 'power3.out' }, 3.65)
            .addLabel(DemoScene.STILL, 4.3)

        // The page clears for the next round.
        this.glide(loop, target, WebsiteScene.LEAVE, 5.8, 0.8)
        loop.fromTo(button, { backgroundColor: WebsiteScene.BUTTON_HOVER }, { backgroundColor: WebsiteScene.BUTTON_REST, duration: 0.2, immediateRender: false }, 5.8)
            .to(cursor, { autoAlpha: 0, duration: 0.3 }, 6.3)
            .to([...built, toast], { autoAlpha: 0, duration: 0.5, ease: 'power2.in' }, 6.1)
            .to({}, { duration: 0.4 })
    }
}
