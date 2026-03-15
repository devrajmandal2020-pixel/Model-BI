import React, { useRef } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Filler,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Line, Bar, Pie, Scatter, Doughnut } from 'react-chartjs-2';
import { Maximize2, Minimize2, Download, AlertCircle } from 'lucide-react';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Filler,
  Title,
  Tooltip,
  Legend
);

// Vibrant color palette for dark mode
const COLORS = [
  { bg: 'rgba(99, 102, 241, 0.6)', border: '#6366f1' },
  { bg: 'rgba(236, 72, 153, 0.6)', border: '#ec4899' },
  { bg: 'rgba(16, 185, 129, 0.6)', border: '#10b981' },
  { bg: 'rgba(245, 158, 11, 0.6)', border: '#f59e0b' },
  { bg: 'rgba(139, 92, 246, 0.6)', border: '#8b5cf6' },
  { bg: 'rgba(6, 182, 212, 0.6)', border: '#06b6d4' },
  { bg: 'rgba(244, 63, 94, 0.6)', border: '#f43f5e' },
  { bg: 'rgba(34, 197, 94, 0.6)', border: '#22c55e' },
];

const baseOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'top',
      labels: { color: '#e2e8f0', font: { family: "'Inter', sans-serif", size: 12 }, padding: 16 }
    },
    tooltip: {
      backgroundColor: 'rgba(15, 17, 23, 0.95)',
      titleColor: '#fff',
      bodyColor: '#e2e8f0',
      borderColor: 'rgba(99, 102, 241, 0.3)',
      borderWidth: 1,
      padding: 14,
      cornerRadius: 10,
      titleFont: { weight: 'bold', size: 13 },
      bodyFont: { size: 12 },
      displayColors: true,
      boxPadding: 6,
    }
  },
  scales: {
    x: {
      ticks: { color: '#9ba1a6', font: { size: 11 } },
      grid: { color: 'rgba(255, 255, 255, 0.04)' },
      border: { color: 'rgba(255, 255, 255, 0.1)' }
    },
    y: {
      ticks: { color: '#9ba1a6', font: { size: 11 } },
      grid: { color: 'rgba(255, 255, 255, 0.04)' },
      border: { color: 'rgba(255, 255, 255, 0.1)' }
    }
  },
  animation: {
    duration: 800,
    easing: 'easeOutQuart'
  }
};

const pieOptions = {
  ...baseOptions,
  scales: {},
  plugins: {
    ...baseOptions.plugins,
    legend: { ...baseOptions.plugins.legend, position: 'right' }
  }
};

export default function ChartCard({ chart, index, isFullscreen, onToggleFullscreen }) {
  const chartRef = useRef(null);

  if (!chart || chart.error) {
    return (
      <div className="chart-card glass-panel fade-in-up" style={{ animationDelay: `${index * 0.1}s` }}>
        <div className="chart-card-header">
          <div>
            <h3 className="chart-card-title">{chart?.title || 'Chart Error'}</h3>
            <p className="chart-card-desc">{chart?.description || ''}</p>
          </div>
        </div>
        <div className="chart-card-error">
          <AlertCircle size={20} />
          <span>{chart?.error || 'No data available'}</span>
        </div>
      </div>
    );
  }

  const { data: rawData, chart_type: chartType, title, description } = chart;
  if (!rawData || rawData.length === 0) return null;

  const keys = Object.keys(rawData[0]);
  let labelKey = keys.find(k => typeof rawData[0][k] === 'string') || keys[0];
  let valueKeys = keys.filter(k => typeof rawData[0][k] === 'number');
  if (valueKeys.length === 0) valueKeys = [keys[1] || keys[0]];

  const chartLabels = rawData.map(row => row[labelKey]);

  const datasets = valueKeys.map((key, i) => ({
    label: key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
    data: rawData.map(row => row[key]),
    backgroundColor: (chartType === 'pie' || chartType === 'doughnut')
      ? COLORS.map(c => c.bg)
      : COLORS[i % COLORS.length].bg,
    borderColor: (chartType === 'pie' || chartType === 'doughnut')
      ? COLORS.map(c => c.border)
      : COLORS[i % COLORS.length].border,
    borderWidth: 2,
    tension: 0.4,
    fill: chartType === 'area',
    pointRadius: chartType === 'line' || chartType === 'area' ? 4 : undefined,
    pointHoverRadius: chartType === 'line' || chartType === 'area' ? 7 : undefined,
  }));

  const chartDataConfig = { labels: chartLabels, datasets };

  const handleExport = () => {
    const chartInstance = chartRef.current;
    if (chartInstance) {
      const url = chartInstance.toBase64Image();
      const link = document.createElement('a');
      link.download = `${title || 'chart'}.png`;
      link.href = url;
      link.click();
    }
  };

  const renderChart = () => {
    const opts = (chartType === 'pie' || chartType === 'doughnut') ? pieOptions : {
      ...baseOptions,
      indexAxis: chartType === 'horizontal_bar' ? 'y' : 'x',
    };

    switch (chartType) {
      case 'line':
        return <Line ref={chartRef} options={opts} data={chartDataConfig} />;
      case 'area':
        return <Line ref={chartRef} options={opts} data={chartDataConfig} />;
      case 'pie':
        return <Pie ref={chartRef} options={pieOptions} data={chartDataConfig} />;
      case 'doughnut':
        return <Doughnut ref={chartRef} options={pieOptions} data={chartDataConfig} />;
      case 'scatter':
        if (valueKeys.length >= 2) {
          const scatterData = {
            datasets: [{
              label: `${valueKeys[0]} vs ${valueKeys[1]}`,
              data: rawData.map(row => ({ x: row[valueKeys[0]], y: row[valueKeys[1]] })),
              backgroundColor: COLORS[0].bg,
              borderColor: COLORS[0].border,
              pointRadius: 5,
              pointHoverRadius: 8,
            }]
          };
          return <Scatter ref={chartRef} options={opts} data={scatterData} />;
        }
        return <Bar ref={chartRef} options={opts} data={chartDataConfig} />;
      case 'horizontal_bar':
        return <Bar ref={chartRef} options={opts} data={chartDataConfig} />;
      case 'bar':
      default:
        return <Bar ref={chartRef} options={opts} data={chartDataConfig} />;
    }
  };

  return (
    <div className={`chart-card glass-panel fade-in-up ${isFullscreen ? 'chart-card-fullscreen' : ''}`}
         style={{ animationDelay: `${index * 0.1}s` }}>
      <div className="chart-card-header">
        <div>
          <h3 className="chart-card-title">{title}</h3>
          {description && <p className="chart-card-desc">{description}</p>}
        </div>
        <div className="chart-card-actions">
          <button className="icon-btn" onClick={handleExport} title="Download as PNG">
            <Download size={16} />
          </button>
          <button className="icon-btn" onClick={() => onToggleFullscreen(index)} title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}>
            {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
        </div>
      </div>
      <div className="chart-card-body">
        {renderChart()}
      </div>
    </div>
  );
}
