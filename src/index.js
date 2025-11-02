const express = require('express');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const path = require('path');
const axios = require('axios');
const config = require('./config');
const Post = require('./models/post');

const app = express();
const port = 3000;

app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '../public')));

mongoose.connect('mongodb://localhost:27017/travel_india', { useNewUrlParser: true, useUnifiedTopology: true });

const db = mongoose.connection;
db.on('error', console.error.bind(console, 'connection error:'));
db.once('open', function() {
  console.log("Connected to MongoDB");
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// --- MOCK DATA ---
const useMockData = config.openTripMapApiKey === 'YOUR_OPENTRIPMAP_API_KEY';

const mockPlaceData = (placeName) => ({
    name: placeName,
    wikipedia_extracts: { text: `This is a mock description for ${placeName}.` },
    rate: 9,
    opening_hours: "06:00-18:30",
    fee: true,
    point: { lat: 27.1751, lon: 78.0421 },
    nearby_attractions: ["Agra Fort", "Mehtab Bagh", "Itimad-ud-Daulah's Tomb"],
    restaurants: ["Pinch of Spice", "Esphahan", "The Mughal Room"],
    hotels: ["Trident Agra", "The Oberoi Amarvilas", "ITC Mughal"],
    website: "https://www.tajmahal.gov.in/"
});

const mockImagesData = {
    results: Array(9).fill({ urls: { small: "https://via.placeholder.com/150" } })
};

const mockWeatherData = (placeName) => ({
    name: placeName,
    weather: [{ description: "clear sky" }],
    main: { temp: 304.15, feels_like: 303.15 } // Kelvin
});
// --- END MOCK DATA ---

// OpenTripMap API endpoint
app.get('/api/place', async (req, res) => {
  const { q } = req.query;
  if (useMockData) {
    return res.json(mockPlaceData(q));
  }

  if (!q) {
    return res.status(400).json({ error: 'Place name is required' });
  }

  try {
    const geonameResponse = await axios.get(`https://api.opentripmap.com/0.1/en/places/geoname?name=${q}&apikey=${config.openTripMapApiKey}`);

    if (geonameResponse.data && geonameResponse.data.xid) {
      const xid = geonameResponse.data.xid;
      const placeDetailsResponse = await axios.get(`https://api.opentripmap.com/0.1/en/places/xid/${xid}?apikey=${config.openTripMapApiKey}`);
      res.json(placeDetailsResponse.data);
    } else {
      res.status(404).json({ error: 'Place not found' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch place data' });
  }
});

// Unsplash API endpoint
app.get('/api/images', async (req, res) => {
  if (useMockData) {
    return res.json(mockImagesData);
  }

  const { q } = req.query;
  if (!q) {
    return res.status(400).json({ error: 'Query is required' });
  }

  try {
    const response = await axios.get(`https://api.unsplash.com/search/photos?query=${q}&client_id=${config.unsplashApiKey}`);
    res.json(response.data);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch images' });
  }
});

// OpenWeatherMap API endpoint
app.get('/api/weather', async (req, res) => {
    const { lat, lon } = req.query;
  if (useMockData) {
    return res.json(mockWeatherData("Mock Location"));
  }

  if (!lat || !lon) {
    return res.status(400).json({ error: 'Latitude and longitude are required' });
  }

  try {
    const response = await axios.get(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${config.openWeatherMapApiKey}`);
    res.json(response.data);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch weather data' });
  }
});

// Blog/Review API endpoints
app.post('/api/posts', async (req, res) => {
    const { placeName, author, content } = req.body;
    const newPost = new Post({ placeName, author, content });
    try {
        const savedPost = await newPost.save();
        res.status(201).json(savedPost);
    } catch (error) {
        res.status(400).json({ error: 'Failed to save post' });
    }
});

app.get('/api/posts/:placeName', async (req, res) => {
    try {
        const posts = await Post.find({ placeName: req.params.placeName });
        res.json(posts);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch posts' });
    }
});


app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
