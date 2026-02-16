import { useCallback, useEffect, useRef, useState } from 'react';
import { Send, Download, SendHorizonal, Sparkles, Bot, User } from 'lucide-react';
import { projectService } from '@/services';
import { useUI } from '@/hooks';
import { markdownToHtml } from '@/utils/markdown-to-html';
import type { ChatMessage } from '@/types';

interface ChatReportPanelProps {
  fullName: string;
  hasTelegramConfig: boolean;
}

const SUGGESTIONS = [
  "Last week's issue report",
  'Milestone progress overview',
  'Recent merge request summary',
  'Open issues breakdown by labels',
];

let messageIdCounter = 0;
function nextId() {
  return `msg-${++messageIdCounter}-${Date.now()}`;
}

export function ChatReportPanel({ fullName, hasTelegramConfig }: ChatReportPanelProps) {
  const { toast } = useUI();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [sendingTelegramId, setSendingTelegramId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isGenerating]);

  const submitQuery = useCallback(
    async (query: string) => {
      if (!query.trim() || !fullName || isGenerating) return;

      const userMsg: ChatMessage = {
        id: nextId(),
        role: 'user',
        content: query.trim(),
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput('');
      setIsGenerating(true);

      try {
        const res = await projectService.generateChatReport({ query: query.trim(), fullName });
        const data = res.data;
        const aiMsg: ChatMessage = {
          id: nextId(),
          role: 'assistant',
          content: data.report,
          title: data.title,
          timestamp: Date.now(),
          model: data.model,
          tokens: data.tokens,
          latencyMs: data.latencyMs,
        };
        setMessages((prev) => [...prev, aiMsg]);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to generate report';
        toast({ title: 'Generation failed', message, variant: 'error' });
        const errorMsg: ChatMessage = {
          id: nextId(),
          role: 'assistant',
          content: `**Error:** ${message}`,
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, errorMsg]);
      } finally {
        setIsGenerating(false);
      }
    },
    [fullName, isGenerating, toast],
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void submitQuery(input);
    }
  };

  const handleDownloadPdf = (msg: ChatMessage) => {
    const html = markdownToHtml(msg.content);
    const title = msg.title || 'AI Chat Report';
    const fullHtml = `<!DOCTYPE html>
<html><head>
<meta charset="utf-8"/>
<title>${title}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 800px; margin: 40px auto; padding: 0 20px; color: #1f2937; line-height: 1.6; }
  h1,h2,h3,h4,h5,h6 { color: #111827; }
  pre { background: #f4f4f5; padding: 12px; border-radius: 6px; overflow-x: auto; }
  code { background: #f4f4f5; padding: 1px 4px; border-radius: 3px; font-size: 0.9em; }
  blockquote { border-left: 3px solid #d1d5db; padding-left: 12px; color: #6b7280; }
  @media print { body { margin: 20px; } }
</style>
</head><body>
<h1>${title}</h1>
${html}
<script>window.onload=function(){window.print();}<\/script>
</body></html>`;

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(fullHtml);
      printWindow.document.close();
    } else {
      toast({ title: 'Popup blocked', message: 'Allow popups to download PDF', variant: 'error' });
    }
  };

  const handleSendTelegram = async (msg: ChatMessage) => {
    if (!hasTelegramConfig || sendingTelegramId) return;
    setSendingTelegramId(msg.id);
    try {
      await projectService.sendChatReportToTelegram({
        content: msg.content,
        title: msg.title || 'AI Chat Report',
      });
      toast({ title: 'Sent', message: 'Report sent to Telegram', variant: 'success' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to send';
      toast({ title: 'Telegram failed', message, variant: 'error' });
    } finally {
      setSendingTelegramId(null);
    }
  };

  return (
    <div className="flex h-[600px] flex-col rounded-xl border border-gray-200 bg-white">
      {/* Messages area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && !isGenerating && (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="rounded-full bg-gray-100 p-3">
              <Sparkles className="h-6 w-6 text-gray-400" />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-gray-700">SprintForge AI Chat</h3>
            <p className="mt-1 max-w-sm text-xs text-gray-400">
              Ask questions about your project and get AI-generated reports. Try one of the suggestions below.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => void submitQuery(s)}
                  className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-100 hover:border-gray-300 transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div key={msg.id} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.role === 'assistant' && (
              <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gray-900">
                <Bot className="h-4 w-4 text-white" />
              </div>
            )}

            <div className={`max-w-[75%] ${msg.role === 'user' ? 'order-first' : ''}`}>
              <div
                className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-gray-900 text-white rounded-br-md'
                    : 'bg-gray-100 text-gray-800 rounded-bl-md'
                }`}
              >
                {msg.role === 'assistant' ? (
                  <div className="whitespace-pre-wrap">{msg.content}</div>
                ) : (
                  <span>{msg.content}</span>
                )}
              </div>

              {/* Actions for assistant messages */}
              {msg.role === 'assistant' && !msg.content.startsWith('**Error:**') && (
                <div className="mt-1.5 flex items-center gap-2">
                  <button
                    onClick={() => handleDownloadPdf(msg)}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-colors"
                  >
                    <Download className="h-3 w-3" />
                    Download PDF
                  </button>
                  <button
                    onClick={() => void handleSendTelegram(msg)}
                    disabled={!hasTelegramConfig || sendingTelegramId === msg.id}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-gray-500 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    title={!hasTelegramConfig ? 'Configure Telegram in Settings first' : ''}
                  >
                    <SendHorizonal className="h-3 w-3" />
                    {sendingTelegramId === msg.id ? 'Sending...' : 'Send to Telegram'}
                  </button>
                  {msg.model && (
                    <span className="text-[10px] text-gray-400">
                      {msg.model} &middot; {msg.tokens ?? 0} tokens &middot; {msg.latencyMs ?? 0}ms
                    </span>
                  )}
                </div>
              )}
            </div>

            {msg.role === 'user' && (
              <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gray-200">
                <User className="h-4 w-4 text-gray-600" />
              </div>
            )}
          </div>
        ))}

        {/* Loading indicator */}
        {isGenerating && (
          <div className="flex gap-3">
            <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gray-900">
              <Bot className="h-4 w-4 text-white" />
            </div>
            <div className="rounded-2xl rounded-bl-md bg-gray-100 px-4 py-3">
              <div className="flex items-center gap-1">
                <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400 [animation-delay:0ms]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400 [animation-delay:150ms]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400 [animation-delay:300ms]" />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input area */}
      <div className="border-t border-gray-200 p-3">
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about your project..."
            rows={1}
            className="flex-1 resize-none rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:border-gray-300 focus:bg-white focus:outline-none focus:ring-1 focus:ring-gray-300 transition-colors"
          />
          <button
            onClick={() => void submitQuery(input)}
            disabled={!input.trim() || isGenerating}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-900 text-white hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-1.5 text-[10px] text-gray-400 text-center">
          Shift+Enter for new line &middot; Enter to send &middot; Reports are generated using project data
        </p>
      </div>
    </div>
  );
}
