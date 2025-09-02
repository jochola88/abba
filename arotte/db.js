// db.js
require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool(); // automatically uses values from process.env

module.exports = pool;