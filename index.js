require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const authRoutes = require('./src/routes/auth.routes');
const mapRoutes = require('./src/routes/map.routes');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const db = require('./src/config/db');

const app = express();
const port = process.env.PORT;

app.use(express.static(path.join(__dirname, 'public')));

// Configuração do banco de dados
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    senha TEXT NOT NULL
  )`);
  
  db.run(`CREATE TABLE IF NOT EXISTS destinos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS rotas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    origem_lat REAL NOT NULL,
    origem_lng REAL NOT NULL,
    destino_id REAL NOT NULL,
    transporte TEXT NOT NULL
    )`);
});

// Middlewares
app.use(cors());
app.use(helmet());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100
});
app.use(limiter);

// Rotas
app.use('/api/auth', authRoutes);
app.use('/api/mapa', mapRoutes);

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'))
});
// Rota de health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'healthy' });
});

// Inicialização do servidor
app.listen(port, () => {
  console.log(`Servidor rodando em http://localhost:${port}`);
});

// Tratamento de erros global
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Erro interno do servidor' });
});

module.exports = app;