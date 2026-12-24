// Made-up library for the Hermidata recordings: fictional titles on `.example` sites, each with a drawn cover.
// Nothing here comes from a real library. Shaped like Hermidata's own entries (version 13).

const DAY = 86_400_000
const ago = (days) => new Date(Date.now() - days * DAY).toISOString()

/** [title, type, source, chapter, latest, read status, novel status, days since read, tags, palette, queue priority] */
const titles = [
    ['Ashfall Academy', 'Anime', 'streamnook.example', 9, 12, 'Viewing', 'Ongoing', 1, ['School', 'Fantasy'], 'ember', 8],
    ['Clockwork Orchard', 'Manga', 'panelgrove.example', 87, 92, 'Viewing', 'Ongoing', 0.4, ['Mystery', 'Magic'], 'moss', 9],
    ['Glass Kingdom', 'Manhwa', 'inkharbor.example', 33, 33, 'Viewing', 'Ongoing', 2, ['Fantasy', 'Action'], 'ice', 0],
    ['Hollow Tide', 'TV-Series', 'streamnook.example', 6, 8, 'Viewing', 'Ongoing', 2, ['Drama'], 'sea', 5],
    ['Lamplight Diaries', 'Manga', 'panelgrove.example', 12, 12, 'On-hold', 'Hiatus', 30, ['Slice of life'], 'dusk', 0],
    ['Neon Courier', 'Manga', 'panelgrove.example', 52, 57, 'Viewing', 'Ongoing', 1, ['Sci-fi', 'Action'], 'neon', 7],
    ['The Lantern Keeper', 'Manhwa', 'inkharbor.example', 142, 143, 'Viewing', 'Ongoing', 7, ['Magic', 'Adventure', 'Fantasy'], 'gold', 10],
    ['Salt and Starlight', 'Webnovel', 'novelpier.example', 211, 240, 'Viewing', 'Ongoing', 3, ['Romance', 'Sea'], 'plum', 0],
    ['Paper Moons', 'Anime', 'streamnook.example', 24, 24, 'Finished', 'Completed', 40, ['Drama'], 'rose', 0],
    ['Ember Cartographer', 'Manhua', 'inkharbor.example', 78, 80, 'Viewing', 'Ongoing', 4, ['Adventure'], 'ember', 6],
    ["Tidewalker's Ledger", 'Novel', 'novelpier.example', 18, 18, 'Planned', 'Completed', 9, ['Historical'], 'sea', 0],
    ['The Quiet Archive', 'Manhwa', 'inkharbor.example', 45, 51, 'Viewing', 'Ongoing', 6, ['Mystery'], 'ice', 4],
    ['Orbit Kitchen', 'Manga', 'panelgrove.example', 5, 31, 'Planned', 'Ongoing', 12, ['Comedy', 'Food'], 'gold', 0],
    ['Iron Lullaby', 'Webnovel', 'novelpier.example', 302, 310, 'Dropped', 'Ongoing', 60, ['Action'], 'dusk', 0],
]

const palettes = {
    ember: ['#3a0d0d', '#c0392b', '#ffb454'],
    moss: ['#0c2a22', '#1f7a5c', '#e0a458'],
    ice: ['#13213d', '#3d5a99', '#cfe3ff'],
    sea: ['#0b2a2c', '#2f7f7a', '#b8ece3'],
    dusk: ['#1d2547', '#5a4b8a', '#ffd78c'],
    neon: ['#06232b', '#0aa3a3', '#ff4fa3'],
    gold: ['#2a1c0a', '#a8741f', '#ffe08a'],
    plum: ['#2a0d33', '#74328f', '#ffc6e8'],
    rose: ['#33141f', '#b04466', '#ffd5c2'],
}

/** A 300x450 cover: a gradient, a moon and the title set across the bottom. */
function cover(title, palette, seed) {
    const [dark, mid, light] = palettes[palette]
    const lines = title.length > 14 ? title.replace(/ (?=[^ ]*$)/, '\n').split('\n') : [title]
    const text = lines.map((line, i) => `<text x="150" y="${380 + i * 34 - (lines.length - 1) * 17}" font-family="Georgia,serif" font-size="30" font-weight="700" text-anchor="middle" fill="#fff">${line.replace(/&/g, '&amp;')}</text>`).join('')
    const cx = 90 + (seed * 53) % 120
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 450"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">`
        + `<stop offset="0" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs><rect width="300" height="450" fill="url(#g)"/>`
        + `<circle cx="${cx}" cy="${130 + (seed * 17) % 50}" r="${44 + (seed * 7) % 26}" fill="${light}" opacity=".92"/>`
        + `<path d="M0 300 L${60 + seed * 9} ${230 + (seed * 11) % 40} L${150 + seed * 4} 300 L${230 - seed * 5} ${210 + (seed * 5) % 50} L300 300 L300 450 L0 450Z" fill="${dark}" opacity=".75"/>`
        + text + `</svg>`
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

/** Every entry, keyed by id, ready to be put into the `hermidata` store. */
export function libraryEntries() {
    return titles.map(([title, novelType, source, current, latest, readStatus, novelStatus, daysAgo, tags, palette, priority], index) => {
        const id = String(4_100_000 + index * 137)
        const bookmarkId = String(900_000_000 + index * 7919)
        const read = ago(daysAgo)
        const steps = [Math.max(1, current - 3), Math.max(1, current - 2), Math.max(1, current - 1), current]
        const queue = priority > 0 ? { readNext: priority === 10, priority, queueIndex: 10 - priority } : false
        return {
            version: 13,
            id,
            title,
            novelType,
            source,
            rss: [],
            import: null,
            titleTrimming: { type: 'default' },
            chapter: {
                latest,
                lastChecked: ago(0.05),
                revisitingCount: 0,
                bookmarkInUse: bookmarkId,
                releaseSchedule: novelStatus === 'Ongoing' ? 'Weekly' : 'Unknown',
                bookmarks: {
                    [bookmarkId]: {
                        version: 6,
                        id: bookmarkId,
                        current,
                        history: steps.map((chapter, i) => ({ chapter, at: ago(daysAgo + (steps.length - i) * 2) })),
                        label: 'Primary',
                        color: '#5979d6',
                        createdAt: ago(daysAgo + 60),
                        updatedAt: read,
                        lastUsedAt: read,
                        note: '',
                        isPrimary: true,
                        readStatus,
                        scrollPosition: 0,
                        url: `https://${source}/series/${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}/chapter-${current}`,
                    },
                },
            },
            meta: {
                tags,
                notes: '',
                altTitles: [title],
                altSources: [source],
                added: ago(daysAgo + 60),
                updated: read,
                originalRelease: null,
                novelStatus,
                contentRating: 'Safe',
                contentWarnings: [],
                starRating: 3 + (index % 3),
                image: { kind: 'url', url: cover(title, palette, index + 1) },
                readingQueue: queue,
                relations: 'None',
            },
        }
    })
}
