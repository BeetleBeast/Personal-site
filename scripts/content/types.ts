export type Slug = 'hermidata' | 'tasktracker' | 'gatch-tower' | 'umbrik' | 'marik'

export interface ProjectLink {
    label: string
    href: string
}

export interface ProjectImage {
    /** Relative to the site root, without a leading slash. */
    src: string
    alt: string
    /** A short silent recording that plays in the picture's place, relative like `src`. `src` is its first frame. */
    video?: string
}

/** A moving drawing: a tower, rooms under a sight cone, a cave, a browser popup, a task board. */
export type CoverKind = 'tower' | 'sight' | 'cave' | 'popup' | 'board'

export interface NowEntry {
    /** As it should read: 'December 2026'. */
    date: string
    title: string
    text: string
}

export interface TimelineEntry {
    year: string
    text: string
}

export interface ProjectStory {
    problem: string
    hard: string
    solved: string
}

export interface Project {
    slug: Slug
    name: string
    /** What it is, in a few words: shown under the name. */
    kind: string
    colour: string
    blurb: string
    features: string[]
    builtWith: string[]
    /** Shown on the box. Also shown when the project is opened, unless it lists images. */
    cover?: CoverKind
    images: ProjectImage[]
    links: ProjectLink[]
    /** How it was built; shown only when written. */
    story?: ProjectStory
}
