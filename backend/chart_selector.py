"""
Chart type selection utilities.
Serves as a fallback/validator when the LLM provides chart types.
"""

VALID_CHART_TYPES = {"bar", "line", "pie", "doughnut", "area", "scatter", "horizontal_bar"}


def validate_chart_type(chart_type: str) -> str:
    """Validate and normalize a chart type string."""
    normalized = chart_type.lower().strip().replace(" ", "_")
    if normalized in VALID_CHART_TYPES:
        return normalized
    return select_chart_type_heuristic([], "")


def select_chart_type(data: list, query: str) -> str:
    """Main entry point — validate LLM suggestion or fall back to heuristic."""
    return select_chart_type_heuristic(data, query)


def select_chart_type_heuristic(data: list, query: str) -> str:
    """Heuristic-based chart type selection as fallback."""
    if not data or len(data) == 0:
        return "bar"

    first_row = data[0]
    keys = list(first_row.keys())

    # Detect data types
    has_date = any(
        'date' in k.lower() or 'year' in k.lower() or 'month' in k.lower()
        for k in keys
    )
    numeric_keys = [k for k in keys if isinstance(first_row[k], (int, float))]
    string_keys = [k for k in keys if isinstance(first_row[k], str) and 'date' not in k.lower()]

    query_lower = query.lower()

    # Query keyword heuristics
    if "trend" in query_lower or "over time" in query_lower or "monthly" in query_lower:
        return "area"
    if "distribution" in query_lower or "proportion" in query_lower or "percentage" in query_lower or "share" in query_lower:
        if len(data) <= 6:
            return "doughnut"
        return "pie"
    if "compare" in query_lower or "vs" in query_lower or "versus" in query_lower:
        return "bar"
    if "top" in query_lower or "rank" in query_lower or "best" in query_lower or "worst" in query_lower:
        return "horizontal_bar"
    if "correlation" in query_lower or "relationship" in query_lower:
        if len(numeric_keys) >= 2:
            return "scatter"

    # Data structure heuristics
    if has_date and len(numeric_keys) >= 1:
        return "line"
    if len(string_keys) == 1 and len(numeric_keys) == 1:
        if len(data) <= 6:
            return "doughnut"
        return "bar"
    if len(numeric_keys) >= 2 and len(string_keys) <= 1:
        return "scatter"

    # Default
    return "bar"
