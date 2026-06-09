#!/bin/bash
set -e
echo "Starting Signal.repairs..."

# ─── Load API Keys from .env ─────────────────────────────────────────────────
if [ -f "$(dirname "$0")/.env" ]; then
  set -o allexport
  source "$(dirname "$0")/.env"
  set +o allexport
  echo "  Loaded .env"
else
  echo "  WARNING: .env not found. Copy .env.example to .env and fill in your keys."
fi

# ─── Backend (FastAPI) ───────────────────────────────────────────────────────
echo "-> Starting API server..."
cd "$(dirname "$0")/api"
/opt/anaconda3/bin/python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload &
API_PID=$!
cd ..

sleep 3
curl -s http://localhost:8000/health > /dev/null && echo "  API ready at http://localhost:8000"

# ─── Frontend (Next.js) ──────────────────────────────────────────────────────
echo "-> Starting frontend..."
cd "$(dirname "$0")/frontend"
npm run dev -- --port 3001 &
FRONTEND_PID=$!
cd ..

sleep 4
echo "  Frontend ready at http://localhost:3001"

echo ""
echo "================================================"
echo "  Signal.repairs is running!"
echo "  Frontend:  http://localhost:3001"
echo "  API:       http://localhost:8000"
echo "  Docs:      http://localhost:8000/docs"
echo "  Tower:     https://app.tower.dev/amazing-mountain-161"
echo "================================================"
echo ""
echo "  Demo:    http://localhost:3001/report/demo"
echo "  Analyze: Upload package.json at http://localhost:3001"
echo ""
echo "Press Ctrl+C to stop."

trap "kill $API_PID $FRONTEND_PID 2>/dev/null; exit" INT TERM
wait
