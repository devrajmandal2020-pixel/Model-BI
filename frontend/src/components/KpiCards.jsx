import React, { useEffect, useState } from 'react';
import { TrendingUp, TrendingDown, Hash } from 'lucide-react';

function AnimatedNumber({ value, prefix = '', suffix = '' }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (typeof value !== 'number') {
      setDisplay(value);
      return;
    }

    const duration = 1200;
    const steps = 40;
    const increment = value / steps;
    let current = 0;
    let step = 0;

    const timer = setInterval(() => {
      step++;
      current += increment;
      if (step >= steps) {
        setDisplay(value);
        clearInterval(timer);
      } else {
        setDisplay(current);
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [value]);

  const formatValue = (v) => {
    if (typeof v !== 'number') return v;
    if (Math.abs(v) >= 1_000_000) return `${prefix}${(v / 1_000_000).toFixed(1)}M${suffix}`;
    if (Math.abs(v) >= 1_000) return `${prefix}${(v / 1_000).toFixed(1)}K${suffix}`;
    if (Number.isInteger(v)) return `${prefix}${v}${suffix}`;
    return `${prefix}${v.toFixed(2)}${suffix}`;
  };

  return <span>{formatValue(display)}</span>;
}

export default function KpiCards({ kpis }) {
  if (!kpis || kpis.length === 0) return null;

  // Determine prefix based on label
  const getPrefix = (label) => {
    const l = label.toLowerCase();
    if (l.includes('revenue') || l.includes('profit') || l.includes('sales') || l.includes('price') || l.includes('cost'))
      return '$';
    return '';
  };

  // Simple icon selection
  const getIcon = (label, value) => {
    const l = label.toLowerCase();
    if (l.includes('total') || l.includes('count') || l.includes('orders'))
      return <Hash size={20} />;
    if (typeof value === 'number' && value > 0)
      return <TrendingUp size={20} />;
    if (typeof value === 'number' && value < 0)
      return <TrendingDown size={20} />;
    return <Hash size={20} />;
  };

  const getAccentClass = (i) => {
    const accents = ['kpi-accent-indigo', 'kpi-accent-pink', 'kpi-accent-emerald', 'kpi-accent-amber'];
    return accents[i % accents.length];
  };

  return (
    <div className="kpi-grid fade-in">
      {kpis.map((kpi, i) => (
        <div key={i} className={`kpi-card glass-panel ${getAccentClass(i)}`}
             style={{ animationDelay: `${i * 0.08}s` }}>
          <div className="kpi-icon">{getIcon(kpi.label, kpi.value)}</div>
          <div className="kpi-content">
            <span className="kpi-label">{kpi.label}</span>
            <span className="kpi-value">
              <AnimatedNumber value={kpi.value} prefix={getPrefix(kpi.label)} />
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
