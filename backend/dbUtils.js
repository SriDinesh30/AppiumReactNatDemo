// backend/dbUtils.js
require('dotenv').config({path: require('path').resolve(__dirname, '../.env')});
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 5,
  queueLimit: 0,
});

async function ensureUsersTable() {
  const sql = `
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      first_name VARCHAR(100) NOT NULL,
      last_name  VARCHAR(100) NOT NULL,
      email      VARCHAR(255) NOT NULL UNIQUE,
      password   VARCHAR(255) NOT NULL,
      mobile_number VARCHAR(50) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `;
  const conn = await pool.getConnection();
  try {
    await conn.query(sql);
  } finally {
    conn.release();
  }
}

async function createUser({
  first_name,
  last_name,
  email,
  password,
  mobile_number,
}) {
  const sql = `
    INSERT INTO users (first_name, last_name, email, password, mobile_number)
    VALUES (?, ?, ?, ?, ?)
  `;
  const conn = await pool.getConnection();
  try {
    await conn.execute(sql, [
      first_name,
      last_name,
      email,
      password,
      mobile_number,
    ]);
  } finally {
    conn.release();
  }
}

async function getUserByEmail(email) {
  const sql =
    'SELECT id, first_name, last_name, email, password, mobile_number, created_at FROM users WHERE email = ? LIMIT 1';
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(sql, [email]);
    return rows[0] || null;
  } finally {
    conn.release();
  }
}

module.exports = {
  ensureUsersTable,
  createUser,
  getUserByEmail,
  // (export pool if you ever need raw access)
  pool,
};
