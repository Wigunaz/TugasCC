const http = require('http');
const { Pool } = require('pg');

const port = Number(process.env.PORT || 3000);
const pool = new Pool({
  host: process.env.DB_HOST || 'db',
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME || 'hotel',
  user: process.env.DB_USER || 'hotel_user',
  password: process.env.DB_PASSWORD
});

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(body);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 100000) reject(new Error('Body terlalu besar'));
    });
    req.on('end', () => {
      try { resolve(body ? JSON.parse(body) : {}); }
      catch { reject(new Error('JSON tidak valid')); }
    });
    req.on('error', reject);
  });
}

async function ensureTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS reservations (
      id SERIAL PRIMARY KEY,
      guest_name VARCHAR(100) NOT NULL,
      room_number VARCHAR(20) NOT NULL,
      check_in DATE NOT NULL,
      check_out DATE NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      CONSTRAINT valid_stay CHECK (check_out > check_in)
    )
  `);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);

    if (req.method === 'GET' && url.pathname === '/api/health') {
      await pool.query('SELECT 1');
      return sendJson(res, 200, { status: 'ok', service: 'hotel-reservation-api', database: 'connected' });
    }

    if (req.method === 'GET' && url.pathname === '/api/reservations') {
      const result = await pool.query(`
        SELECT id, guest_name, room_number,
               TO_CHAR(check_in, 'YYYY-MM-DD') AS check_in,
               TO_CHAR(check_out, 'YYYY-MM-DD') AS check_out,
               created_at
        FROM reservations ORDER BY id DESC
      `);
      return sendJson(res, 200, result.rows);
    }

    if (req.method === 'POST' && url.pathname === '/api/reservations') {
      const data = await readJson(req);
      const guestName = String(data.guest_name || '').trim();
      const roomNumber = String(data.room_number || '').trim();
      const checkIn = String(data.check_in || '').trim();
      const checkOut = String(data.check_out || '').trim();

      if (!guestName || !roomNumber || !checkIn || !checkOut) {
        return sendJson(res, 400, { error: 'guest_name, room_number, check_in, dan check_out wajib diisi' });
      }
      if (checkOut <= checkIn) {
        return sendJson(res, 400, { error: 'check_out harus setelah check_in' });
      }

      const result = await pool.query(`
        INSERT INTO reservations (guest_name, room_number, check_in, check_out)
        VALUES ($1, $2, $3, $4)
        RETURNING id, guest_name, room_number,
                  TO_CHAR(check_in, 'YYYY-MM-DD') AS check_in,
                  TO_CHAR(check_out, 'YYYY-MM-DD') AS check_out,
                  created_at
      `, [guestName, roomNumber, checkIn, checkOut]);
      return sendJson(res, 201, result.rows[0]);
    }

    return sendJson(res, 404, { error: 'Endpoint tidak ditemukan' });
  } catch (error) {
    console.error(error);
    return sendJson(res, 500, { error: 'Terjadi kesalahan pada server' });
  }
});

ensureTable()
  .then(() => server.listen(port, () => console.log(`Backend berjalan di port ${port}`)))
  .catch(error => { console.error('Gagal terhubung ke database:', error); process.exit(1); });
