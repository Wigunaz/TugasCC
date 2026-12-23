# Sistem Reservasi Hotel Mini — Modul 5

Prototype multi-container untuk Modul Praktik Lanjutan Cloud Computing BTIW-050.

## Layanan
- `frontend`: Nginx, menyajikan frontend statis dan reverse proxy `/api/` ke backend. Port host `8080`.
- `backend`: Node.js API dengan multi-stage Dockerfile berbasis `node:20-alpine`.
- `db`: PostgreSQL 16 dengan named volume dan healthcheck. Port database tidak dibuka ke host.

## Menjalankan
Password database dibaca dari file `.env` (sudah termasuk di zip, tidak ikut commit Git). Kalau clone dari GitHub, salin dulu: `Copy-Item .env.example .env` lalu isi password lokalmu.

```powershell
docker compose up -d --build
docker compose ps
```

Buka `http://localhost:8080`.

## Endpoint API
- `GET /api/health`
- `GET /api/reservations`
- `POST /api/reservations`

Contoh body POST:
```json
{
  "guest_name": "North",
  "room_number": "101",
  "check_in": "2026-12-24",
  "check_out": "2026-12-25"
}
```

## Uji persistensi
```powershell
docker compose down
docker compose up -d
```
Jangan memakai `docker compose down -v` saat uji persistensi karena `-v` menghapus volume database.
