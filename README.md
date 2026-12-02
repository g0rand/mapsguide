# MapsGuide 🗺️

A full-stack web application for discovering landmarks and attractions around a selected location on a map.

## 🚀 Deploy Now

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/g0rand/mapsguide)

Just click the button above to deploy! No setup required. 🎉

---

## Tech Stack

- **Frontend**: React 18 + TypeScript + Vite
- **Backend**: Node.js + Express
- **Database**: JSON (places.json)
- **Map**: React-Leaflet + OpenStreetMap
- **Geospatial**: Haversine formula for distance calculations

## Features

✅ Interactive map with OpenStreetMap
✅ Search places by coordinates and radius
✅ Display landmarks with distance information
✅ Detailed place information in modal
✅ Search radius visualization on map
✅ Responsive UI
✅ Pre-populated Moscow landmarks (15+ locations)
✅ Nearby attractions from OpenStreetMap (Overpass API)

## Project Structure

```
mapsguide/
├── frontend/              # React app
│   ├── src/
│   │   ├── components/   # Reusable React components
│   │   ├── api.ts        # API client
│   │   ├── types.ts      # TypeScript types
│   │   └── App.tsx       # Main component
│   └── package.json
├── backend/              # Rust API
│   ├── src/
│   │   ├── handlers/     # API route handlers
│   │   ├── db.rs         # Database queries
│   │   ├── models.rs     # Data structures
│   │   └── main.rs       # Server setup
│   ├── migrations/       # SQL migrations
│   └── Cargo.toml
├── docker-compose.yml    # PostgreSQL container
├── dev.ps1              # One-command dev server (PowerShell)
└── README.md
```

## Quick Start (One Command)

### Windows (PowerShell)

```powershell
.\dev.ps1
```

This will:
1. Start PostgreSQL in Docker
2. Run database migrations
3. Start Rust backend (port 3001)
4. Start React dev server (port 3000)

Then open http://localhost:3000 in your browser.

---

## Manual Setup

### Prerequisites

- Node.js 18+ ([download](https://nodejs.org))
- Rust 1.70+ ([install](https://rustup.rs))
- Docker & Docker Compose ([install](https://docs.docker.com/get-docker/))
- Git

### 1. Clone and Setup

```bash
git clone https://github.com/dod58405-create/mapsguide
cd mapsguide
```

### 2. Start PostgreSQL

```bash
docker-compose up -d
```

Verify it's running:
```bash
docker-compose ps
```

### 3. Setup Backend

```bash
cd backend

# Copy env file
cp .env.example .env

# Create database and run migrations
cargo sqlx database create
cargo sqlx migrate run

# Start the server (runs on http://localhost:3001)
cargo run
```

In a new terminal, verify the API:
```bash
curl http://localhost:3001/health
```

### 4. Setup Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start dev server (runs on http://localhost:3000)
npm run dev
```

Open http://localhost:3000 in your browser.

---

## API Endpoints

### Search Places by Radius

```
GET /api/places?lat=55.7539&lng=37.6208&radius_km=5
```

Besides the curated Moscow list, results are fetched live from OpenStreetMap via the Overpass API. The search radius is limited to 50 km. OpenStreetMap attribution is shown in the app; results are not persistently stored.

**Query Parameters:**
- `lat` (float): Latitude (-90 to 90)
- `lng` (float): Longitude (-180 to 180)
- `radius_km` (float): Search radius in kilometers (0.1 to 50)

**Response:**
```json
{
  "places": [
    {
      "id": "uuid",
      "name": "Red Square",
      "description": "Historic square in Moscow center",
      "category": "Historic Site",
      "latitude": 55.7539,
      "longitude": 37.6208,
      "what_to_visit": "Saint Basil's Cathedral, Lenin Mausoleum",
      "why_interesting": "One of the most iconic squares in the world",
      "distance_km": 0.0
    }
  ],
  "total": 15
}
```

### Get Place Details

```
GET /api/places/{id}
```

**Response:**
```json
{
  "id": "uuid",
  "name": "Red Square",
  "description": "Historic square in Moscow center",
  "category": "Historic Site",
  "latitude": 55.7539,
  "longitude": 37.6208,
  "what_to_visit": "Saint Basil's Cathedral, Lenin Mausoleum",
  "why_interesting": "One of the most iconic squares in the world",
  "created_at": "2024-11-17T12:00:00Z"
}
```

### Health Check

```
GET /health
```

---

## Environment Variables

### Backend (`.env`)

```
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/mapsguide
RUST_LOG=debug
```

### Frontend

No environment variables needed; uses Vite proxy to backend.

---

## Database

### Migrations

Migrations are automatically run on backend startup.

**Tables:**
- `places`: Landmarks and attractions

**Columns:**
- `id`: UUID (primary key)
- `name`: Place name
- `description`: Short description
- `category`: Category (Museum, Park, Religious, etc.)
- `latitude`, `longitude`: Coordinates
- `what_to_visit`: Details of what to see/do
- `why_interesting`: Why it's interesting
- `created_at`: Timestamp

### Distance Calculation

Uses **Haversine formula** in SQL:
```sql
6371 * acos(cos(radians(lat1)) * cos(radians(lat2)) * 
           cos(radians(lng2) - radians(lng1)) + 
           sin(radians(lat1)) * sin(radians(lat2)))
```

Returns distance in kilometers.

---

## Build for Production

### Frontend

```bash
cd frontend
npm run build
```

Output: `frontend/dist/`

### Backend

```bash
cd backend
cargo build --release
```

Output: `backend/target/release/mapsguide-backend`

---

## Troubleshooting

### PostgreSQL won't start

```bash
docker-compose down -v  # Remove all data
docker-compose up -d    # Start fresh
```

### Backend can't connect to DB

```bash
# Check DATABASE_URL in backend/.env
# Verify PostgreSQL is running:
docker-compose ps

# Check if database exists:
docker-compose exec postgres psql -U postgres -l
```

### Frontend can't reach backend API

- Check backend is running: `curl http://localhost:3001/health`
- Check Vite proxy in `frontend/vite.config.ts`
- Browser console for CORS errors

### Port already in use

- Frontend (3000): `npx kill-port 3000`
- Backend (3001): `npx kill-port 3001`
- PostgreSQL (5432): `docker-compose down`

---

## Testing

### Backend

```bash
cd backend
cargo test
```

### Frontend

```bash
cd frontend
npm run test  # When test setup is added
```

---

## Development Notes

- Backend uses **Axum** for minimal, modular routing
- Frontend proxies API calls through Vite (`/api` → `http://localhost:3001/api`)
- Migrations use sqlx CLI for compile-time SQL validation
- Distance calculations use the Haversine approximation (accurate to ~0.5% for typical queries)

---

## Future Enhancements

- [ ] User authentication
- [ ] Favorite places
- [ ] Custom categories
- [ ] Image uploads
- [ ] User reviews and ratings
- [ ] Route planning between places
- [ ] Export search results

---

## License

MIT

---

**Created with ❤️ for exploring the world**

## Мировой каталог

`npm start` запускает Node.js API. Оно читает входящий в проект каталог
`data/world-places.json.gz`: 712 165 отобранных записей GeoNames из 249 стран
и территорий. Поиск по радиусу работает по этому файлу даже при недоступности
Overpass. Обновление GeoNames не меняет карточки в `places.json`.

Данные [GeoNames](https://www.geonames.org/) распространяются по
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). В каталоге сохранены
выбранные категории, названия, координаты, идентификаторы и коды стран из
[мировой выгрузки](https://download.geonames.org/export/dump/). Названия категорий
переведены. Дополнительные результаты [OpenStreetMap](https://www.openstreetmap.org/copyright)
запрашиваются через Overpass.

Для полного обновления скачайте `allCountries.zip` и `alternateNamesV2.zip`
из выгрузки GeoNames. Выполните в корне проекта
`python scripts/import-geonames.py allCountries.zip --alternate-names alternateNamesV2.zip`.
Чтобы обновить только русские названия во встроенном каталоге, выполните
`python scripts/import-geonames.py --bundled-names --alternate-names alternateNamesV2.zip`.
После обновления перезапустите API.

Для записей с кодом RU варианты GeoNames с меткой `ru` сопоставляются по
идентификатору объекта. Дополнительные названия и описания в
`data/geonames-ru-sources.json` привязаны к тем же идентификаторам и содержат
ссылки на записи Wikidata или сайты учреждений. Для OpenStreetMap используются теги `name:ru` и
`description:ru`. При отсутствии русского названия латиница в российских
записях может быть транслитерирована автоматически, с отметкой в интерфейсе.
Описания на основе категории и местоположения обозначены в карточке. API
возвращает исходные поля и сведения об источниках в объекте `localization`.
Подписи фоновой карты входят в растровые тайлы OpenStreetMap.

На карте нажмите на нужную точку или перетащите маркер центра. Ползунок меняет
радиус окружности, после отпускания ползунка выполняется поиск.
