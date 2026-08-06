import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import ChatThread from './components/ChatThread';
import ConversationSidebar from './components/ConversationSidebar';
import CsvUploader from './components/CsvUploader';
import { Send, Loader2, Sparkles, Database, Upload, X, Plus, RotateCcw } from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000';

function generateSessionId() {
  return 'sess-' + Math.random().toString(36).substring(2, 11) + Date.now().toString(36);
}

const QUICK_SUGGESTIONS = [
  'Show total revenue by region',
  'Monthly sales trend for 2024',
  'Top 5 products by profit',
  'Compare customer segments',
  'Revenue vs profit by category',
  'Average discount by ship mode',
];

export default function App() {
  const [messages, setMessages] = useState([]); // chat thread
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState(generateSessionId);
  const [conversationHistory, setConversationHistory] = useState([]);
  const [suggestions, setSuggestions] = useState(QUICK_SUGGESTIONS);
  const [schemaInfo, setSchemaInfo] = useState(null);
  const [showUploader, setShowUploader] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    fetchSchema();
    fetchSuggestions();
  }, []);

  const fetchSchema = async () => {
    try {
      const res = await axios.get(`${API_BASE}/schema`);
      setSchemaInfo(res.data);
    } catch (err) { /* silent */ }
  };

  const fetchSuggestions = async () => {
    try {
      const res = await axios.get(`${API_BASE}/suggestions`);
      if (res.data.suggestions?.length) setSuggestions(res.data.suggestions);
    } catch (err) { /* silent */ }
  };

  const sendQuery = useCallback(async (query) => {
    if (!query.trim() || isLoading) return;

    const userMsg = { role: 'user', text: query };
    const loadingMsg = { role: 'ai', isLoading: true };

    setMessages(prev => [...prev, userMsg, loadingMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await axios.post(`${API_BASE}/generate_dashboard`, {
        query,
        session_id: sessionId,
      });

      const newSessionId = response.data.session_id || sessionId;
      setSessionId(newSessionId);

      const aiMsg = response.data.error
        ? { role: 'ai', error: response.data.error }
        : { role: 'ai', data: response.data };

      // Replace loading placeholder with real response
      setMessages(prev => [...prev.slice(0, -1), aiMsg]);

      if (!response.data.error) {
        setConversationHistory(prev => [...prev, {
          query,
          chartCount: response.data.charts?.length || 0,
        }]);
      }
    } catch (err) {
      setMessages(prev => [
        ...prev.slice(0, -1),
        { role: 'ai', error: 'Could not reach the backend. Make sure it is running on port 8000.' }
      ]);
    } finally {
      setIsLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [sessionId, isLoading]);

  const handleSubmit = (e) => {
    e.preventDefault();
    sendQuery(input);
  };

  const handleNewChat = () => {
    setMessages([]);
    setSessionId(generateSessionId());
    setConversationHistory([]);
    setInput('');
    fetchSuggestions();
  };

  const handleUploadSuccess = (result) => {
    setSchemaInfo({
      table_name: result.table_name,
      columns: result.columns,
      row_count: result.row_count,
    });
    setShowUploader(false);
    handleNewChat();
    fetchSuggestions();
  };

  const isEmpty = messages.length === 0;

  return (
    <div className="chat-app-wrapper">
      {/* Sidebar */}
      <ConversationSidebar
        history={conversationHistory}
        onSelectQuery={(q) => { sendQuery(q); setSidebarOpen(false); }}
        onNewConversation={handleNewChat}
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
      />

      <div className="chat-main">
        {/* Top bar */}
        <header className="chat-topbar">
          <div className="chat-topbar-left">
            <h1 className="chat-title">Conversational BI</h1>
            {schemaInfo && (
              <span className="topbar-schema-pill">
                <Database size={12} />
                {schemaInfo.table_name} · {schemaInfo.row_count?.toLocaleString()} rows
              </span>
            )}
          </div>
          <div className="chat-topbar-right">
            <button className="topbar-btn" onClick={handleNewChat} title="New chat">
              <Plus size={16} /> <span>New chat</span>
            </button>
            <button className={`topbar-btn ${showUploader ? 'topbar-btn-active' : ''}`}
              onClick={() => setShowUploader(v => !v)}>
              {showUploader ? <X size={16} /> : <Upload size={16} />}
              <span>{showUploader ? 'Close' : 'Upload CSV'}</span>
            </button>
          </div>
        </header>

        {/* CSV Uploader */}
        {showUploader && (
          <div className="chat-uploader-wrap">
            <CsvUploader onUploadSuccess={handleUploadSuccess} />
          </div>
        )}

        {/* Chat area */}
        <div className="chat-scroll-area">
          {isEmpty ? (
            /* Empty state — welcome screen */
            <div className="chat-welcome">
              <div className="welcome-icon"><Sparkles size={36} /></div>
              <h2>Ask anything about your data</h2>
              <p>Type a question below or pick a suggestion to get started</p>
              <div className="welcome-chips">
                {suggestions.slice(0, 6).map((s, i) => (
                  <button key={i} className="welcome-chip" onClick={() => sendQuery(s)}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <ChatThread messages={messages} />
          )}
        </div>

        {/* Input dock */}
        <div className="chat-input-dock">
          {/* Follow-up chips when there are messages */}
          {!isEmpty && !isLoading && (
            <div className="followup-quick-chips">
              {['Filter by region', 'Show top 5', 'Break down by category', 'Compare 2023 vs 2024'].map((s, i) => (
                <button key={i} className="quick-chip" onClick={() => sendQuery(s)}>
                  {s}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="chat-input-form">
            <input
              ref={inputRef}
              type="text"
              className="chat-input"
              placeholder={isEmpty ? 'Ask a question about your data...' : 'Ask a follow-up...'}
              value={input}
              onChange={e => setInput(e.target.value)}
              disabled={isLoading}
              autoComplete="off"
            />
            <button type="submit" className="chat-send-btn" disabled={isLoading || !input.trim()}>
              {isLoading ? <Loader2 size={20} className="loader" /> : <Send size={20} />}
            </button>
          </form>

          <p className="chat-disclaimer">AI-generated dashboards. Verify critical figures.</p>
        </div>
      </div>
    </div>
  );
}
