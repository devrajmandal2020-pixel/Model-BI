import React, { useState } from 'react';
import { Send, Loader2, Sparkles, Database } from 'lucide-react';

export default function PromptBox({ onSubmit, isLoading, suggestions, schemaInfo }) {
  const [query, setQuery] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim() && !isLoading) {
      onSubmit(query);
    }
  };

  const handleSuggestionClick = (suggestion) => {
    setQuery(suggestion);
    onSubmit(suggestion);
  };

  return (
    <div className="glass-panel prompt-container fade-in">
      <div className="prompt-header">
        <h2><Sparkles size={22} /> Ask a question about your data</h2>
        {schemaInfo && (
          <div className="schema-indicator">
            <Database size={14} />
            <span>
              {schemaInfo.table_name} • {schemaInfo.row_count?.toLocaleString()} rows •{' '}
              {schemaInfo.columns?.length} cols
            </span>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="input-wrapper">
        <input
          id="query-input"
          type="text"
          className="prompt-input"
          placeholder="e.g., Show monthly revenue trends by region for 2024..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          disabled={isLoading}
          autoComplete="off"
        />
        <button
          id="submit-btn"
          type="submit"
          className="submit-btn"
          disabled={isLoading || !query.trim()}
        >
          {isLoading ? <Loader2 size={20} className="loader" /> : <Send size={20} />}
          <span>{isLoading ? 'Analyzing...' : 'Generate'}</span>
        </button>
      </form>

      {/* Suggestion Chips */}
      {suggestions && suggestions.length > 0 && (
        <div className="suggestion-chips">
          {suggestions.map((s, i) => (
            <button
              key={i}
              className="suggestion-chip"
              onClick={() => handleSuggestionClick(s)}
              disabled={isLoading}
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
