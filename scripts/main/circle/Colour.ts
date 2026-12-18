import { Maths } from '../shared/Maths'

export type Rgb = [number, number, number]

/** Colour maths for the circle's dots. */
export class Colour {
    static readonly WHITE: Rgb = [255, 255, 255]

    /** Reads #rrggbb, and the rgb() and rgba() strings a colour tween writes while it runs. */
    static parse(colour: string): Rgb | null {
        const hex = /^#([0-9a-f]{6})$/i.exec(colour)
        if (hex) {
            const value = parseInt(hex[1]!, 16)
            return [value >> 16, (value >> 8) & 255, value & 255]
        }
        const parts = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(colour)
        return parts ? [Math.round(Number(parts[1])), Math.round(Number(parts[2])), Math.round(Number(parts[3]))] : null
    }

    static rgba([r, g, b]: Rgb, alpha: number): string {
        return `rgba(${r}, ${g}, ${b}, ${alpha})`
    }

    static blend(a: Rgb, b: Rgb, t: number): Rgb {
        return [Math.round(Maths.mix(a[0], b[0], t)), Math.round(Maths.mix(a[1], b[1], t)), Math.round(Maths.mix(a[2], b[2], t))]
    }

    /** Turns a colour around the colour wheel, keeping its lightness and strength. */
    static rotateHue([r, g, b]: Rgb, degrees: number): Rgb {
        const max = Math.max(r, g, b)
        const min = Math.min(r, g, b)
        const chroma = max - min
        if (!chroma) return [r, g, b]

        const sector = max === r ? (g - b) / chroma : max === g ? (b - r) / chroma + 2 : (r - g) / chroma + 4
        const hue = (sector * 60 + degrees + 360) % 360
        const channel = (offset: number) => {
            const k = (offset + hue / 60) % 6
            return Math.round(max - chroma * Maths.clamp(Math.min(k, 4 - k)))
        }
        return [channel(5), channel(3), channel(1)]
    }
}
