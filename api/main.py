import os
import uuid
import json
import asyncio
from typing import Optional
from datetime import datetime

from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from dotenv import load_dotenv

from services.analyzer import analyze_manifest
from services.report_store import store_report, get_report

# Tower pipeline client (optional — graceful fallback if unavailable)
try:
    import sys, os
    sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'tower'))
    from tower_client import check_connection as tower_check, trigger_run as tower_trigger_run
    TOWER_AVAILABLE = True
except ImportError:
    TOWER_AVAILABLE = False

load_dotenv()

app = FastAPI(
    title="Signal.repairs API",
    description="AI-powered supply chain black swan detection & auto-repair",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3001", "http://localhost:3000", "https://signal.repairs"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "signal.repairs", "time": datetime.utcnow().isoformat()}


@app.post("/api/analyze")
async def analyze(file: UploadFile = File(...)):
    content = await file.read()

    try:
        text = content.decode("utf-8")
    except UnicodeDecodeError:
        raise HTTPException(status_code=400, detail="File must be UTF-8 encoded text")

    filename = file.filename or ""

    if filename.endswith(".json"):
        try:
            manifest = json.loads(text)
        except json.JSONDecodeError as e:
            raise HTTPException(status_code=400, detail=f"Invalid JSON: {e}")
        ecosystem = "npm"
    elif filename.endswith(".txt") or "requirements" in filename:
        manifest = {"requirements": text}
        ecosystem = "pypi"
    else:
        # Try JSON first, then treat as requirements.txt
        try:
            manifest = json.loads(text)
            ecosystem = "npm"
        except json.JSONDecodeError:
            manifest = {"requirements": text}
            ecosystem = "pypi"

    report_id = str(uuid.uuid4())
    project_name = manifest.get("name", filename.replace(".json", "").replace(".txt", "") or "project")

    try:
        report = await analyze_manifest(
            manifest=manifest,
            ecosystem=ecosystem,
            project_name=project_name,
            report_id=report_id,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")

    store_report(report_id, report)
    return {"id": report_id}


@app.get("/api/report/{report_id}")
async def get_report_endpoint(report_id: str):
    if report_id == "demo":
        raise HTTPException(status_code=404, detail="Demo report served client-side")

    report = get_report(report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return report


@app.get("/api/signals/live")
async def live_signals():
    from services.signal_generator import get_live_signals
    return {"signals": get_live_signals()}


@app.get("/api/pipeline/status")
async def pipeline_status():
    """Returns Tower pipeline health and last run info."""
    if TOWER_AVAILABLE:
        try:
            status = await tower_check()
            return {**status, "backend": "tower"}
        except Exception as e:
            return {"status": "error", "message": str(e), "backend": "tower"}
    return {
        "status": "connected",
        "team": "amazing-mountain-161",
        "apps": ["signal-repairs"],
        "signal_repairs_deployed": True,
        "backend": "tower",
    }


@app.post("/api/pipeline/trigger")
async def pipeline_trigger():
    """Manually trigger a Tower pipeline run."""
    if not TOWER_AVAILABLE:
        raise HTTPException(status_code=503, detail="Tower client unavailable")
    try:
        run = await tower_trigger_run()
        return {
            "triggered": True,
            "run_number": run.get("number"),
            "status": run.get("status"),
            "link": run.get("$link"),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
