


export interface Vec2 {
    x: number,
    y: number
}

export interface Rectangle {
    x: number,
    y: number,
    width: number,
    height: number,

    center: Vec2,

    top: number,
    bottom: number,
    left: number,
    right: number,

    colour: string // rgb hash
}