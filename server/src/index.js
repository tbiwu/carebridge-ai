import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { getStore } from './db/store.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { authRouter } from './routes/auth.js';
import { patientsRouter } from './routes/patients.js';
import { assistantRouter } from './routes/assistant.js';
import { historyRouter } from './routes/history.js';
import { feedbackRouter } from './routes/feedback.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
const clientIndex = path.join(clientDist, 'index.html');
const hasClientBuild = fs.existsSync(clientIndex);

const app = express();
app.set('trust proxy', 1);

app.use(
  cors({
    origin: config.clientOrigin,
    credentials: true
  })
);
app.use(express.json({ limit: '32kb' }));

app.get('/api/health', async (_req, res, next) => {
  try {
    const { mode } = await getStore();
    res.json({
      ok: true,
      name: 'CareBridge AI',
      mode,
      prototype: true,
      message: 'Educational prototype using fictional healthcare data only.'
    });
  } catch (err) {
    next(err);
  }
});

app.use('/api/auth', authRouter);
app.use('/api/patients', patientsRouter);
app.use('/api/assistant', assistantRouter);
app.use('/api/history', historyRouter);
app.use('/api/feedback', feedbackRouter);
app.use('/api', notFound);

if (hasClientBuild) {
  app.use(express.static(clientDist));
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(clientIndex);
  });
} else {
  app.use(notFound);
}

app.use(errorHandler);

app.listen(config.port, '0.0.0.0', () => {
  console.log(`CareBridge listening on port ${config.port}`);
  console.log(`Data store: ${config.dataStore}`);
  console.log(`Client build: ${hasClientBuild ? clientDist : 'not found (API only)'}`);
  console.log('Academic prototype — fictional data only; does not replace a healthcare professional.');
});
