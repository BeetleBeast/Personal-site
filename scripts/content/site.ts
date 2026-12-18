export const site: {
    name: string
    tagline: string
    email: string
    subject: string
    github: string
    skills: readonly { title: string, text: string }[]
} = {
    name: 'BeetleBeast',
    tagline: 'I build websites, apps, browser extensions and games.',
    email: 'xkelleter@gmail.com',
    subject: 'Website request',
    github: 'https://github.com/BeetleBeast',
    skills: [
        { title: 'Websites', text: 'Personal pages and small business sites, from first sketch to online.' },
        { title: 'Browser extensions', text: 'Tools that live in your browser and save you clicks.' },
        { title: 'Apps', text: 'Web apps and Android apps that keep your things in order.' },
        { title: 'Games', text: 'Small worlds to explore, climb and shoot your way through.' },
    ],
}
