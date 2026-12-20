from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response, FileResponse
from pathlib import Path
from rembg import remove, new_session
from PIL import Image, UnidentifiedImageError
from io import BytesIO

app = FastAPI(title="Pixora Image Processing API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8000", "http://127.0.0.1:8000"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)
# Model loads on first request. Choose another rembg model if your use case requires it.
session = None

@app.get("/api/health")
def health():
    return {"status": "ok", "service": "pixora-background-removal"}

@app.post("/api/remove-background")
async def remove_background(file: UploadFile = File(...)):
    global session
    allowed = {"image/png", "image/jpeg", "image/webp"}
    if file.content_type not in allowed:
        raise HTTPException(status_code=415, detail="Upload a PNG, JPEG or WebP image.")
    raw = await file.read()
    if len(raw) > 12 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Maximum image size is 12 MB.")
    try:
        with Image.open(BytesIO(raw)) as img:
            img.verify()
        if session is None:
            session = new_session("u2net")
        result = remove(raw, session=session)
        # Validate output before returning it.
        with Image.open(BytesIO(result)) as output:
            output.verify()
        return Response(content=result, media_type="image/png",
                        headers={"Content-Disposition": 'attachment; filename="pixora-cutout.png"'})
    except (UnidentifiedImageError, OSError, ValueError):
        raise HTTPException(status_code=400, detail="The uploaded file is not a valid supported image.")
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Image processing failed: {type(exc).__name__}.")


# Serve the frontend from the same origin so /api requests work without CORS rewrites.
PROJECT_ROOT = Path(__file__).resolve().parent.parent

@app.get("/", include_in_schema=False)
def homepage():
    return FileResponse(PROJECT_ROOT / "index.html")

@app.get("/styles.css", include_in_schema=False)
def stylesheet():
    return FileResponse(PROJECT_ROOT / "styles.css", media_type="text/css")

@app.get("/app.js", include_in_schema=False)
def javascript():
    return FileResponse(PROJECT_ROOT / "app.js", media_type="application/javascript")
