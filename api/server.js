import express from 'express';
import cors from 'cors';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const PORT = process.env.PORT || 3000;
const dataPath = path.join(__dirname, '..', 'data', 'dashboard-data.json');

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..')));

async function readDashboardData() {
  const raw = await fs.readFile(dataPath, 'utf8');
  return JSON.parse(raw);
}

function validateQuarterlyPayload(payload) {
  const requiredTopLevelKeys = ['release', 'crimeCases', 'foodSafetyCases', 'inequality'];
  const missing = requiredTopLevelKeys.filter((key) => !(key in payload));

  if (missing.length) {
    return `Missing required key(s): ${missing.join(', ')}`;
  }

  if (!Array.isArray(payload.crimeCases) || !Array.isArray(payload.foodSafetyCases)) {
    return 'crimeCases and foodSafetyCases must be arrays.';
  }

  const invalidNationalityRecords = payload.crimeCases.filter((item) => {
    const nationality = String(item.nationality || '').toLowerCase();
    const evidence = String(item.nationalityEvidence || '').toLowerCase();
    const isSensitiveNationalityShown = nationality && !nationality.includes('not officially confirmed');
    const hasOfficialBasis = evidence.includes('official') || evidence.includes('court') || evidence.includes('verified');
    return isSensitiveNationalityShown && !hasOfficialBasis;
  });

  if (invalidNationalityRecords.length) {
    return 'Nationality can only be displayed when nationalityEvidence references an official, court, or verified source.';
  }

  return null;
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'sia-dashboard-api' });
});

app.get('/api/dashboard', async (_req, res) => {
  try {
    res.json(await readDashboardData());
  } catch (error) {
    res.status(500).json({ error: 'Unable to read dashboard data.' });
  }
});

app.post('/api/dashboard/quarterly-update', async (req, res) => {
  const validationError = validateQuarterlyPayload(req.body);

  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  await fs.writeFile(dataPath, JSON.stringify(req.body, null, 2));
  res.json({ status: 'saved', release: req.body.release });
});

app.listen(PORT, () => {
  console.log(`SIA dashboard running on http://localhost:${PORT}`);
});
