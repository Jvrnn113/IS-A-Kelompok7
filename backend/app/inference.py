"""Pipeline inferensi stateless untuk Mango Scan.

Port produksi dari notebook Google Colab:
Pipeline_Citra_CNN_GradeMutu_Mangga_Harum_Manis_Fixparahh.ipynb
- Tanpa SQLite, pyngrok, maupun dependensi google.colab.
- Memuat artefak model dari folder model/:
  1. mobilenetv2_klasifikasi.keras
  2. metadata_model.json
  3. embedding_referensi.npz
"""

from __future__ import annotations

import ast
import base64
import copy
import io
import json
import math
import os
import re
import shutil
import tempfile
import time
import traceback
import zipfile
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

import matplotlib.colors as mcolors
import numpy as np
from PIL import Image, ImageChops, ImageOps
from rembg import new_session, remove
from scipy import ndimage

PUTIH = (255, 255, 255)
CLEAN_PREVIEW_MAX_SIDE = 512
UNSUPPORTED_KERAS_KEYS = (
    "input_axes",
    "output_axes",
    "renorm",
    "renorm_clipping",
    "renorm_momentum",
)
_UNRECOGNIZED_MARKER = "Unrecognized keyword arguments passed to "

ATURAN_DASAR: Dict[str, Any] = {
    "bobot": {"warna": 35, "cacat": 35, "bentuk": 15, "keyakinan": 15},
    "ambang_grade": {"A": 80, "B": 60},
    "min_keyakinan": 0.60,
    "warna_min": 0.75,
    "warna_penuh": 0.95,
    "cacat_toleransi": 0.01,
    "cacat_maks": 0.15,
    "bentuk_toleransi": 0.35,
    "toleransi_hue_deg": 25,
    "batas_grade": {
        "cacat_maks_untuk_A": 0.03,
        "cacat_maks_untuk_B": 0.10,
        "seragam_min_untuk_A": 0.85,
        "seragam_min_untuk_B": 0.70,
    },
    "bentuk_konflik": 0.70,
    "warna_khas": None,
    "warna_cacat_dominan": [],
}

PROFIL_KOMODITAS: Dict[str, Dict[str, Any]] = {
    "generik": {
        "keterangan": "Aturan netral untuk buah lain atau pembanding.",
        "ubah": {},
    },
    "mangga_harum_manis": {
        "keterangan": "Mangga Harum Manis: warna kulit hijau-kuning; cacat paling berbobot.",
        "ubah": {
            "bobot": {"warna": 15, "cacat": 50, "bentuk": 15, "keyakinan": 20},
            "toleransi_hue_deg": 45,
            "warna_min": 0.55,
            "warna_penuh": 0.85,
            "cacat_toleransi": 0.01,
            "cacat_maks": 0.12,
            "batas_grade": {
                "cacat_maks_untuk_A": 0.02,
                "cacat_maks_untuk_B": 0.08,
                "seragam_min_untuk_A": 0.70,
                "seragam_min_untuk_B": 0.50,
            },
            "warna_khas": ["hijau", "kuning"],
            "warna_cacat_dominan": ["coklat", "hitam"],
        },
    },
}


def _strip_unsupported_keys(
    obj: Any,
    keys_to_remove: Tuple[str, ...] = UNSUPPORTED_KERAS_KEYS,
    class_keys: Optional[Dict[str, Set[str]]] = None,
) -> Any:
    if isinstance(obj, dict):
        cls_name = obj.get("class_name")
        blocked_for_cfg = (
            (class_keys or {}).get(cls_name) if isinstance(cls_name, str) else None
        )
        out: Dict[str, Any] = {}
        for k, v in obj.items():
            if k in keys_to_remove:
                continue
            if k == "config" and blocked_for_cfg and isinstance(v, dict):
                v = {ck: cv for ck, cv in v.items() if ck not in blocked_for_cfg}
            out[k] = _strip_unsupported_keys(v, keys_to_remove, class_keys)
        return out
    if isinstance(obj, list):
        return [
            _strip_unsupported_keys(item, keys_to_remove, class_keys) for item in obj
        ]
    return obj


def _extract_balanced_dict(text: str, start_idx: int) -> Optional[str]:
    if start_idx >= len(text) or text[start_idx] != "{":
        return None
    depth = 0
    in_quote: Optional[str] = None
    escaped = False
    for i in range(start_idx, len(text)):
        ch = text[i]
        if in_quote:
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == in_quote:
                in_quote = None
            continue
        if ch in ("'", '"'):
            in_quote = ch
        elif ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                return text[start_idx : i + 1]
    return None


def _extract_unrecognized_kwargs(text: str) -> List[Tuple[str, List[str]]]:
    found: List[Tuple[str, List[str]]] = []
    for match in re.finditer(
        re.escape(_UNRECOGNIZED_MARKER) + r"([A-Za-z0-9_]+):\s*", text
    ):
        cls_name = match.group(1)
        dict_str = _extract_balanced_dict(text, match.end())
        if not dict_str:
            continue
        try:
            parsed = ast.literal_eval(dict_str)
        except (ValueError, SyntaxError):
            continue
        if isinstance(parsed, dict) and parsed:
            found.append((cls_name, [str(k) for k in parsed.keys()]))
    return found


def _write_patched_keras(
    src_path: Path,
    dst_path: Path,
    keys_to_remove: Tuple[str, ...],
    class_keys: Dict[str, Set[str]],
) -> None:
    with zipfile.ZipFile(src_path, "r") as zin, zipfile.ZipFile(
        dst_path, "w", compression=zipfile.ZIP_STORED
    ) as zout:
        for item in zin.infolist():
            if item.filename == "config.json":
                cfg = json.loads(zin.read(item.filename).decode("utf-8"))
                cfg = _strip_unsupported_keys(cfg, keys_to_remove, class_keys)
                zout.writestr(item.filename, json.dumps(cfg).encode("utf-8"))
            else:
                with zin.open(item, "r") as src_f, zout.open(
                    item.filename, "w"
                ) as dst_f:
                    shutil.copyfileobj(src_f, dst_f)


def _load_keras_compat(keras_mod: Any, model_path: Path) -> Any:
    """Memuat model .keras dengan pembersihan otomatis argumen layer lintas versi Keras."""
    try:
        return keras_mod.models.load_model(str(model_path), compile=False)
    except (TypeError, ValueError) as exc:
        full_tb = "".join(
            traceback.format_exception(type(exc), exc, exc.__traceback__)
        )
        dynamic_hits = _extract_unrecognized_kwargs(full_tb)
        if not any(k in full_tb for k in UNSUPPORTED_KERAS_KEYS) and not dynamic_hits:
            raise

    class_keys: Dict[str, Set[str]] = {}
    for cls_name, bad_keys in dynamic_hits:
        class_keys.setdefault(cls_name, set()).update(bad_keys)

    with tempfile.NamedTemporaryFile(suffix=".keras", delete=False) as tmp:
        tmp_path = Path(tmp.name)

    try:
        for attempt in range(8):
            _write_patched_keras(
                model_path, tmp_path, UNSUPPORTED_KERAS_KEYS, class_keys
            )
            try:
                model = keras_mod.models.load_model(str(tmp_path), compile=False)
                print(
                    "[MangoScanEngine] Compat load berhasil "
                    f"(percobaan {attempt + 1}; global={UNSUPPORTED_KERAS_KEYS}; class={class_keys})."
                )
                return model
            except (TypeError, ValueError) as exc:
                full_tb = "".join(
                    traceback.format_exception(type(exc), exc, exc.__traceback__)
                )
                new_hits = _extract_unrecognized_kwargs(full_tb)
                added = False
                for cls_name, bad_keys in new_hits:
                    bucket = class_keys.setdefault(cls_name, set())
                    for key in bad_keys:
                        if key not in bucket:
                            bucket.add(key)
                            added = True
                if not added:
                    raise
        raise RuntimeError(
            "Gagal memuat model .keras setelah membersihkan argumen tidak dikenal."
        )
    finally:
        tmp_path.unlink(missing_ok=True)


def bangun_aturan(komoditas: str) -> Dict[str, Any]:
    a = copy.deepcopy(ATURAN_DASAR)
    profil = PROFIL_KOMODITAS.get(komoditas, PROFIL_KOMODITAS["mangga_harum_manis"])
    for k, v in profil["ubah"].items():
        a[k] = {**a[k], **v} if isinstance(v, dict) else v
    return a


def skor_linier(x: float, nol: float, penuh: float) -> float:
    return float(np.clip((x - nol) / (penuh - nol), 0.0, 1.0))


def kata_skor(s: float) -> str:
    return "baik" if s >= 0.8 else ("sedang" if s >= 0.5 else "kurang")


def nama_warna(deg: float, sat: float, val: float, porsi_berwarna: float) -> str:
    if porsi_berwarna < 0.25:
        return "putih" if val > 0.80 else ("hitam" if val < 0.25 else "abu-abu")
    if deg < 15 or deg >= 345:
        return "merah"
    if deg < 42:
        return "coklat" if val < 0.55 else "oranye"
    if deg < 70:
        return "kuning"
    if deg < 165:
        return "hijau"
    if deg < 260:
        return "biru"
    if deg < 300:
        return "ungu"
    return "pink"


def pertahankan_objek_terbesar(rgba: Image.Image, ambang: int = 10) -> Image.Image:
    arr = np.array(rgba)
    mask = arr[..., 3] > ambang
    label, n = ndimage.label(mask)
    if n <= 1:
        return rgba
    ukuran = ndimage.sum(mask, label, index=range(1, n + 1))
    terbesar = 1 + int(np.argmax(ukuran))
    arr[..., 3] = np.where(label == terbesar, arr[..., 3], 0)
    return Image.fromarray(arr, "RGBA")


def potong_ke_objek(img: Image.Image, margin: float = 0.05) -> Image.Image:
    selisih = ImageChops.difference(img, Image.new("RGB", img.size, PUTIH))
    kotak = selisih.point(lambda v: 255 if v > 8 else 0).getbbox()
    if kotak is None:
        return img
    x0, y0, x1, y1 = kotak
    mx, my = int((x1 - x0) * margin), int((y1 - y0) * margin)
    return img.crop(
        (
            max(0, x0 - mx),
            max(0, y0 - my),
            min(img.width, x1 + mx),
            min(img.height, y1 + my),
        )
    )


def ubah_ukuran(
    img: Image.Image, ukuran: Tuple[int, int], mode: str = "pad"
) -> Image.Image:
    if mode == "stretch":
        return img.resize(ukuran, Image.LANCZOS)
    return ImageOps.pad(
        img, ukuran, method=Image.LANCZOS, color=PUTIH, centering=(0.5, 0.5)
    )


def encode_png_base64(img: Image.Image, max_side: int = CLEAN_PREVIEW_MAX_SIDE) -> str:
    preview = img.copy()
    if max(preview.size) > max_side:
        preview.thumbnail((max_side, max_side), Image.LANCZOS)
    buf = io.BytesIO()
    preview.save(buf, format="PNG", optimize=True)
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


def analisis_mutu_visual(
    arr_uint8: np.ndarray, aturan: Dict[str, Any]
) -> Dict[str, Any]:
    mask = (arr_uint8 < 245).any(axis=2)
    mask = ndimage.binary_fill_holes(ndimage.binary_opening(mask, iterations=1))
    if mask.sum() < 50:
        return {"objek_terdeteksi": False}

    rgb = arr_uint8.astype(np.float32) / 255.0
    hsv = mcolors.rgb_to_hsv(rgb)
    dalam = ndimage.binary_erosion(mask, iterations=3)
    if dalam.sum() < 30:
        dalam = mask

    h = hsv[..., 0][dalam] * 360.0
    s = hsv[..., 1][dalam]
    v = hsv[..., 2][dalam]
    berwarna = (s > 0.20) & (v > 0.15)
    porsi_warna = float(berwarna.mean())

    if berwarna.any():
        hist = np.histogram(h[berwarna], bins=36, range=(0, 360), weights=s[berwarna])[0]
        halus = np.convolve(np.r_[hist[-1], hist, hist[0]], [1, 2, 1], mode="valid")
        deg = (int(np.argmax(halus)) + 0.5) * 10.0
        d = np.abs(h - deg)
        d = np.minimum(d, 360.0 - d)
        seragam = float((d[berwarna] <= aturan["toleransi_hue_deg"]).mean())
    else:
        deg = 0.0
        seragam = float(np.clip(1.0 - v.std() / 0.25, 0.0, 1.0))

    gelap = v < max(0.20, 0.55 * float(np.median(v)))
    ys, xs = np.where(mask)
    bw = xs.max() - xs.min() + 1
    bh = ys.max() - ys.min() + 1

    return {
        "objek_terdeteksi": True,
        "keseragaman_warna": seragam,
        "rasio_cacat": float(gelap.mean()),
        "aspect": float(bw / bh),
        "extent": float(mask.sum() / (bw * bh)),
        "warna_nama": nama_warna(deg, float(s.mean()), float(v.mean()), porsi_warna),
        "rasio_luas_objek": float(mask.mean()),
    }


def nilai_mutu(
    arr_uint8: np.ndarray,
    kelas: str,
    keyakinan: float,
    ref_kelas: Dict[str, Dict[str, float]],
    profil_warna: Dict[str, str],
    aturan: Dict[str, Any],
    diameter_cm: Optional[float] = None,
) -> Dict[str, Any]:
    m = analisis_mutu_visual(arr_uint8, aturan)
    if not m["objek_terdeteksi"]:
        return {
            "grade": "TIDAK DAPAT DINILAI",
            "skor_total": None,
            "skor": {},
            "kontribusi": {},
            "metrik": m,
            "alasan": [
                "Objek tidak terdeteksi pada gambar (area non-putih terlalu kecil)."
            ],
            "perlu_cek_manual": True,
        }

    if diameter_cm is not None:
        m["diameter_cm"] = round(float(diameter_cm), 2)

    ref = ref_kelas.get(kelas)
    if ref and ref.get("aspect") and ref.get("extent"):
        dev = max(
            abs(math.log(m["aspect"] / ref["aspect"])),
            abs(m["extent"] - ref["extent"]) / ref["extent"],
        )
    else:
        dev = 0.0

    skor = {
        "warna": skor_linier(
            m["keseragaman_warna"], aturan["warna_min"], aturan["warna_penuh"]
        ),
        "cacat": skor_linier(
            m["rasio_cacat"], aturan["cacat_maks"], aturan["cacat_toleransi"]
        ),
        "bentuk": float(np.clip(1.0 - dev / aturan["bentuk_toleransi"], 0.0, 1.0)),
        "keyakinan": skor_linier(keyakinan, aturan["min_keyakinan"], 0.95),
    }
    kontribusi = {k: round(aturan["bobot"][k] * skor[k], 2) for k in skor}
    total = round(sum(kontribusi.values()), 1)

    A, B = aturan["ambang_grade"]["A"], aturan["ambang_grade"]["B"]
    grade = "A" if total >= A else ("B" if total >= B else "C")

    alasan = [
        f"Keseragaman warna {m['keseragaman_warna']:.0%} ({kata_skor(skor['warna'])}).",
        f"Bercak gelap {m['rasio_cacat']:.1%} dari area objek ({kata_skor(skor['cacat'])}).",
        f"Bentuk menyimpang {dev:.0%} dari bentuk khas kelas '{kelas}' ({kata_skor(skor['bentuk'])}).",
        f"Keyakinan klasifikasi {keyakinan:.0%} ({kata_skor(skor['keyakinan'])}).",
    ]

    profil = profil_warna.get(kelas)
    if profil:
        cocok = m["warna_nama"] == profil
        alasan.append(
            f"Warna dominan '{m['warna_nama']}' "
            + ("sesuai" if cocok else "BERBEDA dari")
            + f" profil Knowledge Graph kelas ('{profil}')."
        )

    perlu_manual = False
    bg = aturan["batas_grade"]
    urutan = ["A", "B", "C"]

    def batasi(g: str, maks: str) -> str:
        return maks if urutan.index(g) < urutan.index(maks) else g

    if m["rasio_cacat"] > bg["cacat_maks_untuk_B"]:
        grade = batasi(grade, "C")
        alasan.append(
            f"ATURAN KERAS: bercak gelap > {bg['cacat_maks_untuk_B']:.0%} -> grade maksimal C."
        )
    elif m["rasio_cacat"] > bg["cacat_maks_untuk_A"]:
        grade = batasi(grade, "B")
        alasan.append(
            f"ATURAN KERAS: bercak gelap > {bg['cacat_maks_untuk_A']:.0%} -> grade maksimal B."
        )

    if m["keseragaman_warna"] < bg["seragam_min_untuk_B"]:
        grade = batasi(grade, "C")
        alasan.append(
            f"ATURAN KERAS: warna seragam < {bg['seragam_min_untuk_B']:.0%} -> grade maksimal C."
        )
    elif m["keseragaman_warna"] < bg["seragam_min_untuk_A"]:
        grade = batasi(grade, "B")
        alasan.append(
            f"ATURAN KERAS: warna seragam < {bg['seragam_min_untuk_A']:.0%} -> grade maksimal B."
        )

    nama_w = m["warna_nama"]
    if nama_w in aturan.get("warna_cacat_dominan", []):
        grade = batasi(grade, "C")
        alasan.append(
            f"ATURAN KERAS: warna dominan '{nama_w}' (indikasi busuk/memar luas) -> grade maksimal C."
        )
    elif aturan.get("warna_khas") and nama_w not in aturan["warna_khas"]:
        alasan.append(
            f"CATATAN: warna dominan '{nama_w}' di luar rentang khas {aturan['warna_khas']}; tidak menurunkan grade."
        )

    if dev >= aturan["bentuk_konflik"]:
        alasan.append(
            "PERINGATAN: bentuk visual sangat berbeda dari bentuk khas kelas prediksi -> cek manual."
        )
        grade = "PERLU CEK MANUAL"
        perlu_manual = True

    if keyakinan < aturan["min_keyakinan"]:
        alasan.append(
            f"ATURAN KERAS: keyakinan klasifikasi < {aturan['min_keyakinan']:.0%} -> cek manual."
        )
        grade = "PERLU CEK MANUAL"
        perlu_manual = True

    return {
        "grade": grade,
        "skor_total": total,
        "skor": {k: round(v, 3) for k, v in skor.items()},
        "kontribusi": kontribusi,
        "metrik": {
            k: (round(v, 4) if isinstance(v, float) else v) for k, v in m.items()
        },
        "alasan": alasan,
        "perlu_cek_manual": perlu_manual,
    }


class MangoScanEngine:
    """Engine inferensi yang memuat artefak model sekali saat server start."""

    def __init__(self, model_dir: Optional[Path] = None) -> None:
        default_dir = Path(__file__).resolve().parent.parent / "model"
        env_model_dir = (os.getenv("MODEL_DIR") or "").strip()
        self.model_dir = Path(env_model_dir or str(model_dir or default_dir))
        self.model_path = self.model_dir / "mobilenetv2_klasifikasi.keras"
        self.metadata_path = self.model_dir / "metadata_model.json"
        self.embedding_path = self.model_dir / "embedding_referensi.npz"

        self.loaded = False
        self.load_error: Optional[str] = None

        self.metadata: Dict[str, Any] = {}
        self.komoditas = "mangga_harum_manis"
        self.model_version: Optional[str] = None
        self.nama_kelas: List[str] = []
        self.target_size: Tuple[int, int] = (224, 224)
        self.resize_mode = "pad"
        self.crop_to_object = True
        self.crop_margin = 0.05
        self.rembg_model = "u2netp"
        self.ref_kelas: Dict[str, Dict[str, float]] = {}
        self.profil_warna: Dict[str, str] = {}
        self.aturan_grade = bangun_aturan(self.komoditas)

        self.model_cnn = None
        self.model_embed = None
        self.emb_ref: Optional[np.ndarray] = None
        self.ref_id: Optional[np.ndarray] = None
        self.ref_file: Optional[np.ndarray] = None
        self.ref_label: Optional[np.ndarray] = None
        self.rembg_session = None

    def load(self) -> None:
        missing = [
            p.name
            for p in (self.model_path, self.metadata_path, self.embedding_path)
            if not p.exists()
        ]
        if missing:
            self.loaded = False
            self.load_error = (
                f"Artefak model belum lengkap di {self.model_dir}: {', '.join(missing)}. "
                "Unduh dari Google Colab (/content/proyek_citra/06_model/) dan letakkan di backend/model/."
            )
            return

        # Import TensorFlow hanya saat artefak lengkap agar startup/diagnostik cepat
        from tensorflow import keras

        with open(self.metadata_path, "r", encoding="utf-8") as f:
            self.metadata = json.load(f)

        self.komoditas = self.metadata.get("komoditas", "mangga_harum_manis")
        self.model_version = self.metadata.get("model_version")
        self.nama_kelas = list(self.metadata.get("kelas", []))
        wh = self.metadata.get("input_size_wh", [224, 224])
        self.target_size = (int(wh[0]), int(wh[1]))
        self.resize_mode = self.metadata.get("resize_mode", "pad")
        self.crop_to_object = bool(self.metadata.get("crop_to_object", True))
        self.crop_margin = float(self.metadata.get("crop_margin", 0.05))
        self.rembg_model = self.metadata.get("rembg_model", "u2netp")
        self.ref_kelas = self.metadata.get("ref_kelas", {})
        self.profil_warna = self.metadata.get("profil_warna", {})
        self.aturan_grade = bangun_aturan(self.komoditas)

        self.model_cnn = _load_keras_compat(keras, self.model_path)
        self.model_embed = self._build_embedding_model(keras)

        npz = np.load(str(self.embedding_path), allow_pickle=True)
        self.emb_ref = npz["emb"].astype(np.float32)
        self.ref_id = npz["image_id"]
        self.ref_file = npz["nama_berkas"]
        self.ref_label = npz["label"]

        self.rembg_session = new_session(self.rembg_model)
        self.loaded = True
        self.load_error = None

    def _build_embedding_model(self, keras_mod):
        """Mengekstrak embedding backbone MobileNetV2 tanpa error lintas versi Keras."""
        try:
            prep_layer = self.model_cnn.get_layer("praproses_mobilenetv2")
            base_layer = next(
                (l for l in self.model_cnn.layers if "mobilenet" in l.name.lower()),
                None,
            )
            if base_layer is not None:
                inp = keras_mod.Input(
                    shape=(self.target_size[1], self.target_size[0], 3)
                )
                return keras_mod.Model(
                    inp,
                    base_layer(prep_layer(inp), training=False),
                    name="embedding",
                )
        except Exception:
            pass

        try:
            dropout_layer = self.model_cnn.get_layer("dropout")
            return keras_mod.Model(
                inputs=self.model_cnn.input,
                outputs=dropout_layer.input,
                name="embedding_fallback",
            )
        except Exception:
            return None

    def hapus_background_putih(self, img: Image.Image) -> Image.Image:
        rgba = remove(img, session=self.rembg_session, alpha_matting=False)
        rgba = pertahankan_objek_terbesar(rgba)
        kanvas = Image.new("RGBA", rgba.size, (255, 255, 255, 255))
        kanvas.alpha_composite(rgba)
        return kanvas.convert("RGB")

    def predict_bytes(self, image_bytes: bytes, filename: str) -> Dict[str, Any]:
        if not self.loaded:
            raise RuntimeError(self.load_error or "Model belum siap.")

        t_all = time.perf_counter()
        wk: Dict[str, float] = {}

        t0 = time.perf_counter()
        with Image.open(io.BytesIO(image_bytes)) as opened:
            asli = ImageOps.exif_transpose(opened).convert("RGB")
        ukuran_asli = list(asli.size)
        wk["baca_gambar"] = round((time.perf_counter() - t0) * 1000, 1)

        t0 = time.perf_counter()
        putih = self.hapus_background_putih(asli)
        wk["hapus_background"] = round((time.perf_counter() - t0) * 1000, 1)

        t0 = time.perf_counter()
        cropped = (
            potong_ke_objek(putih, self.crop_margin)
            if self.crop_to_object
            else putih
        )
        resized = ubah_ukuran(cropped, self.target_size, self.resize_mode)
        arr = np.asarray(resized, dtype=np.uint8)
        wk["crop_resize"] = round((time.perf_counter() - t0) * 1000, 1)

        t0 = time.perf_counter()
        batch = arr[None].astype("float32")
        probs = self.model_cnn.predict(batch, verbose=0)[0]
        urut = np.argsort(-probs)
        kelas = self.nama_kelas[int(urut[0])]
        keyakinan = float(probs[urut[0]])
        top3 = [
            (self.nama_kelas[int(i)], round(float(probs[i]), 4)) for i in urut[:3]
        ]

        mirip: List[Dict[str, Any]] = []
        if (
            self.model_embed is not None
            and self.emb_ref is not None
            and len(self.emb_ref) > 0
        ):
            try:
                emb = self.model_embed.predict(batch, verbose=0)[0]
                norm_e = emb / (np.linalg.norm(emb) + 1e-9)
                sim = self.emb_ref @ norm_e
                mirip = [
                    {
                        "image_id": int(self.ref_id[i]),
                        "file": str(self.ref_file[i]),
                        "label": str(self.ref_label[i]),
                        "kemiripan": round(float(sim[i]), 4),
                    }
                    for i in np.argsort(-sim)[:3]
                ]
            except Exception:
                mirip = []
        wk["cnn"] = round((time.perf_counter() - t0) * 1000, 1)

        t0 = time.perf_counter()
        mutu = nilai_mutu(
            arr,
            kelas,
            keyakinan,
            self.ref_kelas,
            self.profil_warna,
            self.aturan_grade,
        )
        wk["grade_mutu"] = round((time.perf_counter() - t0) * 1000, 1)
        wk["total"] = round((time.perf_counter() - t_all) * 1000, 1)

        # Kirim preview bersih beresolusi baik (maks 512px) untuk perbandingan Foto Asli vs Bersih
        clean_b64 = encode_png_base64(cropped, max_side=CLEAN_PREVIEW_MAX_SIDE)

        return {
            "file": filename or "mangga.jpg",
            "ukuran_asli": ukuran_asli,
            "kelas": kelas,
            "keyakinan": round(keyakinan, 4),
            "top3": top3,
            "mirip": mirip,
            "mutu": mutu,
            "gambar_bersih_base64": clean_b64,
            "waktu_ms": wk,
        }