import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;
const isProd = process.env['NODE_ENV'] === 'production';

await startServer();

async function startServer() {
    isProd ? openServer() : startDevServer();

    // Serve everything from the current folder
    //app.use(express.static(path.join(__dirname, "..")));

    // serve static files from /public
    
    app.use(express.static('dist'));
    
    app.get("/", (_req, res) => {
        res.sendFile(path.join(__dirname, "..", "..", "dist", "index.html"));
    });
    app.listen(PORT, () => {
        console.log(`Server running at http://localhost:${PORT}`);
    });
}
async function startDevServer() {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'custom',
    });
    app.use(vite.middlewares);
}
async function openServer() {
    app.use(express.static(path.join(__dirname, '..', '..', 'dist')));
    
}