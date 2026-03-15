import React, { useState, useRef, useEffect } from 'react';
import { Send, Loader2, MessageSquare, User, Bot, ChevronDown } from 'lucide-react';

export default function FollowUpChat({ history, onFollowUp, isLoading }) {
  const [input, setInput] = useState('');
  const chatEndRef = useRef(null);

  // Scroll to bottom when history updates
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    onFollowUp(trimmed);
    setInput('');
  };

  const suggestions = [
    'Now filter to only show 2024',
    'Break this down by product category',
    'Show me the top 5 only',
    'Which one has the highest growth?',
  ];

  return (
    <div className="followup-chat glass-panel fade-in">
      <div className="followup-header">
        <MessageSquare size={18} />
        <h3>Follow-up Chat</h3>
        <span className="followup-badge">Context-aware</span>
      </div>

      {/* Chat History */}
      {history.length > 0 && (
        <div className="chat-history">
          {history.map((item, i) => (
            <div key={i} className="chat-thread">
              {/* User message */}
              <div className="chat-bubble chat-bubble-user">
                <div className="chat-avatar chat-avatar-user">
                  <User size={14} />
                </div>
                <div className="chat-text">{item.query}</div>
              </div>

              {/* AI response summary */}
              {item.chartCount !== undefined && (
                <div className="chat-bubble chat-bubble-ai">
                  <div className="chat-avatar chat-avatar-ai">
                    <Bot size={14} />
                  </div>
                  <div className="chat-text">
                    {item.error
                      ? <span className="chat-error">{item.error}</span>
                      : <>Generated <strong>{item.chartCount}</strong> chart{item.chartCount !== 1 ? 's' : ''}.
                        {item.insight && (
                          <span className="chat-insight"> {item.insight}</span>
                        )}</>
                    }
                  </div>
                </div>
              )}
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>
      )}

      {/* Quick suggestion chips */}
      {!isLoading && (
        <div className="followup-chips">
          {suggestions.map((s, i) => (
            <button
              key={i}
              className="followup-chip"
              onClick={() => { setInput(s); }}
              disabled={isLoading}
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <form onSubmit={handleSubmit} className="followup-form">
        <input
          type="text"
          className="followup-input"
          placeholder="Ask a follow-up question about the results above..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isLoading}
          autoComplete="off"
        />
        <button
          type="submit"
          className="followup-send-btn"
          disabled={isLoading || !input.trim()}
        >
          {isLoading ? <Loader2 size={18} className="loader" /> : <Send size={18} />}
        </button>
      </form>
    </div>
  );
}
