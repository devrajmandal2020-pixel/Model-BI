import React, { useRef, useEffect } from 'react';
import { User, Bot, AlertCircle, Loader2, BarChart3 } from 'lucide-react';
import ChartCard from './ChartCard';
import KpiCards from './KpiCards';
import DataTable from './DataTable';
import { Lightbulb } from 'lucide-react';

function TypingIndicator() {
  return (
    <div className="chat-msg chat-msg-ai">
      <div className="chat-avatar-ai"><Bot size={16} /></div>
      <div className="chat-bubble-ai">
        <div className="typing-dots">
          <span /><span /><span />
        </div>
      </div>
    </div>
  );
}

function UserMessage({ text }) {
  return (
    <div className="chat-msg chat-msg-user">
      <div className="chat-bubble-user">{text}</div>
      <div className="chat-avatar-user"><User size={16} /></div>
    </div>
  );
}

function AiMessage({ message }) {
  const { data, error, isLoading } = message;

  if (isLoading) return <TypingIndicator />;

  return (
    <div className="chat-msg chat-msg-ai">
      <div className="chat-avatar-ai"><Bot size={16} /></div>
      <div className="chat-response-body">
        {error && (
          <div className="chat-error-card">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {data && (
          <>
            {/* KPI Cards */}
            {data.kpis?.length > 0 && <KpiCards kpis={data.kpis} />}

            {/* Charts */}
            {data.charts?.filter(c => !c.error && c.data?.length > 0).length > 0 && (
              <div className={`chat-charts-grid ${
                data.charts.filter(c => !c.error && c.data?.length > 0).length === 1
                  ? 'chat-charts-single' : ''
              }`}>
                {data.charts.filter(c => !c.error && c.data?.length > 0).map((chart, i) => (
                  <ChartCard
                    key={i}
                    chart={chart}
                    index={i}
                    isFullscreen={false}
                    onToggleFullscreen={() => {}}
                  />
                ))}
              </div>
            )}

            {/* Insight */}
            {data.insight && (
              <div className="chat-insight-strip">
                <Lightbulb size={15} />
                <span>{data.insight}</span>
              </div>
            )}

            {/* Data table */}
            {data.charts?.length > 0 && <DataTable charts={data.charts} />}
          </>
        )}
      </div>
    </div>
  );
}

export default function ChatThread({ messages }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!messages || messages.length === 0) return null;

  return (
    <div className="chat-thread-container">
      {messages.map((msg, i) =>
        msg.role === 'user'
          ? <UserMessage key={i} text={msg.text} />
          : <AiMessage key={i} message={msg} />
      )}
      <div ref={bottomRef} />
    </div>
  );
}
