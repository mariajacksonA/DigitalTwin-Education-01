import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { initDatabase, db } from './server/db.ts';
import { router as apiRouter } from './server/routes.ts';
import { recalculateAndPersistStudentProfile } from './server/calculations.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
// Environment constraint: dev container runs on port 3000; Cloud Run production uses process.env.PORT
const isDevContainer = fs.existsSync('/app/control-plane-api');
const PORT = isDevContainer ? 3000 : (process.env.PORT ? parseInt(process.env.PORT, 10) : 3000);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Initialize persistent SQLite database and seed initial models
initDatabase();

// Pre-calculate baseline snapshots and badge statuses for all enrolled students
try {
  const badgeCount = db.prepare('SELECT count(*) as count FROM student_badge_statuses').get() as { count: number };
  if (badgeCount.count === 0) {
    const students = db.prepare('SELECT id FROM students').all() as { id: string }[];
    for (const st of students) {
      recalculateAndPersistStudentProfile(st.id, 'System Initial Accreditation Baseline Calibration', 'SYSTEM', 'system');
    }
    console.log(`Calibrated baseline competency snapshots and badge statuses for ${students.length} students.`);
  }
} catch (e) {
  console.error('Initial calibration error:', e);
}

// Mount API router
app.use('/api', apiRouter);

// Set up Vite dev server or static files
async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production' || (!isDevContainer && fs.existsSync(path.join(__dirname, 'dist', 'index.html')));
  if (isProduction) {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);

    // Explicit SPA fallback for non-API routes in dev mode
    app.use('*', async (req, res, next) => {
      const url = req.originalUrl;
      if (url.startsWith('/api')) {
        return next();
      }
      try {
        const templatePath = path.resolve(__dirname, 'index.html');
        let template = fs.readFileSync(templatePath, 'utf-8');
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (e) {
        if (vite && typeof vite.ssrFixStacktrace === 'function') {
          vite.ssrFixStacktrace(e as Error);
        }
        next(e);
      }
    });
  }

  // Central error handler
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Server unhandled error:', err);
    res.status(500).json({ error: (err as Error)?.message || 'Internal Server Error' });
  });

  const { createServer: createHttpServer } = await import('http');
  const { setupWebSocketServer } = await import('./server/websocket.ts');

  const httpServer = createHttpServer(app);
  setupWebSocketServer(httpServer);

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`CSE Student Competency Digital Twin running on port ${PORT} (with WebSockets)`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

