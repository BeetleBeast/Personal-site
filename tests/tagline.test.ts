// @vitest-environment happy-dom
import { afterEach, expect, test, vi } from 'vitest'
import { RotatingTagline } from '../scripts/main/ui/RotatingTagline'

afterEach(() => { vi.useRealTimers() })

test('the tagline cycles through the words', () => {
    const t = new RotatingTagline(document.createElement('span'), ['a', 'b'])
    expect([t.next(), t.next(), t.next()]).toEqual(['b', 'a', 'b'])
})

test('the shown word follows next()', () => {
    const span = document.createElement('span')
    const t = new RotatingTagline(span, ['websites', 'apps'])
    expect(span.textContent).toBe('websites')
    t.next()
    expect(span.textContent).toBe('apps')
})

test('start changes the word on its interval, stop halts it', () => {
    vi.useFakeTimers()
    const span = document.createElement('span')
    const t = new RotatingTagline(span, ['a', 'b', 'c'], 2200)
    t.start()
    vi.advanceTimersByTime(2199)
    expect(span.textContent).toBe('a')
    vi.advanceTimersByTime(1)
    expect(span.textContent).toBe('b')
    t.stop()
    vi.advanceTimersByTime(10000)
    expect(span.textContent).toBe('b')
})

test('a span already showing the first word is left as it is', () => {
    const span = document.createElement('span')
    span.innerHTML = '<i>a</i>'
    new RotatingTagline(span, ['a', 'b'])
    expect(span.querySelector('i')).not.toBeNull()
})
