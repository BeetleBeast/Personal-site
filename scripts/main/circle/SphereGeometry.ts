export interface Point3 { x: number, y: number, z: number }

export class SphereGeometry {
    private static readonly GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))

    /** Points spread evenly over a sphere of radius 1: equal steps in height, a golden angle apart. */
    static fibonacciSphere(count: number): Point3[] {
        return Array.from({ length: count }, (_, i) => {
            const y = 1 - (i + 0.5) * 2 / count
            const ring = Math.sqrt(1 - y * y)
            const angle = i * SphereGeometry.GOLDEN_ANGLE
            return { x: Math.cos(angle) * ring, y, z: Math.sin(angle) * ring }
        })
    }

    /** Fewer dots on a narrow screen. */
    static dotCount(width: number): number {
        return width < 800 ? 600 : 1600
    }
}
