// backend/config/db.js
const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

const connection = mysql.createPool({


    host:"localhost",
  user:"root",
  password: "root",
  database:"vansham",


  port: process.env.DB_PORT || 3306,
  charset: 'utf8mb4'
});

module.exports = connection;
