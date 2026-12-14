import io
import hashlib
import zipfile
from pathlib import Path

from flask import Flask, render_template, jsonify, send_from_directory, abort
from PIL import Image

app = Flask(__name__)

# ---------------------------------------------------------------------------
# Configuração de caminhos
# ---------------------------------------------------------------------------
BASE_DIR    = Path(__file__).resolve().parent
COMICS_DIR  = BASE_DIR / "comics"
COVERS_DIR  = BASE_DIR / "static" / "covers"

COMICS_DIR.mkdir(exist_ok=True)
COVERS_DIR.mkdir(parents=True, exist_ok=True)

SUPPORTED = {".cbz", ".cbr", ".pdf"}


# ---------------------------------------------------------------------------
# Extração de capa
# ---------------------------------------------------------------------------
def cover_path_for(comic_path: Path) -> Path:
    """Gera um nome de arquivo de capa estável (hash do caminho)."""
    key = hashlib.md5(str(comic_path).encode()).hexdigest()[:12]
    return COVERS_DIR / f"{key}.jpg"


def extract_cover_cbz(comic_path: Path, cover_path: Path) -> bool:
    """Extrai a primeira imagem de um CBZ e salva como capa JPG."""
    with zipfile.ZipFile(comic_path) as z:
        images = sorted(
            n for n in z.namelist()
            if n.lower().endswith((".jpg", ".jpeg", ".png", ".webp", ".gif"))
        )
        if not images:
            return False
        with z.open(images[0]) as f:
            img = Image.open(io.BytesIO(f.read())).convert("RGB")
            img.thumbnail((400, 600))
            img.save(cover_path, "JPEG", quality=85)
    return True


def extract_cover_pdf(comic_path: Path, cover_path: Path) -> bool:
    """Renderiza a primeira página do PDF como capa."""
    import fitz  # PyMuPDF
    doc = fitz.open(comic_path)
    try:
        page = doc.load_page(0)
        pix = page.get_pixmap(matrix=fitz.Matrix(0.5, 0.5))
        pix.save(str(cover_path))
    finally:
        doc.close()
    return True


def extract_cover_cbr(comic_path: Path, cover_path: Path) -> bool:
    """Extrai a primeira imagem de um CBR. Requer 'unrar' no sistema."""
    import rarfile
    with rarfile.RarFile(comic_path) as r:
        images = sorted(
            n for n in r.namelist()
            if n.lower().endswith((".jpg", ".jpeg", ".png", ".webp", ".gif"))
        )
        if not images:
            return False
        with r.open(images[0]) as f:
            img = Image.open(io.BytesIO(f.read())).convert("RGB")
            img.thumbnail((400, 600))
            img.save(cover_path, "JPEG", quality=85)
    return True


def ensure_cover(comic_path: Path) -> Path | None:
    """Garante que existe capa para o arquivo. Retorna o caminho ou None."""
    cover_path = cover_path_for(comic_path)
    if cover_path.exists():
        return cover_path

    ext = comic_path.suffix.lower()
    try:
        if ext == ".cbz":
            ok = extract_cover_cbz(comic_path, cover_path)
        elif ext == ".pdf":
            ok = extract_cover_pdf(comic_path, cover_path)
        elif ext == ".cbr":
            ok = extract_cover_cbr(comic_path, cover_path)
        else:
            return None
        return cover_path if ok else None
    except Exception as e:
        print(f"[capa] falha em {comic_path.name}: {e}")
        return None


# ---------------------------------------------------------------------------
# Escaneamento da pasta
# ---------------------------------------------------------------------------
def scan_comics() -> list[dict]:
    comics = []
    for p in sorted(COMICS_DIR.iterdir()):
        if not (p.is_file() and p.suffix.lower() in SUPPORTED):
            continue
        cover = ensure_cover(p)
        comics.append({
            "name": p.stem,
            "filename": p.name,
            "type": p.suffix.lower().lstrip("."),
            "cover": f"/static/covers/{cover.name}" if cover else None,
        })
    return comics


# ---------------------------------------------------------------------------
# Rotas
# ---------------------------------------------------------------------------
@app.route("/")
def gallery_page():
    return render_template("gallery.html")


@app.route("/viewer")
def viewer_page():
    return render_template("viewer.html")


@app.route("/api/comics")
def api_comics():
    return jsonify(scan_comics())


@app.route("/api/comic/<path:filename>")
def api_comic_file(filename):
    """Serve o arquivo bruto para o front-end processar."""
    target = (COMICS_DIR / filename).resolve()
    # Proteção contra path traversal
    if COMICS_DIR not in target.parents and target.parent != COMICS_DIR:
        abort(404)
    if not target.exists() or not target.is_file():
        abort(404)
    return send_from_directory(COMICS_DIR, filename)


# ---------------------------------------------------------------------------
# Execução
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    app.run(debug=True, port=5000)