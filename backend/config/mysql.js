
const mysql = require("mysql2/promise");

const pool = mysql.createPool({
    host: "localhost",
    port: 3306,
    user: "root",
    password: "adsu6213",
    database: "securewatch",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

async function connectMySQL() {
    try {
        const connection = await pool.getConnection();

        console.log("MySQL Connected Successfully!");
        console.log("Database: securewatch");

        connection.release();
    } catch (error) {
        console.error("MySQL Connection Failed:", error.message);
        throw error;
    }
}

module.exports = {
    pool: pool,
    connectMySQL: connectMySQL
};
