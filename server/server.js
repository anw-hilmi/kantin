import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import pg from "pg";
import { transactionSchema, idSchema } from "./schema.js";

dotenv.config();
const app = express();

app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);
app.use(express.json());

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

const validateId = (req, res, next) => {
  const { error } = idSchema.validate(req.params.id);
  if (error)
    return res.status(400).json({ message: "ID transaksi tidak valid" });
  next();
};

// Route utama (Health Check)
app.get("/", (req, res) => {
  res.json({ status: "OK", message: "API Kas Kantin berjalan lancar" });
});

// 1. Ambil data aktif (Dashboard & Riwayat)
app.get("/api/transactions", async (req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT * FROM kantin_transactions WHERE deleted_at IS NULL ORDER BY tanggal DESC, created_at DESC",
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 2. Ambil history penghapusan (Soft Deleted)
app.get("/api/transactions/trash", async (req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT * FROM kantin_transactions WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC",
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 3. Tambah transaksi baru
app.post("/api/transactions", async (req, res) => {
  const { error, value } = transactionSchema.validate(req.body);
  if (error) return res.status(400).json({ message: error.details[0].message });

  try {
    const { tanggal, barang, jenis, nilai, keterangan } = value;
    const { rows } = await pool.query(
      `INSERT INTO kantin_transactions (tanggal, barang, jenis, nilai, keterangan)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [tanggal, barang, jenis, String(nilai), keterangan || "-"],
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 4. Update / Edit Transaksi
app.put("/api/transactions/:id", validateId, async (req, res) => {
  const { error, value } = transactionSchema.validate(req.body);
  if (error) return res.status(400).json({ message: error.details[0].message });

  try {
    const { tanggal, barang, jenis, nilai, keterangan } = value;
    const { rows, rowCount } = await pool.query(
      `UPDATE kantin_transactions 
       SET tanggal = $1, barang = $2, jenis = $3, nilai = $4, keterangan = $5
       WHERE id = $6 AND deleted_at IS NULL RETURNING *`,
      [tanggal, barang, jenis, String(nilai), keterangan || "-", req.params.id],
    );
    if (!rowCount)
      return res.status(404).json({ message: "Data tidak ditemukan" });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 5. Soft Delete (Pindah ke History Penghapusan)
app.delete("/api/transactions/:id", validateId, async (req, res) => {
  try {
    const { rowCount } = await pool.query(
      "UPDATE kantin_transactions SET deleted_at = NOW() WHERE id = $1 AND deleted_at IS NULL",
      [req.params.id],
    );
    if (!rowCount)
      return res.status(404).json({ message: "Data tidak ditemukan" });
    res.json({ message: "Dipindahkan ke history penghapusan" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 6. Pulihkan data (Restore)
app.patch("/api/transactions/:id/restore", validateId, async (req, res) => {
  try {
    const { rowCount } = await pool.query(
      "UPDATE kantin_transactions SET deleted_at = NULL WHERE id = $1 AND deleted_at IS NOT NULL",
      [req.params.id],
    );
    if (!rowCount)
      return res.status(404).json({ message: "Data tidak ditemukan" });
    res.json({ message: "Data dipulihkan" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 7. Hapus Permanen
app.delete("/api/transactions/:id/permanent", validateId, async (req, res) => {
  try {
    const { rowCount } = await pool.query(
      "DELETE FROM kantin_transactions WHERE id = $1",
      [req.params.id],
    );
    if (!rowCount)
      return res.status(404).json({ message: "Data tidak ditemukan" });
    res.json({ message: "Data dihapus permanen" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

if (process.env.NODE_ENV !== "production") {
  const PORT = process.env.PORT || 5001;
  app.listen(PORT, () => console.log(`Server berjalan di port ${PORT}`));
}

export default app;
