import os, csv, pymysql
from pathlib import Path

# ---- Env (from .env) ----
MYSQL_HOST = os.getenv("MYSQL_HOST", "127.0.0.1")
MYSQL_PORT = int(os.getenv("MYSQL_PORT", "3306"))
MYSQL_DB   = os.getenv("MYSQL_DB",   "mia")   # lower-case matches what you created
MYSQL_USER = os.getenv("MYSQL_USER", "root")
MYSQL_PASS = os.getenv("MYSQL_PASS", "")

OUT_DIR = Path("./data/raw")
OUT_DIR.mkdir(parents=True, exist_ok=True)

# Base queries (without the ABMC cemetery/cemetary ambiguity)
QUERIES = {
    "AAIR_MACR": (
        """SELECT id, macr, number, date, type, serial, aair_group, squadron, pilot
           FROM AAIR_MACR ORDER BY date DESC LIMIT 500""",
        OUT_DIR / "aair_macr_sample.csv"
    ),
    "accidentreport": (
        """SELECT id, macr, date, pilot, type, serial, location, unit
           FROM accidentreport ORDER BY date DESC LIMIT 500""",
        OUT_DIR / "accidentreport_sample.csv"
    ),
    "DPAA_missing": (
        """SELECT id, name, rank, serial, loss_date, unit, home_state, loss_location, service
           FROM DPAA_missing ORDER BY loss_date DESC LIMIT 500""",
        OUT_DIR / "dpaa_sample.csv"
    ),
    "USAAF_personnel": (
        """SELECT id, asn, firstname, lastname, rank, state, date, details
           FROM USAAF_personnel ORDER BY lastname ASC, date DESC LIMIT 500""",
        OUT_DIR / "usaaf_personnel_sample.csv"
    ),
    "USAAF": (
        """SELECT id, year, serial, macr, notes, type
           FROM USAAF ORDER BY year DESC, serial ASC LIMIT 500""",
        OUT_DIR / "usaaf_aircraft_sample.csv"
    ),
    "USN_aircraft_overseas_lost": (
        """SELECT id, date, type, buno, squadron,
                  `from` AS from_station,
                  `down`, area, pilot, fate
           FROM USN_aircraft_overseas_lost
           ORDER BY date DESC, buno ASC
           LIMIT 500""",
        OUT_DIR / "usn_overseas_sample.csv"
    ),
}

def abmc_query(cursor) -> str:
    """Return a SELECT that aliases the cemetery column correctly for your table."""
    cursor.execute("""
        SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA=%s AND TABLE_NAME='ABMC_list'
    """, (MYSQL_DB,))
    cols = {r[0].lower() for r in cursor.fetchall()}
    if "cemetery" in cols:
        cem = "cemetery"
    elif "cemetary" in cols:
        cem = "cemetary"
    else:
        cem = None  # neither exists; omit to avoid errors
    cem_select = f", {cem} AS cemetery" if cem else ""
    return f"""
        SELECT id, last_name, first_name, middle_name, suffix, rank, service_number,
               serial_number, unit, entry_state, death_date, plot, row, grave,
               court, wall, crypt, memorialized_location
               {cem_select},
               awards, service, war, notes
        FROM ABMC_list
        ORDER BY death_date DESC, last_name ASC
        LIMIT 500
    """

def dump(cursor, sql, out_path: Path):
    cursor.execute(sql)
    rows = cursor.fetchall()
    if not rows:
        print(f"[warn] no rows for {out_path.name}")
        return
    cols = [d[0] for d in cursor.description]
    with out_path.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(cols)
        for r in rows:
            w.writerow(r)
    print(f"[ok] wrote {out_path} ({len(rows)} rows)")

def main():
    conn = pymysql.connect(
        host=MYSQL_HOST, port=MYSQL_PORT, db=MYSQL_DB,
        user=MYSQL_USER, password=MYSQL_PASS, charset="utf8mb4"
    )
    try:
        with conn.cursor() as cur:
            # ABMC first (dynamic cemetery/cemetary)
            try:
                sql = abmc_query(cur)
                dump(cur, sql, OUT_DIR / "abmc_sample.csv")
            except Exception as e:
                print(f"[err] ABMC_list: {e}")

            # The rest
            for t, (sql, outp) in QUERIES.items():
                try:
                    print(f"Sampling {t} → {outp.name}")
                    dump(cur, sql, outp)
                except Exception as e:
                    print(f"[err] {t}: {e}")
    finally:
        conn.close()

if __name__ == "__main__":
    main()
