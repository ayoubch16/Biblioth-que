from fastapi import FastAPI, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from src.core.i18n import langue_requete, traduire_detail, traduire_validation
from src.routers import private, public

app = FastAPI()


@app.exception_handler(StarletteHTTPException)
async def erreur_http(request: Request, exc: StarletteHTTPException) -> JSONResponse:
    """Traduit le message « detail » selon Accept-Language (tous les endpoints)."""
    detail = exc.detail
    if isinstance(detail, str):
        detail = traduire_detail(detail, langue_requete(request))
    return JSONResponse({"detail": detail}, status_code=exc.status_code, headers=exc.headers)


@app.exception_handler(RequestValidationError)
async def erreur_validation(request: Request, exc: RequestValidationError) -> JSONResponse:
    """Erreurs de validation (422) : messages traduits, format FastAPI conservé."""
    langue = langue_requete(request)
    erreurs = jsonable_encoder(exc.errors())
    for erreur in erreurs:
        erreur["msg"] = traduire_validation(erreur.get("msg", ""), langue)
        erreur.pop("ctx", None)
    return JSONResponse({"detail": erreurs}, status_code=422)


app.include_router(public.router)
app.include_router(private.router)
