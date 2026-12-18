export type Slug = 'hermidata' | 'tasktracker' | 'gatch-tower' | 'project-b' | 'marik'

export interface ProjectLink {
    label: string
    href: string
}

export interface ProjectImage {
    /** Relative to the site root, without a leading slash. */
    src: string
    alt: string
}

export interface Project {
    slug: Slug
    name: string
    colour: string
    blurb: string
    images: ProjectImage[]
    links: ProjectLink[]
}
