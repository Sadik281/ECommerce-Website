const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  // Required for local MySQL 8 caching_sha2_password without TLS (use ssl in production)
  allowPublicKeyRetrieval: true,
  waitForConnections: true,
  connectionLimit: 10,
});

module.exports = pool;