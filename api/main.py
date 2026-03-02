from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from api.routers import export, search

app = FastAPI(
    title="WW2 Search API",
    version="1.0.0",
    description="Backend API for Project Recover WW2 Search Tool"
)

# --- CORS setup so React app can reach the API ---
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://robots.udel.edu",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Routers ---
app.include_router(export.router, prefix="/api")
app.include_router(search.router, prefix="/api")

@app.get("/api/health")
def health_check():
    return {"status": "ok"}