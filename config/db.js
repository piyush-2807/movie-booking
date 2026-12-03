const {Pool} = require("pg");
require("dotenv").config();

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
        rejectUnauthorized: false
    }
});

const connectDB = async ()=>{
    await pool.query("SELECT 1");
    console.log("Neon PostgreSQL connected successfully");
};

module.exports = { pool, connectDB };