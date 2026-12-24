import type { NowEntry, TimelineEntry } from './types'

export const site: {
    name: string
    tagline: string
    /** The moving line under the name: the lead, then one word at a time, then a full stop. */
    taglineLead: string
    taglineWords: readonly string[]
    email: string
    subject: string
    /** false hangs a "not taking clients" sign over the steps and stops asking for websites. */
    takingClients: boolean
    github: string
    skills: readonly { title: string, text: string }[]
    /** `text` is the large opening lines; `more` the paragraphs under them; `stack` what I work with. */
    about: { heading: string, text: string, more: readonly string[], stack: readonly { label: string, items: readonly string[] }[], timeline: readonly TimelineEntry[] }
    /** What I worked on in the last few months. Empty leaves the section out. */
    now: readonly NowEntry[]
    /** Having a website made, as numbered steps in order. */
    process: { heading: string, steps: readonly { title: string, text: string }[] }
    questions: { heading: string, items: readonly { question: string, answer: string }[] }
} = {
    name: 'BeetleBeast',
    tagline: 'I build websites, apps, browser extensions and games.',
    taglineLead: 'I build',
    taglineWords: ['websites', 'apps', 'browser extensions', 'games'],
    email: 'xkelleter@gmail.com',
    subject: 'Website request',
    takingClients: false,
    github: 'https://github.com/BeetleBeast',
    skills: [
        { title: 'Websites', text: 'Personal pages and small business sites, from first sketch to online.' },
        { title: 'Browser extensions', text: 'Tools that live in your browser and save you clicks.' },
        { title: 'Apps', text: 'Web apps and Android apps that keep your things in order.' },
        { title: 'Games', text: 'Small worlds to explore, climb and shoot your way through.' },
    ],
    about: {
        heading: 'About me',
        text: 'I\'m a full-stack engineer with a soft spot for the front end: the part you see, click and wait for. I like making it fast, clear and pleasant to use.',
        more: [
            'I started building software at 15 and haven\'t stopped. Since then I\'ve made websites, web and Android apps, browser extensions and games.',
            'On the front end I care about the details people feel: pages that load quickly, layouts that hold up on a phone, motion that helps instead of distracts, and controls that work with a keyboard and a screen reader.',
            'Behind that I build the API and the database too, so one person can take an idea from first sketch to something running online.',
        ],
        stack: [
            { label: 'Front end', items: ['TypeScript', 'Svelte', 'HTML and CSS', 'Canvas', 'GSAP'] },
            { label: 'Back end', items: ['ASP.NET Core', 'SQL Server', 'REST APIs'] },
            { label: 'Tools', items: ['Vite', 'Vitest', 'Git', 'Capacitor'] },
        ],
        timeline: [],
    },
    now: [
        { date: 'October to December 2026', title: 'Hermidata', text: 'Tags, new chapter feeds with covers, a redesigned library and a first-run guide, released up to version 0.31.' },
        { date: 'November and December 2026', title: 'TaskTracker', text: 'Built from scratch: an API and web app with accounts and shared projects, an Android app, and three languages.' },
        { date: 'October to December 2026', title: 'Gatch Tower', text: 'Moved to TypeScript, then gained saves, an inventory, new floors and turn-based combat on a hex grid.' },
        { date: 'October to December 2026', title: 'Umbrik', text: 'Turned into a stealth heist: a drone to scout with, a map to plan on, guards that raise the alarm, and a new neon look.' },
        { date: 'December 2026', title: 'Marik', text: 'Reworked the game loop, raycasting, gravity and jumping.' },
        { date: 'December 2026', title: 'This site', text: 'Redesigned with moving scenes, and laid out as a map you travel across.' },
    ],
    process: {
        heading: 'Having a website made',
        steps: [
            { title: 'Talk', text: 'You tell me what you need and who it is for. A few lines by email is enough to start. Then we work out what the site has to do, what goes on it and what you like the look of.' },
            { title: 'Design', text: 'I sketch the pages and we change them until they fit. You see the layout, the colours and the text before anything is built.' },
            { title: 'Build', text: 'You can follow along while it takes shape. I share a preview link, so you can try it on your own phone and say what should change.' },
            { title: 'Online', text: 'I put it on your own domain and check it on phones and computers. If something needs changing later, send me a message.' },
        ],
    },
    questions: {
        heading: 'Common questions',
        items: [
            { question: 'What does it cost?', answer: 'That depends on how big the site is. After we have talked it through you get a price, before any work starts.' },
            { question: 'How long does it take?', answer: 'A few pages take much less time than a shop or a booking system. I tell you what to expect when we talk.' },
            { question: 'Do I need a domain already?', answer: 'No. If you have one I use it, and if not I help you pick one.' },
            { question: 'Will it work on phones?', answer: 'Yes. Every page is built and checked for small screens as well as large ones.' },
            { question: 'Can it be changed later?', answer: 'Yes. Send me a message and we look at what needs to change.' },
        ],
    },
}
