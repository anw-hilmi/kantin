import dotenv from "dotenv";
import pg from "pg";

dotenv.config();

if (!process.env.DATABASE_URL) {
  console.error("Error: DATABASE_URL tidak ditemukan di file .env");
  process.exit(1);
}

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

const runMigration = async () => {
  let client;
  try {
    client = await pool.connect();
    await client.query("BEGIN");

    await client.query(`
      CREATE TABLE IF NOT EXISTS kantin_transactions (
        id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
        tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
        barang VARCHAR(100) NOT NULL,
        jenis VARCHAR(10) NOT NULL CHECK (jenis IN ('masuk', 'keluar')),
        nilai BIGINT NOT NULL CHECK (nilai > 0),
        keterangan TEXT,
        deleted_at TIMESTAMPTZ DEFAULT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_kantin_deleted_at 
      ON kantin_transactions(deleted_at);
    `);

    await client.query("COMMIT");
    console.log("Migrasi database berhasil dijalankan.");
  } catch (err) {
    if (client) await client.query("ROLLBACK");
    console.error("Migrasi database gagal:", err.message);
    process.exitCode = 1;
  } finally {
    if (client) client.release();
    await pool.end();
  }
};

runMigration();
