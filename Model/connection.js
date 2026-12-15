const mysql = require("mysql2/promise");

let connection;

async function query(sql, values = []) {
    if (!connection) {
        connection = await mysql.createConnection({
            host: process.env.MYSQL_HOST,
            user: process.env.MYSQL_USER,
            password: process.env.MYSQL_PASSWORD,
            database: process.env.MYSQL_DATABASE
        });
    }

    const [results] = await connection.execute(sql, values);
    return results;
}

async function closeConnection() {
    if (connection) {
        await connection.end();
        connection = null;
    }
}

module.exports = { query, closeConnection };
