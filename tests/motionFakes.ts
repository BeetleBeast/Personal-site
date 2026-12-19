// Stand-ins for what happy-dom does not have: a device's media queries and a drawing circle.
import { vi } from 'vitest'

/** Answers the page's media queries as a device with these settings would. */
export function device(reduce: boolean, width: number): void {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: width })
    window.matchMedia = ((query: string) => {
        const matches = query.split(',').some(part => part.split(' and ').every(test => {
            if (test.includes('prefers-reduced-motion: reduce')) return reduce
            if (test.includes('prefers-reduced-motion: no-preference')) return !reduce
            const min = /min-width:\s*(\d+)px/.exec(test)
            if (min) return width >= Number(min[1])
            return true
        }))
        return { matches, media: query, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} } as unknown as MediaQueryList
    }) as typeof window.matchMedia
}

export function fakeCircle() {
    return {
        state: { x: 0.5, y: 0.46, radius: 0.4, colour: '#6f8cff', form: 1 },
        start: vi.fn(),
        stop: vi.fn(),
        draw: vi.fn(),
    }
}
