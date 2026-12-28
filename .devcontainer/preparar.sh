#!/usr/bin/env bash
set -euo pipefail

# El volumen nuevo nace con dueño root
sudo chown node:node /home/node/.claude

if [ -f package-lock.json ]; then npm ci; else npm install; fi

# Navegador para las pruebas de humo y las capturas
npx playwright install --with-deps chromium

echo "Listo. Corré: npm run dev"