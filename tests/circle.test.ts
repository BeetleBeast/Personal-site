// @vitest-environment happy-dom
import { afterEach, expect, test, vi } from 'vitest'
import { DotCircle } from '../scripts/main/circle/DotCircle'
import { SphereGeometry } from '../scripts/main/circle/SphereGeometry'

afterEach(() => vi.restoreAllMocks())

test('dots lie on the sphere', () => {
    const pts = SphereGeometry.fibonacciSphere(600)
    expect(pts).toHaveLength(600)
    for (const p of pts) expect(Math.hypot(p.x, p.y, p.z)).toBeCloseTo(1, 5)
})

test('no dots for zero', () => expect(SphereGeometry.fibonacciSphere(0)).toEqual([]))

test('fewer dots on phones', () => {
    expect(SphereGeometry.dotCount(799)).toBe(600)
    expect(SphereGeometry.dotCount(800)).toBe(1600)
})

test('no canvas, no crash', () => {
    const canvas = document.createElement('canvas')
    canvas.getContext = () => null
    const c = new DotCircle(canvas)
    expect(() => { c.start(); c.draw(0); c.stop() }).not.toThrow()
})

/** happy-dom has no canvas: this one records where the dots land and which colours are used. */
function fakeCircle() {
    const dots: { x: number, y: number }[] = []
    const colours: string[] = []
    const context = () => ({
        setTransform() {},
        clearRect: () => { dots.length = 0 },
        fillRect() {},
        drawImage: (_image: unknown, x: number, y: number, w: number, h: number) => {
            dots.push({ x: x + w / 2, y: y + h / 2 })
        },
        createRadialGradient: () => ({ addColorStop: (_at: number, colour: string) => colours.push(colour) }),
    })
    const real = document.createElement.bind(document)
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
        const node = real(tag)
        if (tag === 'canvas') (node as HTMLCanvasElement).getContext = context as never
        return node
    })
    const circle = new DotCircle(document.createElement('canvas'))
    const frame = (timeMs = 0) => {
        circle.draw(timeMs)
        return dots.map(d => ({ ...d }))
    }
    return { circle, frame, colours }
}

type Dot = { x: number, y: number }
const mean = (dots: Dot[], axis: 'x' | 'y') => dots.reduce((sum, d) => sum + d[axis], 0) / dots.length
const distance = (a: Dot[], b: Dot[]) => a.reduce((sum, d, i) => sum + Math.hypot(d.x - b[i]!.x, d.y - b[i]!.y), 0) / a.length

test('starts as a sphere with one dot each', () => {
    const { circle, frame } = fakeCircle()
    expect(circle.state.form).toBe(1)
    expect(circle.state.colour).toMatch(/^#[0-9a-f]{6}$/)
    expect(frame()).toHaveLength(SphereGeometry.dotCount(window.innerWidth))
})

test('every frame reads where the state is now', () => {
    const { circle, frame } = fakeCircle()
    Object.assign(circle.state, { x: 0.25, y: 0.5 })
    const before = frame()
    circle.state.x = 0.75
    const after = frame()

    expect(mean(before, 'x')).toBeCloseTo(window.innerWidth * 0.25, -1)
    expect(mean(after, 'x') - mean(before, 'x')).toBeCloseTo(window.innerWidth * 0.5, 0)
    expect(mean(after, 'y')).toBeCloseTo(mean(before, 'y'), 0)
})

test('form moves every dot gradually between cloud and sphere', () => {
    const { circle, frame } = fakeCircle()
    const at = (form: number) => {
        circle.state.form = form
        return frame()
    }
    const cloud = at(0)
    expect(distance(cloud, at(1))).toBeGreaterThan(100)

    // No jumps anywhere on the way.
    let previous = cloud
    for (let step = 1; step <= 100; step++) {
        const next = at(step / 100)
        expect(distance(previous, next)).toBeLessThan(25)
        previous = next
    }
})

test('takes the rgb() strings a colour tween writes', () => {
    const { circle, frame, colours } = fakeCircle()
    circle.state.colour = '#ff0000'
    frame()
    const hex = colours.splice(0)
    circle.state.colour = '#00ff00'
    frame()
    colours.length = 0
    circle.state.colour = 'rgba(255,0,0,1)'
    frame()

    expect(hex.length).toBeGreaterThan(0)
    expect(colours).toEqual(hex)
})

test('dots move away from the pointer', () => {
    const { circle, frame } = fakeCircle()
    const still = frame(0)
    circle.start()
    const target = still[0]!
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: target.x + 4, clientY: target.y }))
    frame(10_000) // long enough for the push to ease in
    const pushed = frame(0)
    circle.stop()

    expect(pushed[0]!.x).toBeLessThan(still[0]!.x - 10)
})

test('a resize that changes nothing leaves the canvas alone', () => {
    const setTransform = vi.fn()
    const canvas = document.createElement('canvas')
    canvas.getContext = () => ({ setTransform }) as never
    const sizes: number[] = []
    Object.defineProperty(canvas, 'width', { configurable: true, set: (value: number) => sizes.push(value), get: () => sizes.at(-1) ?? 300 })
    const ratio = vi.spyOn(window, 'devicePixelRatio', 'get').mockReturnValue(1)
    new DotCircle(canvas)
    expect(sizes).toHaveLength(1)

    // A phone's address bar showing or hiding: the window resizes, the canvas does not.
    window.dispatchEvent(new Event('resize'))
    expect(sizes).toHaveLength(1)
    expect(setTransform).toHaveBeenCalledTimes(1)

    ratio.mockReturnValue(2)
    window.dispatchEvent(new Event('resize'))
    expect(sizes).toHaveLength(2)
    expect(setTransform).toHaveBeenCalledTimes(2)
})
