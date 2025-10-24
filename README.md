# 🚛 SaveTrucks Fleet Idle Dashboard

A comprehensive fleet management dashboard for analyzing vehicle idle behavior, fuel waste, and optimizing driver performance. Built with Next.js, TypeScript, and MapLibre GL.

## 📋 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Data Processing](#data-processing)
- [Dashboard Pages](#dashboard-pages)
- [Architecture](#architecture)
- [Configuration](#configuration)
- [Deployment](#deployment)

---

## ✨ Features

### Core Analytics
- **Real-time idle detection** from GPS and engine telemetry
- **5,608+ idle episodes** analyzed across 30 vehicles
- **Route visualization** with interactive maps
- **Hotspot identification** for recurring problem locations
- **Fuel cost calculations** with savings projections

### Dashboard Capabilities
- **Interactive route maps** with vehicle selection and color coding
- **Idle hotspot clustering** with 4+ vehicle threshold filtering
- **Temporal analysis** via hour-of-week heatmaps
- **Savings calculator** with adjustable idle time limits (1-15 min)
- **Vehicle performance rankings** by idle time and cost

### Scalability Features
- **Dynamic filtering** by vehicle count (2, 3, 4, 5, 8, 10+)
- **Multi-sort options** (idle time, vehicle count, cost)
- **Coordinate search** for quick location lookup
- **Pagination** (20 items/page) for large datasets
- **Dark/Light theme** with persistent preferences

---

## 🛠 Tech Stack

### Frontend
- **Next.js 14.2.33** - React framework
- **TypeScript 5.6.2** - Type safety
- **Tailwind CSS 3.4.14** - Styling
- **MapLibre GL 4.7.1** - Interactive maps
- **Recharts 2.12.7** - Data visualization
- **OpenStreetMap** - Map tiles

### Backend/Data Processing
- **Python 3.13** - Data ETL pipeline
- **Pandas** - CSV processing and analysis
- **NumPy** - Numerical computations

### Infrastructure
- **Node.js** - Development server
- **Virtual Environment** - Python dependency isolation

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ and npm
- Python 3.13+
- Git

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd idle-dashboard
```

2. **Install frontend dependencies**
```bash
npm install
```

3. **Set up Python environment**
```bash
cd ..
python3 -m venv env
source env/bin/activate  # On Windows: env\Scripts\activate
pip install pandas numpy
```

4. **Process vehicle data**
```bash
python3 process_idle_data.py
```

This generates `/idle-dashboard/public/idle_data.json` from CSV files in `/safetruck_data/`.

5. **Start development server**
```bash
cd idle-dashboard
npm run dev
```

6. **Open browser**
```
http://localhost:3000
```

---

## 📊 Data Processing

### Input Data Format

Place CSV files in `/safetruck_data/` with naming format: `ABA XXXX.csv`

**Required columns:**
- `Timestamp` - ISO 8601 datetime
- `Latitude` / `Longitude` - GPS coordinates
- `Speed` - km/h
- `EngineStatus` - Boolean (true = running)
- `FuelLevelLitre` - Float (current fuel level)
- `Odometer` - Float (total km)
- `GPSLocated` - Boolean (true = valid GPS fix)

### Processing Pipeline

**Script:** `process_idle_data.py`

**Steps:**
1. **Load & Clean** - Parse 30 CSV files, filter invalid GPS
2. **Detect Idle Episodes** - Find sequences where:
   - Engine status = true
   - Speed ≤ 3 km/h
   - Duration ≥ 5 minutes
3. **Calculate Fuel** - Use sensor data or fallback (2.5 L/hr)
4. **Tag Special Cases**:
   - `ghost` = 22:00-06:00 (after-hours idling)
   - `refuel` = engine running during refueling
5. **Extract Routes** - Split by 60+ min gaps, limit to 2/vehicle
6. **Generate Summaries** - Vehicle, location, hour-of-week aggregations
7. **Export JSON** - Write to `public/idle_data.json`

### Configuration Parameters

```python
MAX_ROUTE_GAP_MINUTES = 60        # Route break threshold
IDLE_MIN_DURATION_MIN = 5         # Minimum idle episode length
IDLE_SPEED_THRESHOLD = 3          # km/h for stationary detection
IDLE_RATE_FALLBACK_LPH = 2.5      # Liters/hour fallback rate
FUEL_EPSILON = 0.3                # Ignore fuel changes < 0.3L
FUEL_PRICE_MYR = 3.50             # Fuel price for cost calculations
GHOST_HOURS_START = 22            # After-hours start (10 PM)
GHOST_HOURS_END = 6               # After-hours end (6 AM)
```

### Output Structure

**`idle_data.json`:**
```json
{
  "episodes": [
    {
      "start_ts": "2025-08-01T08:15:00Z",
      "end_ts": "2025-08-01T08:25:00Z",
      "duration_min": 10.0,
      "litres": 0.42,
      "cost_myr": 1.47,
      "vehicle_id": "ABA 0048",
      "cell_id": "c153_10374",
      "lat": 1.53871,
      "lon": 103.74797,
      "tags": []
    }
  ],
  "vehicle_summary": [...],
  "location_summary": [...],
  "hour_of_week_counts": [...],
  "routes": [...]
}
```

---

## 📱 Dashboard Pages

### 1. Main Dashboard (`/`)

**Sections:**
- **Overview Stats** - Total hours, cost, incidents, locations
- **Route Map** - Interactive vehicle route visualization
  - Select multiple vehicles (color-coded)
  - Red dots = idle points
  - Click for details + Google Maps links
- **Vehicle List** - 30 vehicles with metrics
  - Sortable table with idle time, cost, events
  - Color indicators for selected vehicles
  - Scrollable (500px max height)
- **Time Analysis** - Hour-of-week heatmap
- **Performance Rankings** - Top 10 vehicles by idle time
- **Savings Calculator** - Adjustable idle limit slider (1-15 min)

**Key Features:**
- Dynamic vehicle selection with color assignment
- Theme toggle (light/dark)
- Data sampling explanation (5,608 incidents → ~443 map points)

### 2. Hotspots Page (`/hotspots`)

**Sections:**
- **Stats Overview** - Critical locations, waste, worst location
- **Hotspot Map** - Clustered idle locations
  - Circle size = total idle time
  - Circle color = severity (red = high)
  - Click circle → view vehicles
- **Filters Panel**:
  - Minimum vehicles (2, 3, 4, 5, 8, 10+)
  - Sort by (idle time, vehicle count, cost)
  - Coordinate search
- **Hotspot Table** - Paginated list (20/page)
  - Rank, GPS coords, idle time, vehicles, cost, peak times
  - "View 🚛" button → vehicle details modal
  - Google Maps integration

**Key Features:**
- Real-time filtering (no page reload)
- Smart pagination with page number display
- Empty state handling
- Modal with vehicle breakdown per location

---

## 🏗 Architecture

### File Structure

```
idle-dashboard/
├── app/
│   ├── page.tsx              # Main dashboard
│   ├── layout.tsx            # Root layout wrapper
│   ├── ThemeContext.tsx      # Theme state management
│   ├── globals.css           # Global styles + CSS variables
│   └── hotspots/
│       └── page.tsx          # Hotspots analysis page
├── components/
│   ├── RouteMap.tsx          # Vehicle route visualization
│   ├── IdleHotspotMap.tsx    # Hotspot cluster map
│   ├── VehicleIdleChart.tsx  # Bar chart component
│   ├── HourOfWeekChart.tsx   # Line chart component
│   ├── HourOfWeekHeatmap.tsx # Heatmap component
│   ├── ThemeToggle.tsx       # Theme switcher button
│   └── ui/                   # Reusable UI components
│       ├── card.tsx
│       ├── button.tsx
│       └── badge.tsx
├── lib/
│   └── data.ts               # Data types + computeAvoidable()
├── public/
│   └── idle_data.json        # Processed vehicle data (generated)
├── process_idle_data.py      # Python ETL script
├── safetruck_data/           # Raw CSV files (30 vehicles)
└── package.json              # Node dependencies
```

### Component Hierarchy

```
App
├── ThemeProvider
│   ├── MainDashboard (/)
│   │   ├── Navigation + ThemeToggle
│   │   ├── Hero Section
│   │   ├── Overview KPIs
│   │   ├── RouteMap
│   │   │   └── MapLibre + GeoJSON layers
│   │   ├── Vehicle List (Table)
│   │   ├── HourOfWeekChart
│   │   ├── VehicleIdleChart
│   │   └── Savings Calculator
│   └── HotspotsPage (/hotspots)
│       ├── Navigation + ThemeToggle
│       ├── Filters Panel
│       ├── Stats Overview
│       ├── IdleHotspotMap
│       │   └── MapLibre + Circle layers
│       ├── Hotspot Table + Pagination
│       └── Vehicle Details Modal
```

### State Management

**React State:**
- `selectedVehicles` - Array of vehicle IDs for map display
- `minVehicles` - Hotspot filter threshold
- `sortBy` - Table sort criteria
- `searchQuery` - Coordinate search string
- `currentPage` - Pagination state
- `theme` - 'light' | 'dark' (stored in localStorage)

**Data Flow:**
1. JSON loaded via `fetch('/idle_data.json')`
2. Filtered/sorted client-side
3. Paginated for display
4. Maps receive filtered subsets

### Theme System

**CSS Variables (Light Mode):**
```css
--bg-primary: #faf9f7
--bg-secondary: #f5ebe0
--bg-tertiary: #eddcd2
--text-primary: #4a4033
--accent-orange: #d4916e
--accent-red: #c1666b
```

**CSS Variables (Dark Mode):**
```css
--bg-primary: #1a1612
--bg-secondary: #2a2420
--bg-tertiary: #3a3430
--text-primary: #f5f3f0
--accent-orange: #d4916e
--accent-red: #e07a7a
```

**Toggle Mechanism:**
- Context API for global state
- `data-theme` attribute on `<html>`
- localStorage persistence
- 0.2s CSS transitions

---

## ⚙️ Configuration

### Adjusting Performance

**Route Limit** (`process_idle_data.py`):
```python
if route_count >= 2:  # Change to 3, 4, etc. for more routes
    break
```

**Idle Markers** (`process_idle_data.py`):
```python
'idle_points': idle_points[:10],  # Change to 20, 50, etc.
```

**Pagination** (`app/hotspots/page.tsx`):
```typescript
const itemsPerPage = 20  // Change to 50, 100, etc.
```

### Color Pool Customization

**Edit** `app/page.tsx` and `components/RouteMap.tsx`:
```typescript
const colorPool = [
  'hsl(0, 70%, 50%)',     // Red
  'hsl(30, 70%, 50%)',    // Orange
  // Add more colors here
]
```

### Fuel Cost Updates

**Edit** `process_idle_data.py`:
```python
FUEL_PRICE_MYR = 3.50  # Update to current price
```

Then re-run: `python3 process_idle_data.py`

---

## 📈 Savings Calculator

### How It Works

**Formula:**
```
For each idle episode > time_limit:
  wasted_fraction = (duration - limit) / duration
  avoidable_fuel += episode.litres × wasted_fraction
  avoidable_cost += episode.cost × wasted_fraction
```

**Example:**
- Episode: 20 min idle, 0.8L consumed, MYR 2.80
- Limit: 5 min
- Waste: 15/20 = 75%
- Avoidable: 0.6L, MYR 2.10

### Accuracy Estimates

| Scenario | Accuracy | Confidence |
|----------|----------|------------|
| Best case (good sensors, 100% compliance) | 80-85% | High |
| Typical case (real-world factors) | 70% | Medium |
| Conservative (budget planning) | 50-60% | Safe |

**For budgeting:** Multiply displayed savings by 0.7 for realistic estimate.

---

## 🚀 Deployment

### Build for Production

```bash
npm run build
npm run start
```

### Environment Variables

Create `.env.local`:
```
NEXT_PUBLIC_API_URL=https://your-api.com  # If using external API
```

### Docker Deployment (Optional)

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

### Hosting Recommendations

- **Vercel** - Automatic Next.js deployment
- **Netlify** - Static site hosting
- **AWS S3 + CloudFront** - Scalable CDN
- **Docker + Cloud Run** - Containerized deployment

---

## 🔧 Troubleshooting

### Issue: "No data displayed"
- **Check:** `idle_data.json` exists in `/public/`
- **Run:** `python3 process_idle_data.py`

### Issue: "Port 3000 already in use"
- **Kill process:** `lsof -ti:3000 | xargs kill -9`
- **Or use different port:** `PORT=3001 npm run dev`

### Issue: "Module not found" errors
- **Reinstall:** `rm -rf node_modules package-lock.json && npm install`

### Issue: Python script fails
- **Check Python version:** `python3 --version` (need 3.13+)
- **Install dependencies:** `pip install pandas numpy`
- **Verify CSV format:** Check column names match expected format

---

## 📊 Data Specifications

### Route Detection Rules

- **Route break:** 60+ minute gap between GPS points
- **Minimum route length:** 10 GPS points
- **Routes shown per vehicle:** 2 (performance limit)
- **GPS sampling:** Every 5th row (performance optimization)

### Idle Detection Rules

- **Minimum duration:** 5 minutes
- **Speed threshold:** ≤ 3 km/h
- **Engine status:** Must be ON (true)
- **GPS validity:** GPSLocated = true

### Special Tags

- **ghost** - Idle during 22:00-06:00 (after-hours)
- **refuel** - Engine running during refueling (fuel increase detected)

---

## 🎨 Customization

### Changing Theme Colors

**Edit** `app/globals.css`:
```css
:root[data-theme="light"] {
  --accent-orange: #your-color;
}
```

### Adjusting Map Style

**Edit** `components/RouteMap.tsx`:
```typescript
tiles: ['https://your-tile-server/{z}/{x}/{y}.png']
```

### Adding New KPIs

1. Calculate in `app/page.tsx`:
```typescript
const newMetric = data.episodes.filter(e => condition).length
```

2. Add to stats section:
```tsx
<div className="kpi">
  <div className="label">Your Metric</div>
  <div className="value">{newMetric}</div>
</div>
```

---

## 📝 License

This project is proprietary software for SafeTrucks fleet management.

## 🤝 Support

For issues or questions, contact the development team.

---

**Last Updated:** October 24, 2025  
**Version:** 1.0.0  
**Dashboard Data:** 30 vehicles, 5,608 idle episodes, 853 locations
