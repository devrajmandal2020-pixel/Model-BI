import React from 'react';

export default function LoadingSkeleton() {
  return (
    <div className="loading-skeleton fade-in">
      {/* KPI Skeleton */}
      <div className="skeleton-kpi-row">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="skeleton-kpi glass-panel">
            <div className="skeleton-line skeleton-short"></div>
            <div className="skeleton-line skeleton-wide"></div>
          </div>
        ))}
      </div>

      {/* Chart Skeleton */}
      <div className="skeleton-charts-grid">
        <div className="skeleton-chart glass-panel">
          <div className="skeleton-line skeleton-short"></div>
          <div className="skeleton-chart-area"></div>
        </div>
        <div className="skeleton-chart glass-panel">
          <div className="skeleton-line skeleton-short"></div>
          <div className="skeleton-chart-area"></div>
        </div>
      </div>

      {/* Insight Skeleton */}
      <div className="skeleton-insight glass-panel">
        <div className="skeleton-line skeleton-short"></div>
        <div className="skeleton-line skeleton-wide"></div>
        <div className="skeleton-line skeleton-medium"></div>
      </div>
    </div>
  );
}
