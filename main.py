from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
import os

from backend.database import database
from backend.services.cache import cache_close
from backend.routers.stocks import router as stocks_router, build_search_index
from backend.routers.assets import router as assets_router
from backend.routers.market_data import router as market_data_router
from backend.routers.portfolio import router as portfolio_router
from backend.routers.trading import router as trading_router
from backend.routers.strategies import router as strategies_router

app = FastAPI(title="Investment App", version="1.3.0")

app.mount("/static", StaticFiles(directory="frontend/build/static"), name="static")

origins = [
    "http://localhost:8000",
    "http://localhost:3000",
    "https://stock-indicators.com",
    "https://www.stock-indicators.com",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(stocks_router)
app.include_router(assets_router)
app.include_router(market_data_router)
app.include_router(portfolio_router)
app.include_router(trading_router)
app.include_router(strategies_router)


@app.on_event("startup")
async def startup():
    await database.connect()
    await build_search_index()


@app.on_event("shutdown")
async def shutdown():
    await database.disconnect()
    cache_close()


@app.get("/", response_class=HTMLResponse)
async def serve_react_app():
    with open(os.path.join("frontend/build", "index.html")) as f:
        return f.read()


@app.get("/{full_path:path}", response_class=HTMLResponse)
async def catch_all(full_path: str):
    with open(os.path.join("frontend/build", "index.html")) as f:
        return f.read()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
