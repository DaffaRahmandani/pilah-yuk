import "dotenv/config";
import express from "express";
import cors from "cors";
import pkg from "pg";
import { randomBytes, scrypt as scryptCallback, timingSafeEqual, createHmac } from "node:crypto";
import { promisify } from "node:util";

const { Pool } = pkg;
const app = express();
const scrypt = promisify(scryptCallback);
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET || JWT_SECRET.length < 32) {
  console.error("JWT_SECRET wajib diisi dengan nilai acak minimal 32 karakter.");
  process.exit(1);
}
function signToken(user) {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(JSON.stringify({ sub: String(user.id), email: user.email, role: user.role, iat: now, exp: now + 28800 })).toString("base64url");
  const data = `${header}.${payload}`;
  return `${data}.${createHmac("sha256", JWT_SECRET).update(data).digest("base64url")}`;
}
function verifyToken(token) {
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("Token tidak valid");
  const data = `${parts[0]}.${parts[1]}`;
  const expected = createHmac("sha256", JWT_SECRET).update(data).digest();
  const actual = Buffer.from(parts[2], "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) throw new Error("Token tidak valid");
  const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
  if (!payload.exp || payload.exp < Math.floor(Date.now()/1000)) throw new Error("Token kedaluwarsa");
  return payload;
}
async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${Buffer.from(hash).toString("hex")}`;
}
async function verifyPassword(password, stored) {
  const [algorithm, saltHex, hashHex] = String(stored || "").split("$");
  if (algorithm !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = Buffer.from(await scrypt(password, Buffer.from(saltHex, "hex"), expected.length));
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    if (!header.startsWith("Bearer ")) return res.status(401).json({ error: "Silakan login terlebih dahulu." });
    req.auth = verifyToken(header.slice(7));
    next();
  } catch {
    return res.status(401).json({ error: "Sesi tidak valid atau sudah kedaluwarsa. Silakan login kembali." });
  }
}

app.use(cors());
app.use(express.json());

// Konfigurasi Koneksi PostgreSQL (Supabase / Lokal)
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

// Test Koneksi Database saat server menyala
pool.connect((err, client, release) => {
  if (err) {
    return console.error('⚠️ Gagal terhubung ke Database PostgreSQL:', err.stack);
  }
  console.log('✅ Berhasil terhubung ke Database PostgreSQL!');
  release();
});

// ================= AUTENTIKASI CUSTOM =================
app.post("/api/auth/register", async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    const role = String(req.body.role || "guru").toLowerCase();
    if (name.length < 2 || name.length > 100) return res.status(400).json({ error: "Nama harus terdiri dari 2–100 karakter." });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return res.status(400).json({ error: "Format email tidak valid." });
    if (password.length < 8 || password.length > 128) return res.status(400).json({ error: "Kata sandi harus 8–128 karakter." });
    if (!["guru", "petugas"].includes(role)) return res.status(400).json({ error: "Role pendaftaran tidak diizinkan." });
    const passwordHash = await hashPassword(password);
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role, created_at`,
      [name, email, passwordHash, role]
    );
    const user = result.rows[0];
    return res.status(201).json({ message: "Akun berhasil dibuat.", token: signToken(user), user });
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ error: "Email sudah terdaftar." });
    console.error("Register error:", error);
    return res.status(500).json({ error: "Gagal membuat akun." });
  }
});
app.post("/api/auth/login", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    if (!email || !password) return res.status(400).json({ error: "Email dan kata sandi wajib diisi." });
    const result = await pool.query("SELECT id, name, email, password_hash, role FROM users WHERE lower(email) = $1 LIMIT 1", [email]);
    const user = result.rows[0];
    if (!user || !(await verifyPassword(password, user.password_hash))) return res.status(401).json({ error: "Email atau kata sandi salah." });
    const safeUser = { id: user.id, name: user.name, email: user.email, role: user.role };
    return res.json({ message: "Login berhasil.", token: signToken(safeUser), user: safeUser });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ error: "Terjadi kesalahan saat login." });
  }
});
app.get("/api/auth/me", requireAuth, async (req, res) => {
  try {
    const result = await pool.query("SELECT id, name, email, role FROM users WHERE id = $1 LIMIT 1", [req.auth.sub]);
    if (!result.rows[0]) return res.status(401).json({ error: "Akun tidak ditemukan." });
    return res.json({ user: result.rows[0] });
  } catch (error) {
    console.error("Auth profile error:", error);
    return res.status(500).json({ error: "Gagal memuat profil." });
  }
});

// ================= API ENDPOINTS TPS (CRUD) =================

// 1. Ambil Semua Data Titik TPS
app.get('/api/tps', requireAuth, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM tps_locations ORDER BY id ASC');
    res.json(result.rows);
  } catch (err) {
    console.error("Database error:", err);
    res.status(500).json({ error: 'Gagal mengambil data TPS.' });
  }
});

// 2. Tambah Titik TPS Baru (Role Petugas)
app.post('/api/tps', requireAuth, async (req, res) => {
  const { name, floor, building, description, types, percentage, status } = req.body;
  try {
    const query = `
      INSERT INTO tps_locations (name, floor, building, description, types, percentage, status, updated_at) 
      VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP) RETURNING *;
    `;
    const values = [name, floor, building, description, types || 'Organik & Anorganik', percentage || 15, status || 'Tersedia'];
    const result = await pool.query(query, values);
    res.status(201).json({ message: 'Titik TPS berhasil ditambahkan', data: result.rows[0] });
  } catch (err) {
    console.error("Database error:", err);
    res.status(500).json({ error: 'Gagal menambahkan titik TPS.' });
  }
});

// 3. Update Titik TPS & Kapasitas
app.put('/api/tps/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  const { name, floor, building, description, percentage, status } = req.body;
  try {
    const query = `
      UPDATE tps_locations 
      SET name = $1, floor = $2, building = $3, description = $4, percentage = $5, status = $6, updated_at = CURRENT_TIMESTAMP
      WHERE id = $7 RETURNING *;
    `;
    const values = [name, floor, building, description, percentage, status, id];
    const result = await pool.query(query, values);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Titik TPS tidak ditemukan.' });
    }
    res.json({ message: 'Titik TPS berhasil diperbarui', data: result.rows[0] });
  } catch (err) {
    console.error("Database error:", err);
    res.status(500).json({ error: 'Gagal memperbarui data TPS.' });
  }
});

// 4. Hapus Titik TPS
app.delete('/api/tps/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('DELETE FROM tps_locations WHERE id = $1 RETURNING *;', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Titik TPS tidak ditemukan.' });
    }
    res.json({ message: 'Titik TPS berhasil dihapus' });
  } catch (err) {
    console.error("Database error:", err);
    res.status(500).json({ error: 'Gagal menghapus titik TPS.' });
  }
});

// ================= HEALTH CHECK =================
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "PILAHYUK backend", aiConfigured: Boolean(process.env.GROQ_API_KEY) });
});

// ================= RIWAYAT CHAT PER AKUN =================

// Semua endpoint chat wajib memakai JWT. user_id selalu diambil dari token,
// bukan dari body request, agar pengguna tidak bisa mengakses chat akun lain.
app.get("/api/chat/rooms", requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, title, created_at, updated_at
       FROM chat_rooms
       WHERE user_id = $1
       ORDER BY updated_at DESC, created_at DESC`,
      [req.auth.sub]
    );
    return res.json({ rooms: result.rows });
  } catch (error) {
    console.error("Load chat rooms error:", error);
    return res.status(500).json({ error: "Gagal mengambil daftar percakapan." });
  }
});

app.post("/api/chat/rooms", requireAuth, async (req, res) => {
  try {
    const title = String(req.body?.title || "Percakapan baru").trim().slice(0, 100) || "Percakapan baru";
    const result = await pool.query(
      `INSERT INTO chat_rooms (user_id, title)
       VALUES ($1, $2)
       RETURNING id, title, created_at, updated_at`,
      [req.auth.sub, title]
    );
    return res.status(201).json({ room: result.rows[0] });
  } catch (error) {
    console.error("Create chat room error:", error);
    return res.status(500).json({ error: "Gagal membuat percakapan baru." });
  }
});

app.get("/api/chat/rooms/:roomId/messages", requireAuth, async (req, res) => {
  try {
    const roomResult = await pool.query(
      "SELECT id FROM chat_rooms WHERE id = $1 AND user_id = $2 LIMIT 1",
      [req.params.roomId, req.auth.sub]
    );
    if (!roomResult.rows.length) {
      return res.status(404).json({ error: "Percakapan tidak ditemukan." });
    }

    const result = await pool.query(
      `SELECT id, role, content, created_at
       FROM chat_messages
       WHERE room_id = $1
       ORDER BY created_at ASC`,
      [req.params.roomId]
    );
    return res.json({
      messages: result.rows.map((row) => ({
        id: row.id,
        sender: row.role === "assistant" ? "ai" : "user",
        text: row.content,
        time: new Date(row.created_at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
      }))
    });
  } catch (error) {
    console.error("Load chat messages error:", error);
    return res.status(500).json({ error: "Gagal memuat isi percakapan." });
  }
});

app.delete("/api/chat/rooms/:roomId", requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      "DELETE FROM chat_rooms WHERE id = $1 AND user_id = $2 RETURNING id",
      [req.params.roomId, req.auth.sub]
    );
    if (!result.rows.length) {
      return res.status(404).json({ error: "Percakapan tidak ditemukan." });
    }
    return res.json({ message: "Percakapan berhasil dihapus." });
  } catch (error) {
    console.error("Delete chat room error:", error);
    return res.status(500).json({ error: "Gagal menghapus percakapan." });
  }
});

// ================= API CHAT GROQ AI =================
app.post("/api/chat", requireAuth, async (req, res) => {
  let roomId;
  try {
    const { message } = req.body || {};
    roomId = String(req.body?.roomId || "");

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "Pertanyaan tidak boleh kosong." });
    }
    if (!roomId) {
      return res.status(400).json({ error: "Ruang percakapan belum dipilih." });
    }
    if (!process.env.GROQ_API_KEY) {
      return res.status(503).json({ error: "GROQ_API_KEY belum diatur pada file .env backend." });
    }

    const roomResult = await pool.query(
      "SELECT id, title FROM chat_rooms WHERE id = $1 AND user_id = $2 LIMIT 1",
      [roomId, req.auth.sub]
    );
    if (!roomResult.rows.length) {
      return res.status(404).json({ error: "Percakapan tidak ditemukan atau bukan milik akun ini." });
    }

    const cleanMessage = message.trim().slice(0, 5000);
    await pool.query(
      "INSERT INTO chat_messages (room_id, role, content) VALUES ($1, 'user', $2)",
      [roomId, cleanMessage]
    );

    // Gunakan konteks percakapan yang tersimpan di ruang milik pengguna ini.
    const historyResult = await pool.query(
      `SELECT role, content
       FROM (
         SELECT role, content, created_at
         FROM chat_messages
         WHERE room_id = $1
         ORDER BY created_at DESC
         LIMIT 20
       ) recent
       ORDER BY created_at ASC`,
      [roomId]
    );

    const messages = [
      {
        role: "system",
        content: `Kamu adalah Al Pilah, asisten virtual khusus untuk aplikasi PILAHYUK!.
ATURAN KETAT:
1. Hanya jawab seputar pengelolaan sampah, pemilahan organik/anorganik, bank sampah, daur ulang, kompos, zero waste, dan lingkungan hidup.
2. Jika topik di luar itu, tolak dengan sopan dan arahkan kembali ke topik sampah/lingkungan.
3. Jangan membocorkan informasi pribadi atau data sensitif.
Jawab ramah, ringkas, edukatif, dan selalu dalam bahasa Indonesia.`
      },
      ...historyResult.rows
    ];

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
        max_completion_tokens: 700,
        messages
      }),
      signal: AbortSignal.timeout(30000)
    });

    const data = await response.json();
    if (!response.ok) {
      console.error("Groq API error:", data);
      return res.status(response.status).json({
        error: data.error?.message || `Permintaan Groq gagal (HTTP ${response.status}).`,
        provider_status: response.status
      });
    }

    const reply = data.choices?.[0]?.message?.content || "Maaf, Al Pilah belum dapat memberikan respons.";
    await pool.query(
      "INSERT INTO chat_messages (room_id, role, content) VALUES ($1, 'assistant', $2)",
      [roomId, reply]
    );

    // Judul otomatis diambil dari pesan pertama, tanpa menimpa judul yang sudah diedit.
    await pool.query(
      `UPDATE chat_rooms
       SET title = CASE
         WHEN title = 'Percakapan baru' THEN LEFT($1, 60)
         ELSE title
       END,
       updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND user_id = $3`,
      [cleanMessage, roomId, req.auth.sub]
    );

    return res.json({ reply });
  } catch (error) {
    console.error("AI Helper backend error:", error);
    const timedOut = error.name === "TimeoutError" || error.name === "AbortError";
    return res.status(timedOut ? 504 : 500).json({
      error: timedOut ? "Permintaan AI melewati batas waktu 30 detik." : "Backend gagal memproses permintaan AI. Periksa log terminal Node.js."
    });
  }
});

// Jalankan Server
const PORT = Number(process.env.PORT) || 3001;
app.listen(PORT, () => {
  console.log(`🚀 Backend berjalan di http://localhost:${PORT}`);
});