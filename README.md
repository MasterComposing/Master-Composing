# Master Composing — Image Tools & Career Portal

Responsive website with five sections: Home, Image Resize, Background Remover, Latest Jobs and Contact Us.

## Stack
- HTML5, CSS3 and vanilla JavaScript frontend.
- HTML Canvas API for private, in-browser resizing and export.
- Python service for AI background removal.
- [Arbeitnow Job Board API](https://www.arbeitnow.com/) for public job listings.

## Project structure

```text
Master Composing-website/
├── index.html
├── styles.css
├── app.js
├── README.md
└── backend/
    ├── app.py
    └── requirements.txt
```

## Run locally

Python 3.12 or newer is recommended for the current rembg release. Create a virtual environment:

### Windows PowerShell

```powershell
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r backend/requirements.txt
uvicorn backend.app:app --reload --port 8000
```

### macOS / Linux

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
uvicorn backend.app:app --reload --port 8000
```

Start the application from the project root:

```bash
uvicorn backend.app:app --reload --port 8000
```

Open **http://127.0.0.1:8000**. FastAPI serves the frontend and API from the same origin. The API health check is available at `/api/health`.

The first background-removal request downloads the selected model and may take time. CPU processing is supported; GPU acceleration is optional and requires a compatible ONNX Runtime/CUDA setup.

## Features
- Image resize: width/height inputs, aspect-ratio lock, quality slider, PNG/JPEG/WebP export. Images stay in the browser.
- Background removal: accepts PNG/JPEG/WebP up to 12 MB and returns a transparent PNG through the Python service.
- Latest jobs: fetches public listings from the Arbeitnow API; search and job-type filters run in the browser.
- Contact form: opens the visitor's email application. Replace `hello@pixora.example` with a real monitored address or connect a form provider before launch.

## GitHub project references
- Background removal engine:
- Image resizer reference: 
- Browser Canvas image resizing documentation:

## Before production
1. Replace the example contact email.
2. Deploy the frontend and FastAPI backend behind HTTPS on the same domain.
3. Configure reverse proxy, allowed origins, request limits, monitoring and rate limiting.
4. Review Arbeitnow API terms and confirm its current availability and permitted usage.
5. Add privacy policy, terms, cookie notice if applicable, and real business/contact details.
6. Consider queueing and concurrency limits for CPU-heavy image inference.
7. Test on current Android Chrome, iOS Safari, Firefox and desktop browsers.

## License
This starter implementation is provided for adaptation. The referenced projects retain their own licenses; review each dependency's license before redistribution or commercial deployment.
