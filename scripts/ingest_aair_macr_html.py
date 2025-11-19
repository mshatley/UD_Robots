import os
import pymysql
import pandas as pd
from bs4 import BeautifulSoup
from pathlib import Path

# DB env (same as extract_samples.py)
MYSQL_HOST = os.getenv("MYSQL_HOST", "localhost")
MYSQL_PORT = int(os.getenv("MYSQL_PORT", "3306"))
MYSQL_DB   = os.getenv("MYSQL_DB",   "mia")
MYSQL_USER = os.getenv("MYSQL_USER", "miauser")
MYSQL_PASS = os.getenv("MYSQL_PASS", "")

RAW_DIR = Path("./data/raw_html")
FILE = RAW_DIR / "43JanMACR.htm"

def main():
    with open(FILE, "r", encoding="latin-1") as f:
        soup = BeautifulSoup(f, "lxml")

    # Grab all rows
    rows = []
    for tr in soup.find_all("tr")[1:]:  # skip header
        cols = [td.get_text(strip=True) for td in tr.find_all("td")]
        if cols and any(cols):
            rows.append(cols)

    df = pd.DataFrame(rows, columns=[
        "macr", "number", "date", "type",
        "serial", "aair_group", "squadron", "pilot"
    ])

    print(df.head())  # sanity check

    conn = pymysql.connect(
        host=MYSQL_HOST, port=MYSQL_PORT, db=MYSQL_DB,
        user=MYSQL_USER, password=MYSQL_PASS, charset="utf8mb4"
    )
    try:
        with conn.cursor() as cur:
            for _, r in df.iterrows():
                cur.execute(
                    """INSERT INTO AAIR_MACR
                       (macr, number, date, type, serial, aair_group, squadron, pilot)
                       VALUES (%s,%s,%s,%s,%s,%s,%s,%s)""",
                    tuple(r.fillna("").tolist())
                )
        conn.commit()
    finally:
        conn.close()

if __name__ == "__main__":
    main()
