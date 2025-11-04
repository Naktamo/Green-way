const db = require('../config/db');
const bcrypt = require('bcrypt');
require('dotenv').config();

exports.authregister = async (name, email, password) => {
  try {
    const user = await new Promise((resolve, reject) => {
      db.get('SELECT id FROM usuarios WHERE email = ?', [email], (err, row) => {
        if (err) reject(err);
        resolve(!!row);
      });
    });

    if (user) {
      throw new Error('E-mail já cadastrado');
    }

    const senhaCriptografada = await bcrypt.hash(password, 10);

    const stmt = db.prepare(`
      INSERT INTO usuarios (nome, email, senha) VALUES (?, ?, ?)
    `);

  const result = stmt.run(name, email, senhaCriptografada);
  return { id: result.id };
  } catch (error) {
    throw error;
  }
};