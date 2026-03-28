import mysql from 'mysql2/promise';

export const db = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'dss_ski',
  waitForConnections: true,
  connectionLimit: 10,
});

export async function initDb() {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS criteria (
      id          VARCHAR(50)  PRIMARY KEY,
      name        VARCHAR(100) NOT NULL,
      type        ENUM('maximize','minimize') NOT NULL,
      weight      FLOAT        NOT NULL,
      unit        VARCHAR(20)  NOT NULL,
      description TEXT
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS alternatives (
      id          VARCHAR(50)  PRIMARY KEY,
      name        VARCHAR(100) NOT NULL,
      description TEXT
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS alternative_values (
      alternative_id VARCHAR(50) NOT NULL,
      criterion_id   VARCHAR(50) NOT NULL,
      value          FLOAT       NOT NULL,
      PRIMARY KEY (alternative_id, criterion_id)
    )
  `);
}
