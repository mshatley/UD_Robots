from fastapi import APIRouter, Query, HTTPException
from fastapi.responses import StreamingResponse
from typing import Dict, Any, List, Tuple
from datetime import datetime
import json, csv, io

from api.db import get_conn

router = APIRouter(tags=["export"])

# ---- Allowlist mappings (source -> table + allowed fields) ----
TABLES: Dict[str, Dict[str, Any]] = {
    "aair_macr": {
        "table": "AAIR_MACR",
        "fields": ["id", "macr", "number", "date", "type", "serial", "aair_group", "squadron", "pilot"],
        "q_like": ["pilot", "type", "serial", "macr", "squadron"],
        "default_order": "date DESC, macr ASC",
    },
    "abmc": {
        "table": "ABMC_list",
        "fields": [
            "id","last_name","first_name","middle_name","suffix","rank","service_number","serial_number",
            "unit","entry_state","death_date","plot","row","grave","court","wall","crypt",
            "memorialized_location","cemetary","awards","service","war","notes"
        ],
        "q_like": ["last_name","first_name","middle_name","unit","cemetary","awards","notes"],
        "default_order": "death_date DESC, last_name ASC",
    },
    "accidentreport": {
        "table": "accidentreport",
        "fields": ["id","macr","date","pilot","type","serial","location","unit"],
        "q_like": ["pilot","type","serial","macr","location","unit"],
        "default_order": "date DESC, id ASC",
    },
    "dpaa": {
        "table": "DPAA_missing",
        "fields": ["id","name","rank","serial","loss_date","unit","home_state","loss_location","service"],
        "q_like": ["name","rank","serial","unit","home_state","loss_location","service"],
        "default_order": "loss_date DESC, id ASC",
    },
    "usaaf_personnel": {
        "table": "USAAF_personnel",
        "fields": ["id","asn","firstname","lastname","rank","state","date","details"],
        "q_like": ["firstname","lastname","rank","state","asn","details"],
        "default_order": "lastname ASC, date DESC",
    },
    "usaaf_aircraft": {
        "table": "USAAF",
        "fields": ["id","year","serial","macr","notes","type"],
        "q_like": ["serial","macr","type","notes","year"],
        "default_order": "year DESC, serial ASC",
    },
    "usn_aircraft_overseas_lost": {
        "table": "USN_aircraft_overseas_lost",
        "fields": ["id","date","type","buno","squadron","from","down","area","pilot","fate"],
        "q_like": ["type","buno","squadron","from","down","area","pilot","fate"],
        "default_order": "date DESC, buno ASC",
    },
    "AAIR_Macr": {
        "table": "AAIR_MACR",
        "fields": ["id", "macr", "number", "date", "type", "serial", "aair_group", "squadron", "pilot"],
        "q_like": ["pilot", "type", "serial", "macr", "squadron"],
        "default_order": "date DESC, macr ASC",
    },
    "ABMC": {
        "table": "ABMC_list",
        "fields": [
            "id","last_name","first_name","middle_name","suffix","rank","service_number","serial_number",
            "unit","entry_state","death_date","plot","row","grave","court","wall","crypt",
            "memorialized_location","cemetary","awards","service","war","notes"
        ],
        "q_like": ["last_name","first_name","middle_name","unit","cemetary","awards","notes"],
        "default_order": "death_date DESC, last_name ASC",
    },
    "Accident Report.com": {
        "table": "accidentreport",
        "fields": ["id","macr","date","pilot","type","serial","location","unit"],
        "q_like": ["pilot","type","serial","macr","location","unit"],
        "default_order": "date DESC, id ASC",
    },
    "DPAA Missing": {
        "table": "DPAA_missing",
        "fields": ["id","name","rank","serial","loss_date","unit","home_state","loss_location","service"],
        "q_like": ["name","rank","serial","unit","home_state","loss_location","service"],
        "default_order": "loss_date DESC, id ASC",
    },
    "USAAF Aircraft": {
        "table": "USAAF",
        "fields": ["id","year","serial","macr","notes","type"],
        "q_like": ["serial","macr","type","notes","year"],
        "default_order": "year DESC, serial ASC",
    },
    "USN/USCG/USMC": {
        "table": "USN_aircraft_overseas_lost",
        "fields": ["id","date","type","buno","squadron","from","down","area","pilot","fate"],
        "q_like": ["type","buno","squadron","from","down","area","pilot","fate"],
        "default_order": "date DESC, buno ASC",
    },
    "USAAF Personnel": {
        "table": "USAAF_personnel",
        "fields": ["id","asn","firstname","lastname","rank","state","date","details"],
        "q_like": ["firstname","lastname","rank","state","asn","details"],
        "default_order": "lastname ASC, date DESC",
    },

}

# operators allowlist -> (sql_fragment_builder, expects_two_values?)
def _like(v: str) -> str: return f"%{v}%"
OPS = {
    "equals":        (lambda f, _: f"{f} = %s", False),
    "contains":      (lambda f, _: f"{f} LIKE %s", False),
    "starts_with":   (lambda f, _: f"{f} LIKE %s", False),
    "ends_with":     (lambda f, _: f"{f} LIKE %s", False),
    "on":            (lambda f, _: f"{f} = %s", False),
    "on_or_after":   (lambda f, _: f"{f} >= %s", False),
    "on_or_before":  (lambda f, _: f"{f} <= %s", False),
    "between":       (lambda f, __: f"{f} BETWEEN %s AND %s", True),
}

def build_where(source: str, q: str, filters: List[Dict[str, Any]]) -> Tuple[str, List[Any]]:
    meta = TABLES[source]
    fields = set(meta["fields"])
    clauses, params = [], []

    # free-text q
    if q:
        like = f"%{q.strip()}%"
        q_parts = [f"{col} LIKE %s" for col in meta["q_like"]]
        clauses.append("(" + " OR ".join(q_parts) + ")")
        params.extend([like] * len(meta["q_like"]))

    # structured filters
    for r in filters or []:
        field = r.get("field")
        op    = r.get("op")
        v     = (r.get("value") or "").strip()
        v2    = (r.get("value2") or "").strip()
        if not field or field not in fields:  # allowlist
            continue
        if op not in OPS:
            continue
        builder, needs_two = OPS[op]
        if op == "contains": v = _like(v)
        elif op == "starts_with": v = f"{v}%"
        elif op == "ends_with": v = f"%{v}"
        sqlfrag = builder(field, op)
        if needs_two:
            if not (v and v2):  # require both
                continue
            clauses.append(sqlfrag); params.extend([v, v2])
        else:
            if not v:
                continue
            clauses.append(sqlfrag); params.append(v)

    where = " WHERE " + " AND ".join(clauses) if clauses else ""
    return where, params

@router.get("/export/{source}")
def export_csv(
    source: str,
    q: str = Query("", max_length=100),
    filters: str = Query("", description="JSON array of {field,op,value,value2}"),
    size: int = Query(10000, ge=1, le=10000),
):
    if source not in TABLES:
        raise HTTPException(status_code=400, detail="Unknown source")
    meta = TABLES[source]
    try:
        parsed_filters = json.loads(filters) if filters else []
        if not isinstance(parsed_filters, list):
            raise ValueError
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid filters JSON")

    where, params = build_where(source, q, parsed_filters)

    cols = meta["fields"]
    sql = f"SELECT {', '.join(cols)} FROM {meta['table']}{where} ORDER BY {meta['default_order']} LIMIT %s"
    params = list(params) + [size]

    def stream():
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(cols)
        yield buf.getvalue(); buf.seek(0); buf.truncate(0)
        conn = get_conn()
        try:
            with conn.cursor() as cur:
                cur.execute(sql, params)
                while True:
                    rows = cur.fetchmany(1000)
                    if not rows:
                        break
                    for r in rows:
                        writer.writerow([r.get(c, "") if isinstance(r, dict) else r for c in cols])
                    yield buf.getvalue(); buf.seek(0); buf.truncate(0)
        finally:
            conn.close()

    filename = f"{source}_{datetime.utcnow().strftime('%Y%m%dT%H%M%SZ')}.csv"
    headers = {"Content-Disposition": f'attachment; filename="{filename}"'}
    return StreamingResponse(stream(), media_type="text/csv", headers=headers)
