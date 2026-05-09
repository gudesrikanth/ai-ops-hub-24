"""Google OAuth + JWT session for FastAPI. Includes a dev-login bypass for testing."""
import os
import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional

import jwt
from fastapi import APIRouter, HTTPException, Request, Response, Depends, Cookie
from fastapi.responses import RedirectResponse, JSONResponse
from authlib.integrations.starlette_client import OAuth
from pydantic import BaseModel

from db import users

JWT_SECRET = os.environ.get("JWT_SECRET_KEY", "insecure-default")
JWT_ALG = os.environ.get("JWT_ALGORITHM", "HS256")
JWT_EXP_MIN = int(os.environ.get("JWT_EXPIRE_MINUTES", "10080"))
FRONTEND_URL = os.environ.get("FRONTEND_URL", "http://localhost:3000")
ALLOW_DEV_LOGIN = os.environ.get("ALLOW_DEV_LOGIN", "true").lower() == "true"

oauth = OAuth()
oauth.register(
    name="google",
    client_id=os.environ.get("GOOGLE_CLIENT_ID"),
    client_secret=os.environ.get("GOOGLE_CLIENT_SECRET"),
    server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
    client_kwargs={"scope": "openid email profile"},
)

router = APIRouter(prefix="/api/auth", tags=["auth"])


class User(BaseModel):
    id: str
    email: str
    name: str = ""
    picture: Optional[str] = None


def _create_token(payload: dict) -> str:
    data = payload.copy()
    data["exp"] = datetime.now(timezone.utc) + timedelta(minutes=JWT_EXP_MIN)
    return jwt.encode(data, JWT_SECRET, algorithm=JWT_ALG)


def _decode_token(token: str) -> Optional[dict]:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
    except jwt.PyJWTError:
        return None


async def _upsert_user(email: str, name: str = "", picture: Optional[str] = None) -> User:
    now = datetime.now(timezone.utc).isoformat()
    existing = await users.find_one({"email": email})
    if existing:
        await users.update_one({"email": email}, {"$set": {"name": name or existing.get("name", ""),
                                                              "picture": picture, "updated_at": now}})
        return User(id=existing["_id"], email=email, name=name or existing.get("name", ""), picture=picture)
    uid = str(uuid.uuid4())
    await users.insert_one({"_id": uid, "email": email, "name": name, "picture": picture,
                            "created_at": now, "updated_at": now})
    return User(id=uid, email=email, name=name, picture=picture)


def _set_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=JWT_EXP_MIN * 60,
        path="/",
    )


async def get_current_user(request: Request, access_token: Optional[str] = Cookie(default=None)) -> User:
    token = access_token
    if not token:
        auth_header = request.headers.get("authorization", "")
        if auth_header.lower().startswith("bearer "):
            token = auth_header.split(" ", 1)[1]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = _decode_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return User(id=payload["sub"], email=payload["email"], name=payload.get("name", ""), picture=payload.get("picture"))


async def get_optional_user(request: Request, access_token: Optional[str] = Cookie(default=None)) -> Optional[User]:
    try:
        return await get_current_user(request, access_token)
    except HTTPException:
        return None


@router.get("/google/login")
async def google_login(request: Request):
    redirect_uri = os.environ.get("GOOGLE_REDIRECT_URI")
    return await oauth.google.authorize_redirect(request, redirect_uri)


@router.get("/google/callback")
async def google_callback(request: Request):
    try:
        token = await oauth.google.authorize_access_token(request)
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"OAuth failed: {e}")

    info = token.get("userinfo")
    if not info:
        try:
            info = await oauth.google.parse_id_token(request, token)
        except Exception:
            info = None
    if not info:
        raise HTTPException(status_code=401, detail="Could not retrieve user info")

    user = await _upsert_user(
        email=info["email"],
        name=info.get("name") or info.get("email", "").split("@")[0],
        picture=info.get("picture"),
    )
    jwt_token = _create_token({"sub": user.id, "email": user.email, "name": user.name, "picture": user.picture})

    response = RedirectResponse(url=f"{FRONTEND_URL}/dashboard")
    _set_cookie(response, jwt_token)
    return response


class DevLoginBody(BaseModel):
    email: Optional[str] = None
    name: Optional[str] = None


@router.post("/dev-login")
async def dev_login(body: DevLoginBody, response: Response):
    if not ALLOW_DEV_LOGIN:
        raise HTTPException(status_code=403, detail="Dev login disabled")
    email = (body.email or "dev@aiopshub.local").strip().lower()
    name = body.name or email.split("@")[0]
    user = await _upsert_user(email=email, name=name)
    jwt_token = _create_token({"sub": user.id, "email": user.email, "name": user.name})
    _set_cookie(response, jwt_token)
    return {"user": user.model_dump(), "token": jwt_token}


@router.get("/me")
async def me(user: User = Depends(get_current_user)):
    return user


@router.post("/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    return {"ok": True}
