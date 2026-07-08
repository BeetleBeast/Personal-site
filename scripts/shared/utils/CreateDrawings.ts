import type { Rectangle, Vec2 } from "../types";

export class CreateDrawings {

    readonly TILE_SIZE = 16;

    private readonly canvas: HTMLCanvasElement;

    constructor(size: { width: number, height: number }) {
        this.canvas = document.createElement("canvas");
        this.canvas.width =  size.width * this.TILE_SIZE;
        this.canvas.height = size.height * this.TILE_SIZE;
        this.canvas.getContext("2d")!
    }

    public rectangle(size: { width: number, height: number }, color: string, position: Vec2): void {
        
        
    }
}