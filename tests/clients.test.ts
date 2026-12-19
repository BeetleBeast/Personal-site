// @vitest-environment happy-dom
import { afterEach, expect, test } from 'vitest'
import { site } from '../scripts/content/site'
import { App } from '../scripts/main/App'

const configured = site.takingClients
afterEach(() => { site.takingClients = configured })

function page(takingClients: boolean): HTMLElement {
    site.takingClients = takingClients
    document.body.innerHTML = '<div id="root"></div>'
    const root = document.querySelector<HTMLElement>('#root')!
    new App(root).render()
    return root
}

const text = (root: HTMLElement, selector: string) => root.querySelector(selector)!.textContent
const subject = (root: HTMLElement) => root.querySelector<HTMLAnchorElement>('.contact-button')!.href.split('subject=')[1]

test('taking clients: no sign, and the contact section asks for a website', () => {
    const root = page(true)
    expect(root.querySelector('.sign')).toBeNull()
    expect(text(root, '#contact h2')).toBe('Want a website?')
    expect(text(root, '.contact-button')).toBe('Ask me for a website')
    expect(subject(root)).toBe('Website%20request')
})

test('not taking clients: a sign says so, and the contact section no longer asks for one', () => {
    const root = page(false)
    expect(text(root, '#process .sign')).toContain('not taking clients')
    expect(root.querySelectorAll('#process .step')).toHaveLength(4)
    expect(text(root, '#contact h2')).toBe('Say hello')
    expect(text(root, '.contact-button')).toBe('Send me a message')
    expect(subject(root)).toBe('Hello')
    expect(text(root, '#contact')).toContain(site.email)
})
