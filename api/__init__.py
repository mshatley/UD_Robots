"""
API package initialization.
Makes `api` a Python package so imports like `from api.db import get_conn` work.
"""
from fastapi import FastAPI

app = FastAPI()
