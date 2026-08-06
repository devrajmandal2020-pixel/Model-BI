import uuid
import math
from fastapi import FastAPI, HTTPException, UploadFile, File  # type: ignore
from fastapi.middleware.cors import CORSMiddleware  # type: ignore
from fastapi.staticfiles import StaticFiles  # type: ignore
from fastapi.responses import FileResponse  # type: ignore
from pydantic import BaseModel  # type: ignore
from typing import Optional
import os
from pathlib import Path
from dotenv import load_dotenv  # type: ignore

from database import init_db, execute_query, get_schema, get_table_info, init_db_from_upload  # type: ignore
from gemini_service import generate_dashboard_config, generate_insight, generate_suggestions  # type: ignore
from chart_selector import validate_chart_type, select_chart_type  # type: ignore

load_dotenv()

app = FastAPI(title="Conversational BI Dashboard API")

# In-memory session store for conversation history
sessions: dict[str, list[dict]] = {}


# Initialize DB on startup
@app.on_event("startup")
def startup_event():
    init_db()


# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class QueryRequest(BaseModel):
    query: str
    session_id: Optional[str] = None


@app.get("/api/health")
def read_root():
    return {"status": "ok", "message": "Conversational BI API is running"}


@app.get("/api/schema")
def get_current_schema():
    """Return current table schema and sample data."""
    info = get_table_info()
    return info


@app.get("/api/suggestions")
def get_query_suggestions():
    """Return AI-generated query suggestions based on current schema."""
    schema = get_schema()
    suggestions = generate_suggestions(schema)
    return {"suggestions": suggestions}


@app.post("/api/upload_csv")
async def upload_csv(file: UploadFile = File(...)):
    """Upload a CSV file and auto-detect its schema."""
    if not file.filename or not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are supported.")

    contents = await file.read()

    if len(contents) > 10 * 1024 * 1024:  # 10MB limit
        raise HTTPException(status_code=400, detail="File too large. Max 10MB.")

    result = init_db_from_upload(contents, file.filename)

    if not result.get("success"):
        raise HTTPException(status_code=400, detail=result.get("error", "Upload failed."))

    return result


def _sanitize_for_json(value):
    """
    Ensure all values in the response are JSON-serializable.
    Replace NaN/inf floats with None so starlette/json.dumps won't crash.
    """
    if isinstance(value, float):
        if math.isnan(value) or math.isinf(value):
            return None
        return value
    if isinstance(value, dict):
        return {k: _sanitize_for_json(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_sanitize_for_json(v) for v in value]
    return value


@app.post("/api/generate_dashboard")
async def generate_dashboard(request: QueryRequest):
    query = request.query
    session_id = request.session_id

    if not query:
        raise HTTPException(status_code=400, detail="Query is required")

    # Get or create session
    if not session_id:
        session_id = str(uuid.uuid4())

    if session_id not in sessions:
        sessions[session_id] = []

    history = sessions[session_id]

    print(f"\n{'='*60}")
    print(f"Session: {session_id}")
    print(f"Query: {query}")
    print(f"History length: {len(history)}")

    # 1. Generate dashboard config from LLM
    try:
        config = generate_dashboard_config(query, history)
    except ValueError as ve:
        return {"error": str(ve), "session_id": session_id}

    # Check for LLM-reported error
    if config.get("error"):
        return {"error": config["error"], "session_id": session_id}

    charts_config = config.get("charts", [])
    kpis_config = config.get("kpis", [])

    if not charts_config:
        return {"error": "Could not generate charts for this query. Try rephrasing.", "session_id": session_id}

    # 2. Execute each chart's SQL and collect results
    charts_result = []
    all_chart_data = []

    for i, chart_cfg in enumerate(charts_config):
        sql = chart_cfg.get("sql", "")
        chart_type = validate_chart_type(chart_cfg.get("chart_type", "bar"))
        title = chart_cfg.get("title", f"Chart {i+1}")
        description = chart_cfg.get("description", "")

        print(f"  Chart {i+1}: {title}")
        print(f"  SQL: {sql}")
        print(f"  Type: {chart_type}")

        result = execute_query(sql)

        if not result.get("success"):
            print(f"  SQL Error: {result.get('error')}")
            # Skip failed queries but continue with others
            charts_result.append({
                "title": title,
                "description": description,
                "chart_type": chart_type,
                "sql": sql,
                "data": [],
                "columns": [],
                "error": result.get("error", "Query execution failed"),
            })
            continue

        data = result.get("data", [])
        if not data:
            # If LLM chart type seems wrong based on data structure, fix it
            charts_result.append({
                "title": title,
                "description": description,
                "chart_type": chart_type,
                "sql": sql,
                "data": [],
                "columns": result.get("columns", []),
                "error": "Query returned no data",
            })
            continue

        # Optionally override chart type using heuristic if LLM gave something odd
        validated_type = validate_chart_type(chart_type)
        if validated_type != chart_type:
            chart_type = select_chart_type(data, query)

        chart_result = {
            "title": title,
            "description": description,
            "chart_type": chart_type,
            "sql": sql,
            "data": data,
            "columns": result.get("columns", []),
        }
        charts_result.append(chart_result)
        all_chart_data.append({"title": title, "data": data})

    # 3. Execute KPI queries
    kpis_result = []
    for kpi_cfg in kpis_config:
        kpi_sql = kpi_cfg.get("sql", "")
        kpi_label = kpi_cfg.get("label", "Metric")
        try:
            kpi_result = execute_query(kpi_sql)
            if kpi_result.get("success") and kpi_result.get("data"):
                value = list(kpi_result["data"][0].values())[0]
                kpis_result.append({"label": kpi_label, "value": value})
        except Exception as e:
            print(f"  KPI Error ({kpi_label}): {e}")

    # 4. Generate insight from all chart data
    insight = ""
    if all_chart_data:
        insight = generate_insight(query, all_chart_data)

    # 5. Store in session history
    first_sql = charts_config[0].get("sql", "") if charts_config else ""
    sessions[session_id].append({
        "query": query,
        "sql": first_sql,
        "chart_count": len(charts_result),
    })

    # Keep session history bounded
    if len(sessions[session_id]) > 20:
        sessions[session_id] = sessions[session_id][-10:]

    print(f"  Returning {len(charts_result)} charts, {len(kpis_result)} KPIs")
    print(f"{'='*60}\n")

    response = {
        "session_id": session_id,
        "query": query,
        "charts": charts_result,
        "kpis": kpis_result,
        "insight": insight,
    }
    # Sanitize to avoid 'Out of range float values are not JSON compliant'
    return _sanitize_for_json(response)


# Serve static files (built React app)
static_dir = Path(__file__).parent / "static"
if static_dir.exists():
    # Mount static files for SPA routing
    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        """Serve SPA - return index.html for non-API routes"""
        # If it's an API route, let FastAPI handle it
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="Not found")
        
        # Try to serve the file
        file_path = static_dir / full_path
        if file_path.exists() and file_path.is_file():
            return FileResponse(file_path)
        
        # Fall back to index.html for SPA routing
        index_path = static_dir / "index.html"
        if index_path.exists():
            return FileResponse(index_path)
        
        raise HTTPException(status_code=404, detail="Not found")


if __name__ == "__main__":
    import uvicorn  # type: ignore
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run(app, host="0.0.0.0", port=port)
