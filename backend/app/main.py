from fastapi import FastAPI
from fastapi.middleware.cors import CORSMouter, CORSMiddleware
from app.api.routes import router
from app.database.connection import init_db

app = FastAPI(title="TechAssist AI Core")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup_event():
    init_db()

app.include_router(router, prefix="/api")

@app.get("/api/health")
def health():
    return {"status": "healthy", "service": "TechAssist AI Engine"}