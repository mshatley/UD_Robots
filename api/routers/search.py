from fastapi import APIRouter, HTTPException
from typing import Dict, Any, List
import json

from api.db import get_conn
from api.routers.export import TABLES, build_where  # reuse your existing logic

router = APIRouter(tags=["search"])


@router.post("/search")
def search_records(payload: Dict[str, Any]):
    """
    Expected payload:
    {
        "query": "string",
        "sources": ["aair_macr", "abmc"],
        "fieldFilters": {
            "aair_macr": [{field, op, value, value2}],
            "abmc": [...]
        },
        "size": 100
    }
    """

    query = (payload.get("query") or "").strip()
    sources = payload.get("sources") or []
    field_filters = payload.get("fieldFilters") or {}
    size = min(int(payload.get("size", 100)), 1000)

    if not sources:
        raise HTTPException(status_code=400, detail="No sources provided")

    results = {}

    conn = get_conn()
    try:
        with conn.cursor() as cur:
            for source in sources:
                if source not in TABLES:
                    continue

                meta = TABLES[source]
                filters = field_filters.get(source, [])

                where, params = build_where(source, query, filters)

                cols = meta["fields"]
                sql = f"""
                    SELECT {', '.join(cols)}
                    FROM {meta['table']}
                    {where}
                    ORDER BY {meta['default_order']}
                    LIMIT %s
                """

                cur.execute(sql, params + [size])
                rows = cur.fetchall()

                formatted = []
                for r in rows:
                    if isinstance(r, dict):
                        formatted.append({c: r.get(c) for c in cols})
                    else:
                        formatted.append(dict(zip(cols, r)))

                results[source] = formatted

    finally:
        conn.close()

    return results