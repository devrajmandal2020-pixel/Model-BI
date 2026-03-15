import sqlite3
import pandas as pd  # type: ignore
import os
import io
from typing import Any, Optional

DB_PATH = "sales.db"
CSV_PATH = "sales.csv"

# Track current active table name (changes when user uploads CSV)
_active_table = "sales"


def get_active_table() -> str:
    return _active_table


def set_active_table(name: str):
    global _active_table
    _active_table = name


def init_db():
    """Load the default CSV and populate SQLite database."""
    if not os.path.exists(CSV_PATH):
        raise FileNotFoundError(f"Dataset {CSV_PATH} not found.")

    df = pd.read_csv(CSV_PATH)
    conn = sqlite3.connect(DB_PATH)
    df.to_sql("sales", conn, if_exists="replace", index=False)
    conn.commit()
    conn.close()
    set_active_table("sales")
    print(f"Database initialized with 'sales' table ({len(df)} rows).")


def init_db_from_upload(file_bytes: bytes, filename: str) -> dict[str, Any]:
    """Initialize database from an uploaded CSV file. Auto-detects schema."""
    try:
        # Derive table name from filename
        table_name = os.path.splitext(filename)[0].lower()
        table_name = "".join(c if c.isalnum() or c == "_" else "_" for c in table_name)

        # Try multiple encodings — many CSVs are not UTF-8
        df = None
        for encoding in ['utf-8-sig', 'utf-8', 'latin-1', 'cp1252', 'iso-8859-1']:
            try:
                df = pd.read_csv(io.BytesIO(file_bytes), encoding=encoding)
                print(f"  CSV decoded with encoding: {encoding}")
                break
            except (UnicodeDecodeError, Exception):
                continue

        if df is None:
            return {"success": False, "error": "Could not decode the CSV file. Please save it as UTF-8 and try again."}

        if df.empty:
            return {"success": False, "error": "Uploaded CSV is empty."}

        conn = sqlite3.connect(DB_PATH)
        df.to_sql(table_name, conn, if_exists="replace", index=False)
        conn.commit()
        conn.close()

        set_active_table(table_name)

        # Build schema info
        schema_info = []
        for col in df.columns:
            dtype = str(df[col].dtype)
            if "int" in dtype:
                sql_type = "INTEGER"
            elif "float" in dtype:
                sql_type = "REAL"
            else:
                sql_type = "TEXT"
            schema_info.append({"column": col, "type": sql_type})

        return {
            "success": True,
            "table_name": table_name,
            "columns": schema_info,
            "row_count": len(df),
            "sample_data": df.head(5).to_dict(orient="records"),
        }
    except Exception as e:
        return {"success": False, "error": str(e)}


def execute_query(query: str) -> dict[str, Any]:
    """Execute a SQL query and return results as list of dicts."""
    try:
        conn = sqlite3.connect(DB_PATH)
        df = pd.read_sql_query(query, conn)
        conn.close()
        return {
            "success": True,
            "data": df.to_dict(orient="records"),
            "columns": df.columns.tolist(),
            "row_count": len(df),
        }
    except Exception as e:
        return {"success": False, "error": str(e)}


def get_schema() -> str:
    """Return the schema of the active table by introspecting the database."""
    table = get_active_table()
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()

        # Get column info
        cursor.execute(f"PRAGMA table_info({table})")
        columns = cursor.fetchall()

        # Get row count
        cursor.execute(f"SELECT COUNT(*) FROM {table}")
        row_count = cursor.fetchone()[0]

        # Get sample values for context
        cursor.execute(f"SELECT * FROM {table} LIMIT 3")
        sample_rows = cursor.fetchall()
        col_names = [desc[0] for desc in cursor.description]

        conn.close()

        schema_parts = [f"Table: {table}"]
        schema_parts.append(f"Total Rows: {row_count}")
        schema_parts.append("Columns:")

        for col in columns:
            col_name = col[1]
            col_type = col[2]
            schema_parts.append(f"  - {col_name} ({col_type})")

        # Add sample values for better LLM context
        schema_parts.append("\nSample Data (first 3 rows):")
        for row in sample_rows:
            row_dict = dict(zip(col_names, row))
            schema_parts.append(f"  {row_dict}")

        # Get distinct values for text columns (helps LLM understand domains)
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        for col in columns:
            if col[2] == "TEXT" or col[2] == "":
                col_name = col[1]
                try:
                    cursor.execute(f"SELECT DISTINCT {col_name} FROM {table} LIMIT 20")
                    distinct_vals = [row[0] for row in cursor.fetchall()]
                    if len(distinct_vals) <= 20:
                        schema_parts.append(f"\nDistinct values for '{col_name}': {distinct_vals}")
                except Exception:
                    pass
        conn.close()

        return "\n".join(schema_parts)
    except Exception as e:
        # Fallback to hardcoded schema
        return f'''
    Table: {table}
    Columns: Unable to introspect schema. Error: {e}
    '''


def get_table_info() -> dict[str, Any]:
    """Get table info for the API schema endpoint."""
    table = get_active_table()
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()

        cursor.execute(f"PRAGMA table_info({table})")
        columns = cursor.fetchall()

        cursor.execute(f"SELECT COUNT(*) FROM {table}")
        row_count = cursor.fetchone()[0]

        cursor.execute(f"SELECT * FROM {table} LIMIT 5")
        sample_rows = cursor.fetchall()
        col_names = [desc[0] for desc in cursor.description]

        conn.close()

        col_info = []
        for col in columns:
            col_info.append({"name": col[1], "type": col[2]})

        sample_data = []
        for row in sample_rows:
            sample_data.append(dict(zip(col_names, row)))

        return {
            "table_name": table,
            "columns": col_info,
            "row_count": row_count,
            "sample_data": sample_data,
        }
    except Exception as e:
        return {"table_name": table, "error": str(e)}
