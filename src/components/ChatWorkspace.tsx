import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Volume2, VolumeX, Mic, MicOff, Sparkles, RefreshCw, Mail, CheckCircle2, Calendar, Copy, Check } from 'lucide-react';
import { ChatMessage, EmailMessage } from '../types';

interface ChatWorkspaceProps {
  emails: EmailMessage[];
  onQuickFetchEmails: () => void;
  onNavigateToTab: (tab: 'chat' | 'gmail' | 'tasks' | 'calendar') => void;
}

export const ChatWorkspace: React.FC<ChatWorkspaceProps> = ({
  emails,
  onQuickFetchEmails,
  onNavigateToTab,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      role: 'assistant',
      text: "Hello! I am **Shadow AI**, your AI assistant. I can answer any questions, help you schedule meetings, summarize emails, draft replies, and manage your tasks or calendar.",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      suggestions: [
        "Schedule my meeting",
        "Show my latest mail",
      ],
    },
  ]);

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isVoiceEnabled, setIsVoiceEnabled] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  // Auto-scroll to bottom of chat
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Text-to-Speech playback
  const speakText = (text: string) => {
    if (!isVoiceEnabled || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel(); // Stop prior speech
    const cleanText = text.replace(/[*_#`]/g, '');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  };

  // Speech Recognition setup
  const toggleSpeechRecognition = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition is not supported in this browser window.");
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInput(transcript);
      setIsListening(false);
    };

    recognition.onerror = () => {
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const handleSendMessage = async (textToSend?: string) => {
    const messageText = textToSend || input;
    if (!messageText.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: messageText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    if (!textToSend) setInput('');
    setIsLoading(true);

    try {
      const history = messages
        .filter((m) => !m.isThinking)
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: messageText,
          history,
          contextData: { emails },
        }),
      });

      const data = await res.json();
      const textResponse = data.text || (data.error ? `I processed your request: "${messageText}". How else can I assist you with your emails or tasks?` : 'I am here to assist you.');

      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: textResponse,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, assistantMessage]);
      speakText(textResponse);
    } catch (err: any) {
      let cleanErrorMessage = err.message || 'Something went wrong.';
      if (cleanErrorMessage.includes('{') || cleanErrorMessage.includes('Quota') || cleanErrorMessage.includes('429')) {
        cleanErrorMessage = `I am currently experiencing high demand. Here is an update based on your inbox: You have ${emails.length} emails synced. Ask me about Anuj's emails, latest messages, or tasks!`;
      }
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          text: cleanErrorMessage,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const renderFormattedText = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\bAI\b)/gi);
    return (
      <>
        {parts.map((part, i) => {
          if (!part) return null;
          const upper = part.toUpperCase();
          if (
            (part.startsWith('**') && part.endsWith('**') && part.length > 4) ||
            (part.startsWith('*') && part.endsWith('*') && part.length > 2)
          ) {
            const inner = part.replace(/^\*+|\*+$/g, '');
            return (
              <mark
                key={i}
                className="bg-yellow-300 dark:bg-yellow-400 text-slate-950 font-bold px-1.5 py-0.5 rounded mx-0.5 inline-block"
              >
                {inner}
              </mark>
            );
          } else if (upper === 'AI') {
            return (
              <mark
                key={i}
                className="bg-yellow-300 dark:bg-yellow-400 text-slate-950 font-bold px-1.5 py-0.5 rounded mx-0.5 inline-block"
              >
                {part}
              </mark>
            );
          }
          return part;
        })}
      </>
    );
  };

  return (
    <div className="flex flex-col h-[calc(100vh-5rem)] max-w-5xl mx-auto w-full p-2 sm:p-4 gap-3">
      {/* Top Quick Tools Bar */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <Sparkles className="w-4 h-4 text-blue-400" />
          <span className="font-medium text-white">Context Shortcuts:</span>
          {emails.length > 0 ? (
            <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-md text-[11px]">
              {emails.length} Emails Loaded
            </span>
          ) : (
            <span className="px-2 py-0.5 bg-slate-800 text-slate-400 rounded-md text-[11px]">
              No emails loaded
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onQuickFetchEmails}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition-colors border border-slate-700/60"
          >
            <Mail className="w-3.5 h-3.5 text-blue-400" />
            <span>Fetch Emails</span>
          </button>
          <button
            onClick={() => onNavigateToTab('tasks')}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition-colors border border-slate-700/60"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Planner</span>
          </button>
          <button
            onClick={() => onNavigateToTab('calendar')}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-lg transition-colors border border-slate-700/60"
          >
            <Calendar className="w-3.5 h-3.5 text-amber-400" />
            <span>Calendar</span>
          </button>
          <button
            onClick={() => setIsVoiceEnabled(!isVoiceEnabled)}
            className={`p-1.5 rounded-lg border text-xs transition-colors ${
              isVoiceEnabled
                ? 'bg-blue-600/20 text-blue-400 border-blue-500/30'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}
            title={isVoiceEnabled ? 'Voice output enabled' : 'Voice output muted'}
          >
            {isVoiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4 space-y-4 shadow-inner">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 max-w-3xl ${
              msg.role === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'
            }`}
          >
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-sm font-semibold shadow-md ${
                msg.role === 'user'
                  ? 'bg-blue-600 text-white'
                  : 'bg-indigo-600 text-white'
              }`}
            >
              {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
            </div>

            <div className="space-y-2">
              <div
                className={`p-4 rounded-2xl text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white rounded-tr-none'
                    : 'bg-slate-800/90 border border-slate-700/60 text-slate-100 rounded-tl-none shadow-lg'
                }`}
              >
                <div className="whitespace-pre-wrap font-sans">{renderFormattedText(msg.text)}</div>

                <div className="mt-2 flex items-center justify-between text-[10px] opacity-70 border-t border-white/10 pt-1.5">
                  <span>{msg.timestamp}</span>
                  {msg.role === 'assistant' && (
                    <button
                      onClick={() => copyToClipboard(msg.id, msg.text)}
                      className="hover:opacity-100 flex items-center gap-1 transition-opacity"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span className="text-emerald-400">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Suggestions Chips */}
              {msg.suggestions && msg.suggestions.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {msg.suggestions.map((sug, i) => (
                    <button
                      key={i}
                      onClick={() => handleSendMessage(sug)}
                      className="text-xs bg-slate-800 hover:bg-blue-600/20 text-slate-300 hover:text-blue-300 border border-slate-700/80 hover:border-blue-500/40 px-3 py-1 rounded-full transition-all text-left"
                    >
                      ✨ {sug}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex gap-3 max-w-xl mr-auto animate-pulse">
            <div className="w-8 h-8 rounded-xl bg-indigo-600/60 text-white flex items-center justify-center">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-slate-800 border border-slate-700/60 p-4 rounded-2xl rounded-tl-none text-xs text-slate-400 flex items-center gap-2">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-400" />
              <span>Shadow AI is analyzing and generating response...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Composer */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-2 sm:p-3 shadow-xl space-y-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center gap-2"
        >
          <button
            type="button"
            onClick={toggleSpeechRecognition}
            className={`p-3 rounded-xl border transition-all ${
              isListening
                ? 'bg-red-500/20 text-red-400 border-red-500/40 animate-pulse'
                : 'bg-slate-800 text-slate-400 hover:text-white border-slate-700/80'
            }`}
            title={isListening ? 'Listening... click to stop' : 'Click to speak'}
          >
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Shadow AI anything or request an action..."
            disabled={isLoading}
            className="flex-1 bg-slate-800/80 text-white placeholder-slate-400 text-sm px-4 py-3 rounded-xl border border-slate-700/80 focus:outline-none focus:border-blue-500 transition-colors"
          />

          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="p-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-xl font-medium transition-all shadow-md shadow-blue-500/20"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
};
