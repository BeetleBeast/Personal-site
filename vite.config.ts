import { defineConfig } from 'vite'

export default defineConfig({
    base: './',  // ← this is the fix, makes all asset paths relative
    build: {
        outDir: 'dist',
        sourcemap: true,       // ← adds .js.map files next to each .js
    }
})
