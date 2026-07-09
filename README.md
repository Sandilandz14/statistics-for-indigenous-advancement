# Statistics for Indigenous Advancement Dashboard

A working prototype for the requested features:

- Crime, Safety & Accountability Tracker
- Child Food Poisoning & Spaza Safety Monitor
- Inequality: The Elephant in the Room
- Plane vs Bus: The Transport Divide
- Education Pipeline: Enrolment to Graduation
- Poverty Line Reality Check

## Important publishing rule

Do not publish nationality-linked crime claims unless nationality is confirmed by an official source such as SAPS, a court record, government release, or regulator report. The interface uses legal-stage wording such as `suspect`, `accused`, `charged`, `convicted`, and `under investigation`.

## Static frontend

Open `index.html` with a local server.

Recommended:

```bash
npx serve .
```

Then open the URL displayed in your terminal.

## Optional Node API

Install dependencies:

```bash
npm install
```

Run:

```bash
npm start
```

Open:

```text
http://localhost:3000
```

API endpoints:

```text
GET  /api/health
GET  /api/dashboard
POST /api/dashboard/quarterly-update
```

## Quarterly update workflow

1. Collect official data from SAPS, Stats SA, courts, regulators, municipal notices and government statements.
2. Convert the data into the structure in `data/dashboard-data.json`.
3. Validate that every case has an evidence rating.
4. Only display nationality when an official source confirms it.
5. Update `release.lastUpdated`, `release.dateRange`, `release.quarter`, and `release.nextUpdate`.
6. Publish the updated data every 3 months.

## File structure

```text
sa_statistics_dashboard/
├── index.html
├── css/
│   └── styles.css
├── js/
│   └── main.js
├── data/
│   └── dashboard-data.json
├── api/
│   └── server.js
├── package.json
└── README.md
```
