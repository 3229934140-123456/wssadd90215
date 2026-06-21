import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDatabase } from './database/db.js';
import { seedDatabase } from './database/seed.js';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const dataDir = path.join(__dirname, '../../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

initDatabase();

try {
  seedDatabase();
} catch (e) {
  console.log('Seed may have run before, continuing...');
}

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: '医美达人协作平台 API 运行正常' });
});

import { router as userRouter } from './routes/users.js';
import { router as influencerRouter } from './routes/influencers.js';
import { router as cooperationRouter } from './routes/cooperations.js';
import { router as contractRouter } from './routes/contracts.js';
import { router as contentRouter } from './routes/contents.js';
import { router as performanceRouter } from './routes/performance.js';
import { router as commissionRouter } from './routes/commissions.js';
import { router as notificationRouter } from './routes/notifications.js';
import { router as commonRouter } from './routes/common.js';

app.use('/api/users', userRouter);
app.use('/api/influencers', influencerRouter);
app.use('/api/cooperations', cooperationRouter);
app.use('/api/contracts', contractRouter);
app.use('/api/contents', contentRouter);
app.use('/api/performance', performanceRouter);
app.use('/api/commissions', commissionRouter);
app.use('/api/notifications', notificationRouter);
app.use('/api/common', commonRouter);

app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
