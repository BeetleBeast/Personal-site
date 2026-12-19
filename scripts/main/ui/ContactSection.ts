import { site } from '../../content/site'
import { Dom } from './Dom'
import { Section } from './Section'

/** The invitation to ask for a website, or only to say hello, with the address written out. */
export class ContactSection extends Section {
    readonly id = 'contact'

    static mailtoHref(email: string, subject: string): string {
        return `mailto:${email}?subject=${encodeURIComponent(subject)}`
    }

    protected content(): Node[] {
        const open = site.takingClients
        const button = Dom.el('a', 'contact-button', open ? 'Ask me for a website' : 'Send me a message')
        button.href = ContactSection.mailtoHref(site.email, open ? site.subject : 'Hello')

        const github = Dom.el('a', 'contact-github', site.github.replace('https://', ''))
        github.href = site.github

        return [
            Dom.el('h2', '', open ? 'Want a website?' : 'Say hello'),
            Dom.el('p', 'contact-line', open
                ? 'Tell me what you have in mind.'
                : 'I\u2019m not taking on new websites right now, but you can still write to me.'),
            button,
            Dom.el('p', 'contact-address', site.email),
            github,
        ]
    }
}
