from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db
from app.schemas import (
    RegisterRequest, RegisterResponse, UsuarioPublico,
    LoginRequest, LoginResponse,
)
from app.auth import hash_password, verify_password, create_access_token

router = APIRouter(prefix="/auth", tags=["Autenticación"])


@router.post(
    "/register",
    response_model=RegisterResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Registrar un nuevo usuario",
    description="Crea un usuario y su perfil asociado en una sola transacción.",
)
async def register(payload: RegisterRequest, db: AsyncSession = Depends(get_db)):
    password_hash = hash_password(payload.password)

    try:
        # Iniciamos transacción explícita
        async with db.begin():
            result = await db.execute(
                text(
                    "INSERT INTO usuarios (nombre, correo, password_hash) "
                    "VALUES (:nombre, :correo, :password_hash)"
                ),
                {
                    "nombre": payload.nombre,
                    "correo": payload.correo,
                    "password_hash": password_hash,
                },
            )
            nuevo_id = result.lastrowid

            await db.execute(
                text("INSERT INTO perfiles (usuario_id) VALUES (:uid)"),
                {"uid": nuevo_id},
            )

        return RegisterResponse(
            mensaje="¡Cuenta creada correctamente!",
            usuario=UsuarioPublico(
                id=nuevo_id,
                nombre=payload.nombre,
                correo=payload.correo,
            ),
        )
    except IntegrityError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ya existe una cuenta con ese correo.",
        )
    except Exception as e:
        print(f"Error al registrar usuario: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="No se pudo crear la cuenta.",
        )


@router.post(
    "/login",
    response_model=LoginResponse,
    summary="Iniciar sesión",
    description="Verifica las credenciales y devuelve un token JWT válido por 2 horas.",
)
async def login(payload: LoginRequest, db: AsyncSession = Depends(get_db)):
    try:
        result = await db.execute(
            text(
                "SELECT id, nombre, correo, password_hash "
                "FROM usuarios WHERE correo = :correo LIMIT 1"
            ),
            {"correo": payload.correo},
        )
        row = result.mappings().first()

        if row is None or not verify_password(payload.password, row["password_hash"]):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Correo o contraseña incorrectos.",
            )

        token = create_access_token(row["id"], row["correo"])

        return LoginResponse(
            mensaje="Inicio de sesión correcto.",
            token=token,
            usuario=UsuarioPublico(
                id=row["id"],
                nombre=row["nombre"],
                correo=row["correo"],
            ),
        )
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error al iniciar sesión: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="No se pudo iniciar sesión.",
        )