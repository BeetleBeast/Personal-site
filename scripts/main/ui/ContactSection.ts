import { site } from '../../content/site'
import { Dom } from './Dom'
import { Section } from './Section'

/** The invitation to ask for a website, with the address written out. */
export class ContactSection extends Section {
    readonly id = 'contact'

    static mailtoHref(email: string, subject: string): string {
        return `mailto:${email}?subject=${encodeURIComponent(subject)}`
    }

    protected content(): Node[] {
        const button = Dom.el('a', 'contact-button', 'Ask me for a website')
        button.href = ContactSection.mailtoHref(site.email, site.subject)

        const github = Dom.el('a', 'contact-github', site.github.replace('https://', ''))
        github.href = site.github

        return [
            Dom.el('h2', '', 'Want a website?'),
            Dom.el('p', 'contact-line', 'Tell me what you have in mind.'),
            button,
            Dom.el('p', 'contact-address', site.email),
            github,
        ]
    }
}
