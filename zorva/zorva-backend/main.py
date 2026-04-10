from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from config import get_settings
from database import engine
from database.migrations import create_all_tables
from ml.gigscore_model import train_or_load_model
from routers import auth, collective, demo, family, fatigue, gigscore, income, insurance, legal, location, optimiser, payments, schemes, sos, support, worker
from seed import seed_demo_data
from services.common import success_response


settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    train_or_load_model()
    await create_all_tables(engine)
    from database import AsyncSessionLocal

    async with AsyncSessionLocal() as session:
        await seed_demo_data(session)
    yield


app = FastAPI(title=settings.app_name, version=settings.version, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/auth")
app.include_router(income.router, prefix="/income")
app.include_router(gigscore.router, prefix="/gigscore")
app.include_router(worker.router, prefix="/worker")
app.include_router(optimiser.router, prefix="/optimiser")
app.include_router(insurance.router, prefix="/insurance")
app.include_router(payments.router, prefix="/payments")
app.include_router(legal.router, prefix="/legal")
app.include_router(sos.router, prefix="/sos")
app.include_router(location.router, prefix="/location")
app.include_router(fatigue.router, prefix="/fatigue")
app.include_router(schemes.router, prefix="/schemes")
app.include_router(family.router, prefix="/family")
app.include_router(collective.router, prefix="/collective")
app.include_router(support.router, prefix="/support")
app.include_router(demo.router, prefix="/demo")


@app.get("/health")
async def health():
    return {"status": "ok", "version": "1.0.0", "product": "Zorva"}


@app.exception_handler(Exception)
async def global_exception_handler(_: Request, exc: Exception):
    return JSONResponse(status_code=500, content={"success": False, "data": {}, "message": str(exc)})


@app.exception_handler(HTTPException)
async def http_exception_handler(_: Request, exc: HTTPException):
    if isinstance(exc.detail, dict) and {"success", "data", "message"} <= set(exc.detail.keys()):
        return JSONResponse(status_code=exc.status_code, content=exc.detail)
    return JSONResponse(status_code=exc.status_code, content={"success": False, "data": {}, "message": str(exc.detail)})
