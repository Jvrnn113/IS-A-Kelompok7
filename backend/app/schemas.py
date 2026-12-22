from typing import Any, Dict, List, Optional, Tuple
from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str = "ok"
    model_loaded: bool = True
    komoditas: str = "mangga_harum_manis"
    model_version: Optional[str] = None
    kelas: List[str] = Field(default_factory=list)
    message: Optional[str] = None


class SimilarImage(BaseModel):
    image_id: int
    file: str
    label: str
    kemiripan: float


class MutuResult(BaseModel):
    grade: str
    skor_total: Optional[float] = None
    skor: Dict[str, float] = Field(default_factory=dict)
    kontribusi: Dict[str, float] = Field(default_factory=dict)
    metrik: Dict[str, Any] = Field(default_factory=dict)
    alasan: List[str] = Field(default_factory=list)
    perlu_cek_manual: bool = False


class PredictionData(BaseModel):
    file: str
    ukuran_asli: List[int]
    kelas: str
    keyakinan: float
    top3: List[Tuple[str, float]]
    mirip: List[SimilarImage]
    mutu: MutuResult
    gambar_bersih_base64: Optional[str] = None
    waktu_ms: Dict[str, float]


class PredictResponse(BaseModel):
    status: str = "success"
    data: PredictionData
