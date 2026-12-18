import type { Project, ProjectImage, Slug } from './types'

const image = (slug: Slug, file: string, alt: string): ProjectImage => ({ src: `projects/${slug}/${file}`, alt })

export const projects: readonly Project[] = [
    {
        slug: 'hermidata',
        name: 'Hermidata',
        colour: '#6f8cff',
        blurb: 'A browser extension that tracks what you read and watch, and tells you about new chapters.',
        images: [
            image('hermidata', 'library.png', 'Hermidata library with a grid of followed titles'),
            image('hermidata', 'save.png', 'Hermidata popup saving the chapter of the open page'),
            image('hermidata', 'reading-list.png', 'Hermidata reading list ordered by what to read next'),
            image('hermidata', 'new-chapters.png', 'Hermidata notifications for new chapters'),
            image('hermidata', 'markers.png', 'Hermidata title page with several markers'),
            image('hermidata', 'themes.png', 'Hermidata in its dark and light themes'),
        ],
        links: [
            { label: 'Website', href: 'https://hermidata.beetlebeast.eu/' },
            { label: 'Chrome', href: 'https://chromewebstore.google.com/detail/hermidata/pdamdoiakmlbfeaiiebcjbpcmhhejfhg' },
            { label: 'Firefox', href: 'https://addons.mozilla.org/firefox/addon/hermidata/' },
            { label: 'GitHub', href: 'https://github.com/BeetleBeast/Hermidata' },
        ],
    },
    {
        slug: 'tasktracker',
        name: 'TaskTracker',
        colour: '#3ddc97',
        blurb: 'A task tracker with a web app and an Android app, for anything you want to get done.',
        images: [
            image('tasktracker', '1.jpg', 'TaskTracker board with tasks in Backlog, To do, In progress, Waiting and In review columns'),
            image('tasktracker', '2.jpg', 'TaskTracker dashboard with an overdue task, undated tasks and the week ahead'),
        ],
        links: [],
    },
    {
        slug: 'gatch-tower',
        name: 'Gatch Tower',
        colour: '#ffb454',
        blurb: 'A story game where you climb a tower floor by floor, with choices, random events and quick-time moments.',
        images: [
            image('gatch-tower', '1.jpg', 'Gatch Tower story scene with five cave paths to choose from and the character sidebar'),
            image('gatch-tower', '2.jpg', 'Gatch Tower grid battle against a cave crawler, with an ally, a wall and a hazard'),
        ],
        links: [{ label: 'GitHub', href: 'https://github.com/BeetleBeast/Gatch_Tower' }],
    },
    {
        slug: 'project-b',
        name: 'Project B (working title)',
        colour: '#ff5d73',
        blurb: 'A top-down shooter through generated rooms, with light and sight cones.',
        images: [
            image('project-b', '1.jpg', 'Project B start room lit by the player\'s sight cone, with a door to the north'),
            image('project-b', '2.jpg', 'Project B corridors and a door, with the sight cone lighting the way ahead'),
        ],
        links: [],
    },
    {
        slug: 'marik',
        name: 'Marik',
        colour: '#b48cff',
        blurb: 'An exploration game that goes down. Prototype in TypeScript, main version in Godot.',
        images: [
            image('marik', '1.jpg', 'Marik generated cave with the player jumping and an enemy close by'),
            image('marik', '2.jpg', 'Marik player firing a grappling line at the cave rock above'),
        ],
        links: [],
    },
]
