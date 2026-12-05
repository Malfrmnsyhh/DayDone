#!/bin/sh
# Entrypoint kontainer produksi DayDone API.
#
# Secara default kontainer HANYA menyalakan server. Migrasi database dijalankan
# terpisah (lihat docs/10-setup-and-deployment.md) supaya kegagalan migrasi
# tidak membuat kontainer gagal start dan healthcheck platform ikut merah.
#
# Set RUN_MIGRATIONS_ON_START=true bila platform deploy tidak punya
# release/pre-deploy command (misal Render free plan) dan Anda menerima
# konsekuensinya: server tidak menyala bila migrasi gagal.
set -e

if [ "$RUN_MIGRATIONS_ON_START" = "true" ]; then
  echo "[entrypoint] Menjalankan prisma migrate deploy..."
  ./node_modules/.bin/prisma migrate deploy
  echo "[entrypoint] Migrasi selesai."
fi

# exec supaya node menjadi PID 1 dan menerima SIGTERM dari platform
# (dibutuhkan oleh app.enableShutdownHooks() di main.ts).
exec node dist/main.js
