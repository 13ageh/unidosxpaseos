import re
from pydantic import BaseModel, EmailStr, Field, field_validator

EMAIL_REGEX = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


class RegisterRequest(BaseModel):
    nombre: str = Field(..., min_length=1, max_length=100)
    correo: EmailStr
    password: str = Field(..., min_length=8)

    @field_validator("nombre")
    @classmethod
    def validar_nombre(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("El nombre es obligatorio.")
        return v

    @field_validator("correo")
    @classmethod
    def validar_correo(cls, v: str) -> str:
        v = v.strip().lower()
        if not EMAIL_REGEX.match(v):
            raise ValueError("El correo electrónico no es válido.")
        return v

    @field_validator("password")
    @classmethod
    def validar_password(cls, v: str) -> str:
        if len(v.encode("utf-8")) > 72:
            raise ValueError("La contraseña es demasiado larga.")
        return v


class LoginRequest(BaseModel):
    correo: EmailStr
    password: str

    @field_validator("correo")
    @classmethod
    def normalizar_correo(cls, v: str) -> str:
        return v.strip().lower()


class UsuarioPublico(BaseModel):
    id: int
    nombre: str
    correo: EmailStr


class RegisterResponse(BaseModel):
    mensaje: str
    usuario: UsuarioPublico


class LoginResponse(BaseModel):
    mensaje: str
    token: str
    usuario: UsuarioPublico