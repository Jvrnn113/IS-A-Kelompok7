"""Mango Scan FastAPI Backend (Stateless, Hugging Face Spaces Docker port 7860)."""

from __future__ import annotations

import logging
import os
from contextlib import asynccontextmanager
from typing import List

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from PIL import UnidentifiedImageError

from app.inference import MangoScanEngine
from app.schemas import HealthResponse, PredictResponse

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("mango-scan-api")

MAX_UPLOAD_BYTES = int((os.getenv("MAX_UPLOAD_MB") or "15").strip() or "15") * 1024 * 1024
ALLOWED_ORIGINS_RAW = (os.getenv("ALLOWED_ORIGINS") or "*").strip() or "*"
ALLOWED_ORIGINS: List[str] = (
    ["*"]
    if ALLOWED_ORIGINS_RAW == "*"
    else [o.strip() for o in ALLOWED_ORIGINS_RAW.split(",") if o.strip()]
)

engine = MangoScanEngine()


@asynccontextmanager
async def lifespan(_: FastAPI):
    logger.info("Memuat artefak model Mango Scan dari %s ...", engine.model_dir)
    try:
        engine.load()
        if engine.loaded:
            logger.info(
                "Model siap: %s | kelas=%s",
                engine.model_version,
                engine.nama_kelas,
            )
        else:
            logger.warning(engine.load_error)
    except Exception as exc:  # pragma: no cover
        engine.loaded = False
        engine.load_error = f"Gagal memuat model: {exc}"
        logger.exception("Gagal inisialisasi model Mango Scan")
    yield


app = FastAPI(
    title="Mango Scan API",
    description="API stateless klasifikasi kematangan & grade mutu Mangga Harum Manis.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False if "*" in ALLOWED_ORIGINS else True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


@app.get("/", response_model=HealthResponse)
def root() -> HealthResponse:
    return cek_kesehatan()


@app.get("/health", response_model=HealthResponse)
def cek_kesehatan() -> HealthResponse:
    return HealthResponse(
        status="ok" if engine.loaded else "model_missing",
        model_loaded=engine.loaded,
        komoditas=engine.komoditas,
        model_version=engine.model_version,
        kelas=engine.nama_kelas,
        message=None if engine.loaded else engine.load_error,
    )


@app.post("/predict", response_model=PredictResponse)
async def predict_mangga(file: UploadFile = File(...)) -> PredictResponse:
    if not engine.loaded:
        raise HTTPException(
            status_code=503,
            detail=engine.load_error
            or "Model ML belum tersedia di server. Letakkan file model di backend/model/.",
        )

    if file.content_type and not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=400,
            detail="Format file tidak didukung. Harap unggah gambar JPG, PNG, atau WEBP.",
        )

    contents = await file.read()
    if not contents:
        raise HTTPException(status_code=400, detail="File gambar kosong.")
    if len(contents) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"Ukuran gambar melebihi batas maksimum {MAX_UPLOAD_BYTES // (1024 * 1024)} MB.",
        )

    try:
        hasil = await run_in_threadpool(
            engine.predict_bytes, contents, file.filename or "mangga.jpg"
        )
        return PredictResponse(status="success", data=hasil)
    except UnidentifiedImageError:
        raise HTTPException(
            status_code=400,
            detail="File tidak dapat dibaca sebagai gambar yang valid.",
        )
    except Exception as exc:
        logger.exception("Error inferensi untuk %s", file.filename)
        raise HTTPException(
            status_code=500, detail=f"Gagal memproses gambar: {exc}"
        )
