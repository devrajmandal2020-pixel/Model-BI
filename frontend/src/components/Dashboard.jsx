import React, { useState } from 'react';
import ChartCard from './ChartCard';
import KpiCards from './KpiCards';
import DataTable from './DataTable';
import { Lightbulb, AlertCircle } from 'lucide-react';

export default function Dashboard({ data, error, isLoading }) {
  const [fullscreenChart, setFullscreenChart] = useState(null);

  if (error) {
    return (
      <div className="error-msg fade-in">
        <AlertCircle size={24} />
        <div>
          <strong>Error generating dashboard</strong>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const charts = data.charts || [];
  const kpis = data.kpis || [];
  const insight = data.insight || '';
  const validCharts = charts.filter(c => !c.error && c.data && c.data.length > 0);

  if (validCharts.length === 0 && kpis.length === 0) {
    return (
      <div className="empty-dashboard glass-panel fade-in">
        <p>No data was returned for this query. Try a different question.</p>
      </div>
    );
  }

  const handleToggleFullscreen = (index) => {
    setFullscreenChart(fullscreenChart === index ? null : index);
  };

  return (
    <div className="dashboard-content fade-in">
      {/* KPI Cards */}
      {kpis.length > 0 && <KpiCards kpis={kpis} />}

      {/* Charts Grid */}
      {validCharts.length > 0 && (
        <div className={`charts-grid ${validCharts.length === 1 ? 'charts-single' : ''}`}>
          {validCharts.map((chart, i) => (
            <ChartCard
              key={i}
              chart={chart}
              index={i}
              isFullscreen={fullscreenChart === i}
              onToggleFullscreen={handleToggleFullscreen}
            />
          ))}
        </div>
      )}

      {/* AI Insight */}
      {insight && (
        <div className="insight-card glass-panel fade-in-up">
          <h3><Lightbulb size={20} /> AI Insight</h3>
          <p>{insight}</p>
        </div>
      )}

      {/* Data Table */}
      <DataTable charts={charts} />

      {/* Fullscreen Overlay */}
      {fullscreenChart !== null && (
        <div className="fullscreen-overlay" onClick={() => setFullscreenChart(null)}>
          <div className="fullscreen-chart-container" onClick={(e) => e.stopPropagation()}>
            <ChartCard
              chart={validCharts[fullscreenChart]}
              index={fullscreenChart}
              isFullscreen={true}
              onToggleFullscreen={handleToggleFullscreen}
            />
          </div>
        </div>
      )}
    </div>
  );
}
