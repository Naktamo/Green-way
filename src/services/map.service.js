const axios = require('axios');
const db = require('../config/db');
require('dotenv').config();

exports.calculateRoute = async (userId, localizacao, destino, transporte) => {
  try {
    const validDestination = await validateDestination(destino);
    if (!validDestination) throw new Error('Destino inválido');

    const profile = getORSProfile(transporte);
    const orsRoute = await getORSRoute(localizacao, destino, profile);
    const mbCongestion = await getMapboxCongestion(orsRoute.geometry);

    await saveRoute(userId, localizacao, destino, transporte);
    
    return {
      ...orsRoute,
      congestion: mbCongestion.congestion
    };
  } catch (error) {
    throw error;
  }
};

function getORSProfile(transporte) {
  const profiles = {
    driving: 'driving-car',
    walking: 'foot-walking',
    bicycling: 'cycling-regular',
    transit: 'driving-car'
  };
  return profiles[transporte] || 'driving-car';
}

async function getORSRoute(origin, destination, profile) {
  const response = await axios.post(
    `https://api.openrouteservice.org/v2/directions/${profile}/geojson`,
    {
      coordinates: [
        [origin.longitude, origin.latitude],
        [destination.longitude, destination.latitude]
      ],
      instructions: false
    },
    {
      headers: {
        Authorization: process.env.ORS_API_KEY,
        'Content-Type': 'application/json'
      }
    }
  );
  return response.data;
}

async function getMapboxCongestion(geometry) {
  const coords = geometry.coordinates.map(c => `${c[0]},${c[1]}`).join(';');
  const response = await axios.get(
    `https://api.mapbox.com/directions/v5/mapbox/driving-traffic/${coords}`,
    {
      params: {
        access_token: process.env.MAPBOX_API_KEY,
        annotations: 'congestion'
      }
    }
  );
  return response.data;
}

async function validateDestination(destino) {
  return !!destino;
}

async function validateDestination1(destino) {
  return new Promise((resolve, reject) => {
    db.get('SELECT * FROM destinos WHERE id = ?', [destino.idDestino], (err, row) => {
      if (err) reject(err);
      else resolve(!!row);
    });
  });
}

async function saveRoute(userId, localizacao, destino, transporte) {
  return new Promise((resolve, reject) => {
    db.run(
      'INSERT INTO rotas (id, origem_lat, origem_lng, destino_id, transporte) VALUES (?, ?, ?, ?, ?)',
      [userId, localizacao.latitude, localizacao.longitude, destino.idDestino, transporte],
      function(err) {
        if (err) reject(err);
        else resolve(this.lastID);
      }
    );
  });
}