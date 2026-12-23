import { expect, test } from 'vitest'
import { projects } from '../scripts/content/projects'
import { MapRules } from '../scripts/main/map/MapRules'
import { WheelTravel } from '../scripts/main/map/WheelTravel'

const base = { takingClients: false, hasNow: false, projects }
const ids = (o = base) => MapRules.places(o).map(place => place.id)

test('optional places exist only when they have something', () => {
    expect(ids()).not.toContain('now')
    expect(ids()).not.toContain('process')
    expect(ids()).not.toContain('questions')
    expect(ids({ ...base, hasNow: true, takingClients: true })).toEqual(expect.arrayContaining(['now', 'process', 'questions']))
    expect(ids()).toContain('projects/hermidata')
})

test('addresses', () => {
    const places = MapRules.places(base)
    expect(MapRules.fromHash('#projects/marik', places)).toBe('projects/marik')
    for (const bad of ['', '#', '#nope', '#projects/nope', '#now']) expect(MapRules.fromHash(bad, places)).toBe('home')
    expect(MapRules.toHash('home')).toBe('')
    expect(MapRules.toHash('about')).toBe('#about')
})

test('moving about', () => {
    const places = MapRules.places(base)
    expect(MapRules.neighbour('home', 'right', places)).toBe('projects')
    expect(MapRules.neighbour('home', 'left', places)).toBe('about')
    expect(MapRules.neighbour('home', 'up', places)).toBeNull()
    expect(MapRules.next('skills', 1, places)).toBe('about')
    expect(MapRules.next('about', 1, places)).toBe('contact')
    expect(MapRules.next('home', -1, places)).toBeNull()
    expect(MapRules.next('projects/marik', 1, places)).toBe('skills')
    expect(MapRules.next('projects/marik', -1, places)).toBe('projects')
    expect(MapRules.parent('projects/marik')).toBe('projects')
    expect(MapRules.parent('about')).toBe('home')
    expect(MapRules.parent('home')).toBeNull()
})

test('with clients, the steps and then the questions are stops of their own', () => {
    const places = MapRules.places({ ...base, takingClients: true })
    expect(MapRules.next('about', 1, places)).toBe('process')
    expect(MapRules.next('process', 1, places)).toBe('questions')
    expect(MapRules.next('questions', 1, places)).toBe('contact')
    expect(MapRules.neighbour('process', 'left', places)).toBe('questions')
    expect(MapRules.neighbour('contact', 'left', places)).toBe('process')
})

test('a peeking neighbour is found under the pointer', () => {
    const places = MapRules.places(base)
    const home = places.find(place => place.id === 'home')!
    const view = { width: 1000, height: 800 }
    expect(MapRules.placeAt(980, 400, home, view, places)).toBe('projects')
    expect(MapRules.placeAt(500, 400, home, view, places)).toBeNull()
})

test('longer flights pull back further, within limits', () => {
    expect(MapRules.flightZoom(3)).toBeLessThan(MapRules.flightZoom(1))
    expect(MapRules.flightZoom(1)).toBeLessThan(1)
    expect(MapRules.flightZoom(20)).toBeGreaterThanOrEqual(0.55)
})

test('one wheel gesture makes one flight', () => {
    const wheel = new WheelTravel()
    expect(wheel.push(400, 0, false)).toBe(0)
    expect(wheel.push(60, 10, true)).toBe(0)
    expect(wheel.push(60, 20, true)).toBe(1)
    for (let time = 30; time < 1500; time += 30) expect(wheel.push(80, time, true)).toBe(0)
    expect(wheel.push(-120, 2000, true)).toBe(-1)
})

test('each side leads to the neighbour there, and a project always has a way back on the left', () => {
    const places = MapRules.places({ ...base, hasNow: true })
    expect(MapRules.edges('home', places)).toEqual({ left: 'about', right: 'projects', up: 'now', down: 'contact' })
    for (const { slug } of projects) expect(MapRules.edges(`projects/${slug}`, places).left).toBe('projects')
})
