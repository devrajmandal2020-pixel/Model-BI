import React, { useState } from 'react';
import { Table, Code, ChevronDown, ChevronUp, ChevronLeft, ChevronRight } from 'lucide-react';

export default function DataTable({ charts }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showSql, setShowSql] = useState(false);
  const [activeChart, setActiveChart] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const rowsPerPage = 10;

  if (!charts || charts.length === 0) return null;

  // Filter charts that have data
  const chartsWithData = charts.filter(c => c.data && c.data.length > 0);
  if (chartsWithData.length === 0) return null;

  const chart = chartsWithData[activeChart] || chartsWithData[0];
  const data = chart.data || [];
  const columns = Object.keys(data[0] || {});
  const totalPages = Math.ceil(data.length / rowsPerPage);
  const pageData = data.slice(currentPage * rowsPerPage, (currentPage + 1) * rowsPerPage);

  const formatCell = (value) => {
    if (value === null || value === undefined) return '—';
    if (typeof value === 'number') {
      if (Number.isInteger(value)) return value.toLocaleString();
      return value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    return String(value);
  };

  return (
    <div className="data-table-container glass-panel fade-in">
      <div className="data-table-header" onClick={() => setIsExpanded(!isExpanded)}>
        <div className="data-table-title">
          <Table size={18} />
          <span>Raw Data</span>
          <span className="data-table-badge">{data.length} rows</span>
        </div>
        <div className="data-table-toggle">
          {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
      </div>

      {isExpanded && (
        <div className="data-table-body">
          {/* Chart tab selector */}
          {chartsWithData.length > 1 && (
            <div className="data-table-tabs">
              {chartsWithData.map((c, i) => (
                <button
                  key={i}
                  className={`data-table-tab ${activeChart === i ? 'active' : ''}`}
                  onClick={() => { setActiveChart(i); setCurrentPage(0); }}
                >
                  {c.title || `Chart ${i + 1}`}
                </button>
              ))}
            </div>
          )}

          {/* SQL toggle */}
          <div className="data-table-sql-toggle">
            <button className="sql-toggle-btn" onClick={() => setShowSql(!showSql)}>
              <Code size={14} />
              <span>{showSql ? 'Hide SQL' : 'Show SQL'}</span>
            </button>
          </div>

          {showSql && chart.sql && (
            <pre className="sql-preview"><code>{chart.sql}</code></pre>
          )}

          {/* Table */}
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  {columns.map(col => (
                    <th key={col}>{col.replace(/_/g, ' ')}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageData.map((row, i) => (
                  <tr key={i}>
                    {columns.map(col => (
                      <td key={col}>{formatCell(row[col])}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="data-table-pagination">
              <button
                disabled={currentPage === 0}
                onClick={() => setCurrentPage(p => p - 1)}
                className="pagination-btn"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="pagination-info">
                Page {currentPage + 1} of {totalPages}
              </span>
              <button
                disabled={currentPage >= totalPages - 1}
                onClick={() => setCurrentPage(p => p + 1)}
                className="pagination-btn"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
