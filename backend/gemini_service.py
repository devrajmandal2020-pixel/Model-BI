import os
import json
import re
from dotenv import load_dotenv

load_dotenv()

from google import genai          # type: ignore  (new google-genai SDK)
from google.genai import types    # type: ignore
from groq import Groq             # type: ignore
from database import get_schema, get_active_table, get_table_info  # type: ignore
from typing import Any

# Gemini 2.5 Flash — using the new google-genai SDK
# Use a non-preview model name that is supported by generate_content.
MODEL = 'gemini-2.5-flash'


def _get_client() -> genai.Client:
    api_key = os.environ.get("GEMINI_API_KEY", "")
    if not api_key or api_key == "your_gemini_api_key_here":
        raise ValueError("GEMINI_API_KEY is missing or invalid in .env file. Please add a valid Gemini API key.")
    return genai.Client(api_key=api_key)


def _groq_fallback(prompt: str) -> str:
    """
    Fallback to Groq's chat completions API when Gemini is unavailable.
    Uses GROQ_API_KEY from the environment and the openai/gpt-oss-120b model.
    """
    api_key = os.environ.get("GROQ_API_KEY", "")
    if not api_key:
        raise ValueError(
            "Gemini API is unavailable and GROQ_API_KEY is not configured. "
            "To use Groq, sign up at https://console.groq.com, create an API key, "
            "set GROQ_API_KEY in backend/.env, then restart the backend. "
            "You can also consider other providers like OpenAI (https://platform.openai.com, models such as gpt-4.1 or gpt-4o), "
            "Anthropic (https://console.anthropic.com, Claude models), or DeepSeek (https://api-docs.deepseek.com) "
            "by wiring their APIs in a similar way."
        )

    try:
        client = Groq(api_key=api_key)
        completion = client.chat.completions.create(
            model="openai/gpt-oss-120b",
            messages=[
                {
                    "role": "system",
                    "content": "You are a helpful data analytics assistant that answers clearly and concisely.",
                },
                {
                    "role": "user",
                    "content": prompt,
                },
            ],
            temperature=0.2,
            max_completion_tokens=4096,
            top_p=1,
            stream=False,
        )
    except Exception as http_err:
        raise ValueError(
            "Gemini API is unavailable and Groq fallback returned an HTTP error. "
            "Verify that your GROQ_API_KEY is correct and that the model 'openai/gpt-oss-120b' "
            "is available to your account in the Groq console (https://console.groq.com). "
            f"Underlying Groq error: {http_err}"
        )

    choices = getattr(completion, "choices", [])
    if choices and getattr(choices[0], "message", None):
        # Groq's Python client returns a ChatCompletionMessage object; use the content attribute.
        content = getattr(choices[0].message, "content", "")
        return (content or "").strip()

    raise ValueError(
        "Gemini API is unavailable and Groq fallback did not return any choices. "
        "Check your Groq usage at https://console.groq.com. "
        "You can also swap in another provider like OpenAI, Anthropic, or DeepSeek."
    )


def generate_with_fallback(prompt: str) -> str:
    """Call Gemini 2.5 Flash with the new google-genai SDK, with Groq as a fallback."""
    client = _get_client()
    try:
        print(f"  Calling model: {MODEL}")
        response = client.models.generate_content(
            model=MODEL,
            contents=prompt,
        )
        print(f"  ✓ Response received from Gemini")
        return response.text
    except Exception as e:
        error_str = str(e)
        if "429" in error_str or "quota" in error_str.lower():
            print("  Gemini quota/rate limit hit, attempting Groq fallback...")
            # Try Groq fallback; if it fails, surface a detailed ValueError
            return _groq_fallback(prompt)
        # For non-quota errors, keep existing behavior
        raise



def generate_dashboard_config(query: str, history: list[dict[str, str]] | None = None) -> dict[str, Any]:
    """
    Main LLM function: Takes a natural language query and returns a structured
    dashboard config with multiple chart specifications.
    """
    schema = get_schema()
    table = get_active_table()

    # Build conversation context for follow-ups
    history_context = ""
    if history and len(history) > 0:
        history_context = "\n\nConversation History (use for context on follow-up queries):\n"
        for h in history[-5:]:  # Last 5 exchanges max
            history_context += f"User: {h.get('query', '')}\n"
            if h.get('sql'):
                history_context += f"SQL Used: {h.get('sql', '')}\n"
            history_context += "---\n"

    prompt = f"""You are an expert data analyst and dashboard designer.
Your job is to convert natural language questions into a dashboard configuration,
using ONLY the columns that actually exist in the active table.

DATABASE SCHEMA:
{schema}

TABLE NAME: {table}
{history_context}

USER QUERY: "{query}"

INSTRUCTIONS:
1. Generate 1 to 3 SQL queries that together answer the user's question comprehensively.
2. For each query, choose the most appropriate chart type from: bar, line, pie, doughnut, area, scatter, horizontal_bar
3. Give each chart a short descriptive title and a one-line description.
4. If the user's query is a follow-up (references "this", "that", "filter", "now show"), use the conversation history to understand context.
5. ONLY use columns that exist in the schema for the active table `{table}`. NEVER invent column names or data.
6. If the user mentions a column or ID that does not exist in the schema (for example \"order id\" when only \"order_id\" exists, or a completely missing column),
   DO NOT guess. Instead:
   - Set a clear message in \"error\" that:
     - States the active table name you are querying.
     - Lists all available columns for that table.
     - Explains briefly why the original request cannot be answered exactly.
     - Suggests 2-3 example questions that WOULD work using the existing columns.
   - Leave \"charts\" and \"kpis\" as empty arrays in that case.
7. If the query cannot be answered with the available data for any other reason, set \"error\" in the response and explain why,
   again mentioning the active table name and the available columns you used.

CHART TYPE GUIDELINES:
- Time series / trends → "line" or "area"
- Category comparison → "bar" or "horizontal_bar"
- Parts of a whole / proportions → "pie" or "doughnut"
- Correlation between two numeric fields → "scatter"
- Rankings / top-N → "horizontal_bar"

OUTPUT FORMAT (strict JSON, no markdown, no explanation):
{{
  "charts": [
    {{
      "sql": "SELECT ...",
      "chart_type": "bar",
      "title": "Revenue by Region",
      "description": "Compares total revenue across regions"
    }}
  ],
  "kpis": [
    {{
      "label": "Total Revenue",
      "sql": "SELECT SUM(revenue) as value FROM {table}"
    }},
    {{
      "label": "Total Orders",
      "sql": "SELECT COUNT(*) as value FROM {table}"
    }}
  ],
  "error": null
}}

If the query CANNOT be answered, return:
{{
  "charts": [],
  "kpis": [],
  "error": "Explanation of why the query cannot be answered with available data, including the active table name and available columns"
}}

RESPOND WITH ONLY THE JSON. NO MARKDOWN FENCES. NO EXPLANATION."""

    try:
        raw = generate_with_fallback(prompt).strip()

        # Clean markdown fences if present
        raw = re.sub(r'^```(?:json)?\s*', '', raw)
        raw = re.sub(r'\s*```$', '', raw)

        try:
            # First attempt: direct JSON parse
            config = json.loads(raw)
            return config
        except json.JSONDecodeError as e:
            # Fallback: strip problematic control characters and retry once
            print(f"JSON parse error from Gemini (will attempt cleanup): {e}")
            cleaned = re.sub(r'[\x00-\x08\x0b-\x0c\x0e-\x1f]', ' ', raw)
            try:
                config = json.loads(cleaned)
                return config
            except json.JSONDecodeError as e2:
                print(f"JSON parse error after cleanup: {e2}")
                # Give the user a more helpful error that exposes table + columns
                info = get_table_info()
                cols = [c.get("name") for c in info.get("columns", [])] if isinstance(info, dict) else []
                return {
                    "charts": [],
                    "kpis": [],
                    "error": (
                        "Failed to parse AI response into valid JSON, even after cleanup. "
                        f"Active table: {info.get('table_name', table) if isinstance(info, dict) else table}. "
                        f"Available columns: {cols}. "
                        "Please try rephrasing your question to reference only these columns, "
                        "or simplify the request (for example: 'show all rows', 'show revenue by region')."
                    ),
                }
    except ValueError as ve:
        raise ve
    except Exception as e:
        print(f"Error generating dashboard config: {e}")
        return {"charts": [], "kpis": [], "error": f"AI service error: {str(e)}"}


def generate_insight(query: str, all_chart_data: list[dict[str, Any]]) -> str:
    """Generate a comprehensive insight paragraph based on all the chart data."""
    # Summarize data for the prompt
    data_summary = []
    for i, chart in enumerate(all_chart_data):
        title = chart.get("title", f"Chart {i+1}")
        data_rows = chart.get("data", [])[:10]
        data_summary.append(f"### {title}\nData: {data_rows}")

    data_text = "\n".join(data_summary)

    prompt = f"""You are a senior business analyst. Based on the data results below, provide 2-3 sentences of 
actionable business insight. Be specific with numbers. Highlight key trends, anomalies, or opportunities.

Original Query: {query}

Data Results:
{data_text}

Write a concise, professional insight paragraph (2-3 sentences max). Do NOT use markdown formatting."""

    try:
        return generate_with_fallback(prompt).strip()
    except Exception as e:
        print(f"Error generating insight: {e}")
        return ""


def generate_suggestions(schema: str) -> list[str]:
    """Generate query suggestions based on the current schema."""
    prompt = f"""Based on this database schema, suggest exactly 6 interesting natural language questions 
a business executive might ask. Make them progressively complex.

Schema:
{schema}

Return ONLY a JSON array of 6 strings. No markdown. No explanation.
Example: ["What is the total revenue?", "Show monthly revenue trend"]"""

    try:
        raw = generate_with_fallback(prompt).strip()
        raw = re.sub(r'^```(?:json)?\s*', '', raw)
        raw = re.sub(r'\s*```$', '', raw)
        suggestions = json.loads(raw)
        if isinstance(suggestions, list):
            return [str(s) for s in suggestions[:6]]
        return []
    except Exception as e:
        print(f"Error generating suggestions: {e}")
        return [
            "Show total revenue by region",
            "What are the monthly sales trends?",
            "Which product category generates the most profit?",
            "Compare revenue across customer segments",
            "Show top 10 orders by revenue",
            "What is the average discount by product category?"
        ]
