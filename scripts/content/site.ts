export const site: {
    name: string
    tagline: string
    /** The moving line under the name: the lead, then one word at a time, then a full stop. */
    taglineLead: string
    taglineWords: readonly string[]
    email: string
    subject: string
    github: string
    skills: readonly { title: string, text: string }[]
    about: { heading: string, text: string }
    /** Having a website made, as numbered steps in order. */
    process: { heading: string, steps: readonly { title: string, text: string }[] }
} = {
    name: 'BeetleBeast',
    tagline: 'I build websites, apps, browser extensions and games.',
    taglineLead: 'I build',
    taglineWords: ['websites', 'apps', 'browser extensions', 'games'],
    email: 'xkelleter@gmail.com',
    subject: 'Website request',
    github: 'https://github.com/BeetleBeast',
    skills: [
        { title: 'Websites', text: 'Personal pages and small business sites, from first sketch to online.' },
        { title: 'Browser extensions', text: 'Tools that live in your browser and save you clicks.' },
        { title: 'Apps', text: 'Web apps and Android apps that keep your things in order.' },
        { title: 'Games', text: 'Small worlds to explore, climb and shoot your way through.' },
    ],
    about: {
        heading: 'About me',
        text: 'I started building software at 15 and haven\'t stopped. I like learning new tools, figuring out how they work and experimenting with them.',
    },
    process: {
        heading: 'Having a website made',
        steps: [
            { title: 'Talk', text: 'You tell me what you need and who it is for.' },
            { title: 'Design', text: 'I sketch it and we change it until it fits.' },
            { title: 'Build', text: 'You can follow along while it takes shape.' },
            { title: 'Online', text: 'I put it on your own domain.' },
        ],
    },
}
