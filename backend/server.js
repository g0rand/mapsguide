import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import path from 'path';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize database
const dbPath = path.join(__dirname, '..', 'mapsguide.db');
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('journal_mode = WAL');

// Initialize database tables
function initializeDatabase() {
  const createTableSQL = `
    CREATE TABLE IF NOT EXISTS places (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      what_to_visit TEXT,
      why_interesting TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `;

  const createIndexSQL = `
    CREATE INDEX IF NOT EXISTS idx_places_location ON places(latitude, longitude);
  `;

  db.exec(createTableSQL);
  db.exec(createIndexSQL);

  // Check if we need to seed data
  const countStmt = db.prepare('SELECT COUNT(*) as count FROM places');
  const { count } = countStmt.get();

  if (count === 0) {
    seedPlaces();
  }
}

function seedPlaces() {
  const places = [
    {
      name: 'Red Square',
      description: 'Historic square in Moscow center',
      category: 'Historic Site',
      latitude: 55.7539,
      longitude: 37.6208,
      what_to_visit: "Saint Basil's Cathedral, Lenin Mausoleum, Kremlin Wall",
      why_interesting: 'One of the most iconic squares in the world with unique architecture'
    },
    {
      name: "Saint Basil's Cathedral",
      description: 'Iconic cathedral with distinctive colorful onion domes',
      category: 'Religious',
      latitude: 55.7527,
      longitude: 37.6233,
      what_to_visit: 'Interior chambers, exhibitions',
      why_interesting: 'Unique architectural style, UNESCO World Heritage site'
    },
    {
      name: 'Moscow Kremlin',
      description: 'Historic fortified complex',
      category: 'Historic Site',
      latitude: 55.7485,
      longitude: 37.6172,
      what_to_visit: 'Cathedrals, palaces, armory',
      why_interesting: 'Center of Russian power, 5 centuries of history'
    },
    {
      name: 'Tretyakov Gallery',
      description: 'Major art museum',
      category: 'Museum',
      latitude: 55.7425,
      longitude: 37.6196,
      what_to_visit: 'Russian art collection from 11th century to present',
      why_interesting: "World's largest collection of Russian art"
    },
    {
      name: 'Pushkin State Museum',
      description: 'Fine arts museum',
      category: 'Museum',
      latitude: 55.7425,
      longitude: 37.6062,
      what_to_visit: 'European art, Egyptian antiquities, contemporary exhibitions',
      why_interesting: 'One of the finest art museums in Russia'
    },
    {
      name: 'Moscow State University',
      description: 'Main campus with observation deck',
      category: 'Educational',
      latitude: 55.7386,
      longitude: 37.5295,
      what_to_visit: 'Observation deck, campus tour',
      why_interesting: 'Panoramic view of Moscow, Stalinist architecture'
    },
    {
      name: 'Bolshoi Theatre',
      description: 'Famous opera and ballet theatre',
      category: 'Entertainment',
      latitude: 55.7555,
      longitude: 37.6201,
      what_to_visit: 'Ballet and opera performances',
      why_interesting: 'World-renowned performances and historic venue'
    },
    {
      name: 'GUM Department Store',
      description: 'Historic shopping arcade',
      category: 'Shopping',
      latitude: 55.7542,
      longitude: 37.6221,
      what_to_visit: 'Shopping, dining, exhibitions',
      why_interesting: 'Beautiful Soviet-era architecture with modern retail'
    },
    {
      name: 'Victory Park',
      description: 'Major war memorial park',
      category: 'Park',
      latitude: 55.7353,
      longitude: 37.5031,
      what_to_visit: 'WWII museum, monument, gardens',
      why_interesting: 'Peaceful memorial space with panoramic city views'
    },
    {
      name: 'Gorky Park',
      description: 'Popular public park',
      category: 'Park',
      latitude: 55.7317,
      longitude: 37.5975,
      what_to_visit: 'Walking paths, cafes, seasonal activities',
      why_interesting: 'Green space with cultural events and attractions'
    },
    {
      name: 'Christ the Savior Cathedral',
      description: 'Largest Orthodox cathedral',
      category: 'Religious',
      latitude: 55.7436,
      longitude: 37.5959,
      what_to_visit: 'Interior decoration, viewing gallery',
      why_interesting: 'Magnificent white marble cathedral overlooking Moscow river'
    },
    {
      name: 'Patriarchal Ponds',
      description: 'Scenic urban pond',
      category: 'Park',
      latitude: 55.7629,
      longitude: 37.5952,
      what_to_visit: 'Walking around the pond, benches, street cafes',
      why_interesting: 'Quiet oasis in the city, literary significance'
    },
    {
      name: 'Izmailovo Kremlin',
      description: 'Reconstructed wooden kremlin',
      category: 'Historic Site',
      latitude: 55.7944,
      longitude: 37.7767,
      what_to_visit: 'Museum exhibits, artisan shops, churches',
      why_interesting: 'Unique wooden architecture and craft market'
    },
    {
      name: 'Armoury Chamber',
      description: 'Museum of Kremlin treasures',
      category: 'Museum',
      latitude: 55.7476,
      longitude: 37.6151,
      what_to_visit: 'Royal regalia, weapons, carriages, jewelry',
      why_interesting: 'Priceless collection of Russian imperial artifacts'
    },
    {
      name: 'Novodevichy Convent',
      description: "Historic women's convent",
      category: 'Religious',
      latitude: 55.7353,
      longitude: 37.5535,
      what_to_visit: 'Convent buildings, cemetery, museum',
      why_interesting: 'Elegant white walls, 16th century fortified monastery'
    }
  ];

  const stmt = db.prepare(`
    INSERT INTO places (name, description, category, latitude, longitude, what_to_visit, why_interesting)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const insertMany = db.transaction((places) => {
    for (const place of places) {
      stmt.run(
        place.name,
        place.description,
        place.category,
        place.latitude,
        place.longitude,
        place.what_to_visit,
        place.why_interesting
      );
    }
  });

  insertMany(places);
}

// Helper function to calculate distance using Haversine formula
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in kilometers
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Routes
app.get('/api/places', (req, res) => {
  try {
    const { lat, lng, radius_km } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({
        error: 'Missing latitude and longitude parameters'
      });
    }

    const latitude = parseFloat(lat);
    const longitude = parseFloat(lng);
    const radius = parseFloat(radius_km) || 10;

    const stmt = db.prepare('SELECT * FROM places');
    const allPlaces = stmt.all();

    // Filter places by distance
    const placesWithDistance = allPlaces
      .map((place) => ({
        ...place,
        distance_km: calculateDistance(latitude, longitude, place.latitude, place.longitude)
      }))
      .filter((place) => place.distance_km <= radius)
      .sort((a, b) => a.distance_km - b.distance_km);

    res.json({
      places: placesWithDistance,
      total: placesWithDistance.length
    });
  } catch (error) {
    console.error('Error in /api/places:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/places/:id', (req, res) => {
  try {
    const { id } = req.params;

    const stmt = db.prepare('SELECT * FROM places WHERE id = ?');
    const place = stmt.get(id);

    if (!place) {
      return res.status(404).json({ error: 'Place not found' });
    }

    res.json(place);
  } catch (error) {
    console.error('Error in /api/places/:id:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

// Initialize and start
initializeDatabase();

app.listen(PORT, () => {
  console.log(`Server running on http://127.0.0.1:${PORT}`);
  console.log(`Database: ${dbPath}`);
});
