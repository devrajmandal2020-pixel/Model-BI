# Conversational BI Dashboard

An AI-powered, full-stack web application that allows non-technical users to generate interactive, multi-chart business intelligence dashboards using nothing but natural language queries.

## ✨ Features

### Core
- **Natural Language → Multi-Chart Dashboards**: Ask a question in plain English, get a comprehensive dashboard with multiple charts, KPIs, and AI-generated insights
- **Multi-Chart Generation**: Each query produces 1-3 complementary charts for comprehensive data exploration
- **Smart Chart Selection**: LLM-driven chart type selection (bar, line, area, pie, doughnut, scatter, horizontal bar)
- **KPI Summary Cards**: Automatically generated key performance indicators with animated counters
- **AI Insights**: Business-grade text summaries generated from query results

### Bonus Features
- **CSV Upload**: Drag-and-drop CSV file upload with auto-schema detection — query any dataset
- **Follow-up Queries**: Conversational context — ask follow-up questions that reference previous queries
- **Conversation History**: Sidebar tracking all your queries with one-click replay
- **Data Table Preview**: Collapsible raw data table with pagination, SQL reveal, and column formatting

### UX & Design
- **Premium Dark Mode UI**: Glassmorphism panels, gradient accents, smooth animations
- **Loading Skeletons**: Shimmer-effect placeholders while dashboards are generating
- **Query Suggestions**: AI-generated clickable suggestion chips based on your data
- **Chart Export**: Download any chart as PNG
- **Fullscreen Mode**: Expand any chart to fullscreen for detailed viewing
- **Responsive Design**: Optimized layouts for desktop, tablet, and mobile
- **Graceful Error Handling**: Clear error messages with helpful context

## 🏗 Architecture

```
User Query (NL) → Gemini LLM → Multi-Chart JSON Config → SQL Execution → Chart Rendering
         ↓                                                    ↓
   Session History                                      KPI + Insight
```

### Tech Stack
| Layer | Technology |
|-------|-----------|
| **Frontend** | React 19, Vite 8, Chart.js, Lucide Icons |
| **Backend** | Python, FastAPI, Uvicorn |
| **LLM** | Google Gemini API (gemini-2.0-flash) |
| **Database** | SQLite + Pandas |
| **Styling** | Vanilla CSS with glassmorphism design system |

## 📁 Project Structure

```
conversational-bi/
├── backend/
│   ├── main.py              # FastAPI app with all endpoints
│   ├── gemini_service.py     # LLM integration (multi-chart, insights, suggestions)
│   ├── chart_selector.py     # Chart type validation & heuristic fallback
│   ├── database.py           # SQLite operations, CSV upload, dynamic schema
│   ├── generate_csv.py       # 500-row realistic sales dataset generator
│   ├── requirements.txt
│   └── .env                  # Gemini API key
├── frontend/
│   ├── src/
│   │   ├── App.jsx           # Main app with session/state management
│   │   ├── components/
│   │   │   ├── PromptBox.jsx            # Query input with suggestion chips
│   │   │   ├── Dashboard.jsx            # Multi-chart grid orchestrator
│   │   │   ├── ChartCard.jsx            # Individual chart with export/fullscreen
│   │   │   ├── KpiCards.jsx             # Animated KPI metrics
│   │   │   ├── DataTable.jsx            # Paginated data table with SQL toggle
│   │   │   ├── ConversationSidebar.jsx  # Query history sidebar
│   │   │   ├── CsvUploader.jsx          # Drag-and-drop file upload
│   │   │   └── LoadingSkeleton.jsx      # Shimmer loading placeholders
│   │   ├── index.css         # Complete design system
│   │   └── main.jsx
│   ├── index.html
│   └── package.json
└── README.md
```

## 🚀 Getting Started

### Prerequisites
- Python 3.11+
- Node.js 18+ & npm
- Google Gemini API key ([Get one here](https://aistudio.google.com/apikey))

### Backend Setup

```bash
cd backend

# Create and activate virtual environment
python -m venv venv
# Windows:
.\venv\Scripts\Activate.ps1
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure API key
# Edit .env and set: GEMINI_API_KEY=your_key_here

# Generate the dataset (500 rows)
python generate_csv.py

# Start the server
python main.py
# → Server runs at http://localhost:8000
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
# → App runs at http://localhost:5173
```

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|---------|-------------|
| `GET` | `/` | Health check |
| `GET` | `/schema` | Current table schema & sample data |
| `GET` | `/suggestions` | AI-generated query suggestions |
| `POST` | `/generate_dashboard` | Generate multi-chart dashboard from NL query |
| `POST` | `/upload_csv` | Upload CSV file with auto-schema detection |

### Example Request

```json
POST /generate_dashboard
{
  "query": "Show monthly revenue trends broken down by region",
  "session_id": "optional-session-id"
}
```

### Example Response

```json
{
  "session_id": "sess-abc123",
  "query": "Show monthly revenue trends broken down by region",
  "charts": [
    {
      "title": "Monthly Revenue by Region",
      "description": "Revenue trends over time for each region",
      "chart_type": "line",
      "sql": "SELECT ... FROM sales ...",
      "data": [...]
    }
  ],
  "kpis": [
    { "label": "Total Revenue", "value": 1250000 },
    { "label": "Total Orders", "value": 500 }
  ],
  "insight": "North region shows strongest Q4 growth at 45%..."
}
```

## 📊 Usage Examples

1. **Simple**: "Show revenue by region"
2. **Moderate**: "What are the monthly sales trends for 2024, broken down by product category?"
3. **Complex**: "Compare the profit margins across customer segments for Electronics and Furniture, showing the top 5 sub-categories by revenue"
4. **Follow-up**: "Now filter that to only show the East Coast"
5. **Upload**: Drop any CSV file and immediately start querying it

## 🎨 Screenshots

The app features a premium dark-mode UI with:
- Gradient animated header
- Glassmorphism card panels
- Animated KPI counters
- Interactive chart grid with export/fullscreen
- Drag-and-drop CSV uploader
- Conversation history sidebar
