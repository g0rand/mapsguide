import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Data file path
const dataFilePath = path.join(__dirname, '..', 'places.json');

// Initialize places data
function initializeData() {
  const defaultPlaces = [
    {
      id: 1,
      name: 'Red Square',
      description: 'Historic square in Moscow center',
      category: 'Historic Site',
      latitude: 55.7539,
      longitude: 37.6208,
      what_to_visit: "Saint Basil's Cathedral, Lenin Mausoleum, Kremlin Wall",
      why_interesting: 'One of the most iconic squares in the world with unique architecture'
    },
    {
      id: 2,
      name: "Saint Basil's Cathedral",
      description: 'Iconic cathedral with distinctive colorful onion domes',
      category: 'Religious',
      latitude: 55.7527,
      longitude: 37.6233,
      what_to_visit: 'Interior chambers, exhibitions',
      why_interesting: 'Unique architectural style, UNESCO World Heritage site'
    },
    {
      id: 3,
      name: 'Moscow Kremlin',
      description: 'Historic fortified complex',
      category: 'Historic Site',
      latitude: 55.7485,
      longitude: 37.6172,
      what_to_visit: 'Cathedrals, palaces, armory',
      why_interesting: 'Center of Russian power, 5 centuries of history'
    },
    {
      id: 4,
      name: 'Tretyakov Gallery',
      description: 'Major art museum',
      category: 'Museum',
      latitude: 55.7425,
      longitude: 37.6196,
      what_to_visit: 'Russian art collection from 11th century to present',
      why_interesting: "World's largest collection of Russian art"
    },
    {
      id: 5,
      name: 'Pushkin State Museum',
      description: 'Fine arts museum',
      category: 'Museum',
      latitude: 55.7425,
      longitude: 37.6062,
      what_to_visit: 'European art, Egyptian antiquities, contemporary exhibitions',
      why_interesting: 'One of the finest art museums in Russia'
    },
    {
      id: 6,
      name: 'Moscow State University',
      description: 'Main campus with observation deck',
      category: 'Educational',
      latitude: 55.7386,
      longitude: 37.5295,
      what_to_visit: 'Observation deck, campus tour',
      why_interesting: 'Panoramic view of Moscow, Stalinist architecture'
    },
    {
      id: 7,
      name: 'Bolshoi Theatre',
      description: 'Famous opera and ballet theatre',
      category: 'Entertainment',
      latitude: 55.7555,
      longitude: 37.6201,
      what_to_visit: 'Ballet and opera performances',
      why_interesting: 'World-renowned performances and historic venue'
    },
    {
      id: 8,
      name: 'GUM Department Store',
      description: 'Historic shopping arcade',
      category: 'Shopping',
      latitude: 55.7542,
      longitude: 37.6221,
      what_to_visit: 'Shopping, dining, exhibitions',
      why_interesting: 'Beautiful Soviet-era architecture with modern retail'
    },
    {
      id: 9,
      name: 'Victory Park',
      description: 'Major war memorial park',
      category: 'Park',
      latitude: 55.7353,
      longitude: 37.5031,
      what_to_visit: 'WWII museum, monument, gardens',
      why_interesting: 'Peaceful memorial space with panoramic city views'
    },
    {
      id: 10,
      name: 'Gorky Park',
      description: 'Popular public park',
      category: 'Park',
      latitude: 55.7317,
      longitude: 37.5975,
      what_to_visit: 'Walking paths, cafes, seasonal activities',
      why_interesting: 'Green space with cultural events and attractions'
    },
    {
      id: 11,
      name: 'Christ the Savior Cathedral',
      description: 'Largest Orthodox cathedral',
      category: 'Religious',
      latitude: 55.7436,
      longitude: 37.5959,
      what_to_visit: 'Interior decoration, viewing gallery',
      why_interesting: 'Magnificent white marble cathedral overlooking Moscow river'
    },
    {
      id: 12,
      name: 'Patriarchal Ponds',
      description: 'Scenic urban pond',
      category: 'Park',
      latitude: 55.7629,
      longitude: 37.5952,
      what_to_visit: 'Walking around the pond, benches, street cafes',
      why_interesting: 'Quiet oasis in the city, literary significance'
    },
    {
      id: 13,
      name: 'Izmailovo Kremlin',
      description: 'Reconstructed wooden kremlin',
      category: 'Historic Site',
      latitude: 55.7944,
      longitude: 37.7767,
      what_to_visit: 'Museum exhibits, artisan shops, churches',
      why_interesting: 'Unique wooden architecture and craft market'
    },
    {
      id: 14,
      name: 'Armoury Chamber',
      description: 'Museum of Kremlin treasures',
      category: 'Museum',
      latitude: 55.7476,
      longitude: 37.6151,
      what_to_visit: 'Royal regalia, weapons, carriages, jewelry',
      why_interesting: 'Priceless collection of Russian imperial artifacts'
    },
    {
      id: 15,
      name: 'Novodevichy Convent',
      description: "Historic women's convent",
      category: 'Religious',
      latitude: 55.7353,
      longitude: 37.5535,
      what_to_visit: 'Convent buildings, cemetery, museum',
      why_interesting: 'Elegant white walls, 16th century fortified monastery'
    }
  ];

  if (!fs.existsSync(dataFilePath)) {
    fs.writeFileSync(dataFilePath, JSON.stringify(defaultPlaces, null, 2));
    console.log(`Created places database at ${dataFilePath}`);
  }
}

function getPlaces() {
  try {
    const data = fs.readFileSync(dataFilePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading places:', error);
    return [];
  }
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

    const allPlaces = getPlaces();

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
    const placeId = parseInt(id);

    const places = getPlaces();
    const place = places.find((p) => p.id === placeId);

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
initializeData();

app.listen(PORT, () => {
  console.log(`Server running on http://127.0.0.1:${PORT}`);
  console.log(`Database: ${dataFilePath}`);
});

