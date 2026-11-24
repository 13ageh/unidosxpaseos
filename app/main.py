from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import usuarios

app = FastAPI(
    title="BuenProvecho API",
    description="Backend para la plataforma de ahorro de comidas para estudiantes.",
    version="1.0.0",
)

# CORS para que Flutter Web y móvil puedan consumir la API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # En producción, restringe a tus dominios
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(usuarios.router, prefix="/api")


@app.get("/", tags=["Root"])
async def root():
    return {"mensaje": "BuenProvecho API funcionando 🚀"}