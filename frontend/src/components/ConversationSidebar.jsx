import React from 'react';
import { MessageSquare, Plus, BarChart3, Clock } from 'lucide-react';

export default function ConversationSidebar({ history, onSelectQuery, onNewConversation, isOpen, onToggle }) {
  return (
    <>
      {/* Mobile toggle button */}
      <button className="sidebar-toggle" onClick={onToggle} title="Toggle history">
        <MessageSquare size={20} />
        {history.length > 0 && <span className="sidebar-badge">{history.length}</span>}
      </button>

      <div className={`conversation-sidebar ${isOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-header">
          <h3><Clock size={18} /> History</h3>
          <button className="new-conversation-btn" onClick={onNewConversation} title="New conversation">
            <Plus size={16} />
            <span>New</span>
          </button>
        </div>

        <div className="sidebar-list">
          {history.length === 0 ? (
            <div className="sidebar-empty">
              <MessageSquare size={32} strokeWidth={1} />
              <p>Your queries will appear here</p>
            </div>
          ) : (
            history.map((item, i) => (
              <div
                key={i}
                className="sidebar-item"
                onClick={() => onSelectQuery(item.query)}
              >
                <div className="sidebar-item-icon">
                  <BarChart3 size={16} />
                </div>
                <div className="sidebar-item-content">
                  <p className="sidebar-item-query">{item.query}</p>
                  <span className="sidebar-item-meta">
                    {item.chartCount || 0} chart{(item.chartCount || 0) !== 1 ? 's' : ''}
                  </span>
                </div>
              </div>
            )).reverse()
          )}
        </div>
      </div>

      {/* Overlay for mobile */}
      {isOpen && <div className="sidebar-overlay" onClick={onToggle} />}
    </>
  );
}
