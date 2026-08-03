import React, { useState, useEffect } from 'react';
import { CheckCircle2, Circle, Plus, Trash2, Sparkles, AlertCircle, Calendar, Tag, Filter, Mail, ExternalLink, Check, Video } from 'lucide-react';
import { TaskItem, EmailMessage } from '../types';
import { SAMPLE_EMAILS } from '../data/sampleEmails';

interface TasksPlannerProps {
  emails: EmailMessage[];
}

export const TasksPlanner: React.FC<TasksPlannerProps> = ({ emails }) => {
  const [tasks, setTasks] = useState<TaskItem[]>(() => {
    const saved = localStorage.getItem('shadow_ai_tasks');
    if (saved) {
      try { return JSON.parse(saved); } catch { }
    }
    return [
      {
        id: '1',
        title: 'Q3 Performance Review & Team OKRs Meeting',
        completed: false,
        category: 'work',
        createdAt: 'Today',
        sourceEmailSubject: '📅 Schedule a Meeting: Q3 Performance Review & Team OKRs',
        sourceEmailFrom: 'Boss / Executive Director <boss@company.com>',
        sourceEmailSnippet: 'Hi Ankit, please schedule a meeting at 3:00 PM on Friday, Aug 7, 2026 to review Q3 department performance.',
        meetingId: 'MTG-Q3-BOSS-892',
        meetUrl: 'https://meet.google.com/q3-boss-okrs',
      },
      {
        id: '2',
        title: 'Architecture & AI Pipeline Sync Meeting',
        completed: false,
        category: 'work',
        createdAt: 'Today',
        sourceEmailSubject: '📅 Schedule a Meeting: Architecture & AI Pipeline Sync',
        sourceEmailFrom: 'Ashish Kumar <ashish@techcorp.io>',
        sourceEmailSnippet: 'Let us schedule a meeting at 2:00 PM on Monday, Aug 3, 2026 to walk through system architecture.',
        meetingId: 'MTG-ARCH-ASHISH-310',
        meetUrl: 'https://meet.google.com/arch-ai-sync',
      },
      {
        id: '3',
        title: 'Design System & UI Redesign Sync Meeting',
        completed: false,
        category: 'work',
        createdAt: 'Today',
        sourceEmailSubject: '📅 Schedule a Meeting: Design System & UI Redesign',
        sourceEmailFrom: 'DP / Deepa Sharma <dp@design-pro.com>',
        sourceEmailSnippet: 'Please schedule a meeting at 11:00 AM on Wednesday, Aug 5, 2026 so we can sync on UI integration.',
        meetingId: 'MTG-UI-DEEPA-505',
        meetUrl: 'https://meet.google.com/ui-design-token',
      },
      {
        id: '4',
        title: 'Review updated Figma wireframes for AI dashboard & send feedback',
        completed: false,
        category: 'email',
        createdAt: 'Today',
        sourceEmailSubject: 'Action Required: Q3 Product Design Review',
        sourceEmailFrom: 'Sarah Jenkins <sarah@design-lead.com>',
        sourceEmailSnippet: 'Please review the updated Figma wireframes for the AI dashboard and send feedback before 5 PM today.',
      },
    ];
  });

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState<'work' | 'email' | 'personal' | 'urgent'>('work');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [isExtracting, setIsExtracting] = useState(false);
  const [selectedEmailDetail, setSelectedEmailDetail] = useState<{ subject: string; from: string; snippet?: string } | null>(null);

  useEffect(() => {
    localStorage.setItem('shadow_ai_tasks', JSON.stringify(tasks));
  }, [tasks]);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    const newTask: TaskItem = {
      id: Date.now().toString(),
      title: newTaskTitle.trim(),
      completed: false,
      category: newTaskCategory,
      createdAt: new Date().toLocaleDateString([], { month: 'short', day: 'numeric' }),
    };

    setTasks([newTask, ...tasks]);
    setNewTaskTitle('');
  };

  const toggleTask = (id: string) => {
    setTasks(tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
  };

  const deleteTask = (id: string) => {
    setTasks(tasks.filter((t) => t.id !== id));
  };

  const [extractSuccessMsg, setExtractSuccessMsg] = useState<string | null>(null);

  const extractTasksFromEmails = async () => {
    setIsExtracting(true);
    setExtractSuccessMsg(null);

    let targetEmails = emails;

    // Fallback sample emails if none fetched yet so user can always see rich task & meeting extraction working
    if (targetEmails.length === 0) {
      targetEmails = SAMPLE_EMAILS;
    }

    try {
      const res = await fetch('/api/gmail/extract-tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emails: targetEmails }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to extract tasks');

      if (data.tasks && Array.isArray(data.tasks) && data.tasks.length > 0) {
        const newExtractedTasks: TaskItem[] = data.tasks.map((t: any, i: number) => {
          const matchedEmail = targetEmails.find((e) => e.subject === t.sourceEmailSubject) || targetEmails[i % targetEmails.length];
          const mtgId = t.meetingId || matchedEmail?.meetingDetails?.meetingId || (matchedEmail?.isMeetingRequest ? `MTG-${matchedEmail.id.substring(0, 8).toUpperCase()}` : undefined);
          const meetUrl = t.meetUrl || matchedEmail?.meetingDetails?.meetUrl;

          return {
            id: (Date.now() + i).toString(),
            title: t.title || 'Extracted Task',
            completed: false,
            category: t.category === 'urgent' ? 'urgent' : t.category === 'work' ? 'work' : 'email',
            createdAt: 'AI Extracted',
            sourceEmailSubject: t.sourceEmailSubject || matchedEmail?.subject || 'Gmail Message',
            sourceEmailFrom: t.sourceEmailFrom || matchedEmail?.from || 'Inbox Contact',
            sourceEmailSnippet: t.sourceEmailSnippet || matchedEmail?.snippet || '',
            sourceEmailId: matchedEmail?.id,
            meetingId: mtgId,
            meetUrl: meetUrl,
          };
        });

        setTasks((prev) => [...newExtractedTasks, ...prev]);
        setExtractSuccessMsg(`Successfully extracted ${newExtractedTasks.length} tasks and meeting IDs directly saved with their source emails!`);
        setTimeout(() => setExtractSuccessMsg(null), 6000);
      } else {
        throw new Error('No actionable items extracted.');
      }
    } catch (err: any) {
      alert(`Error extracting tasks: ${err.message}`);
    } finally {
      setIsExtracting(false);
    }
  };

  const filteredTasks = tasks.filter((t) => {
    if (filterCategory === 'all') return true;
    if (filterCategory === 'completed') return t.completed;
    if (filterCategory === 'pending') return !t.completed;
    return t.category === filterCategory;
  });

  const completedCount = tasks.filter((t) => t.completed).length;
  const progressPercentage = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Top Planner Header */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl">
        <div className="space-y-2 w-full sm:w-auto">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Calendar className="w-5 h-5 text-blue-400" />
            <span>Daily Planner & Task Engine</span>
          </h2>
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Task Progress ({completedCount} of {tasks.length} done)</span>
              <span className="font-bold text-blue-400">{progressPercentage}%</span>
            </div>
            <div className="w-full sm:w-64 h-2 bg-slate-800 rounded-full overflow-hidden border border-slate-700/50">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-emerald-400 transition-all duration-500 rounded-full"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
          </div>
        </div>

        <button
          onClick={extractTasksFromEmails}
          disabled={isExtracting}
          className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-semibold rounded-xl transition-all shadow-lg shadow-blue-500/20"
        >
          <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
          <span>{isExtracting ? 'AI Extracting Past Email Tasks...' : 'Extract Tasks & Meeting IDs From Emails'}</span>
        </button>
      </div>

      {/* How Past Email Task Extraction Works Guidance Card */}
      <div className="bg-gradient-to-r from-blue-950/60 to-purple-950/40 border border-blue-800/40 p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-blue-500/20 text-blue-400 rounded-xl shrink-0 mt-0.5">
            <Mail className="w-4 h-4" />
          </div>
          <div className="space-y-1">
            <h4 className="font-bold text-white flex items-center gap-1.5">
              <span>Smart Gmail Past Mail Task & Meeting Reader</span>
              <span className="px-1.5 py-0.5 bg-blue-500/20 text-blue-300 rounded text-[10px]">AI Powered</span>
            </h4>
            <p className="text-slate-300 leading-relaxed">
              Gemini AI scans your recent and past Gmail inbox messages (including meeting invitations and action items), parses meeting IDs (e.g. <strong className="text-purple-300">MTG-Q3-BOSS-892</strong>), and automatically organizes actionable tasks with source email references.
            </p>
          </div>
        </div>
      </div>

      {extractSuccessMsg && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 rounded-xl text-xs flex items-center gap-2.5 shadow-md">
          <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{extractSuccessMsg}</span>
        </div>
      )}

      {/* Task Input Form */}
      <form onSubmit={handleAddTask} className="bg-slate-900 border border-slate-800 p-3 rounded-2xl flex flex-col sm:flex-row items-center gap-2">
        <input
          type="text"
          value={newTaskTitle}
          onChange={(e) => setNewTaskTitle(e.target.value)}
          placeholder="Add a new task..."
          className="flex-1 bg-slate-800/80 text-white placeholder-slate-400 text-xs px-4 py-3 rounded-xl border border-slate-700/80 focus:outline-none focus:border-blue-500 w-full"
        />

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={newTaskCategory}
            onChange={(e: any) => setNewTaskCategory(e.target.value)}
            className="bg-slate-800 text-slate-200 text-xs px-3 py-3 rounded-xl border border-slate-700/80 focus:outline-none capitalize"
          >
            <option value="work">Work</option>
            <option value="email">Email</option>
            <option value="urgent">Urgent</option>
            <option value="personal">Personal</option>
          </select>

          <button
            type="submit"
            disabled={!newTaskTitle.trim()}
            className="px-5 py-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold rounded-xl transition-all shadow-md shrink-0 flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Task</span>
          </button>
        </div>
      </form>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between gap-2 overflow-x-auto pb-2">
        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
          {(['all', 'pending', 'completed', 'urgent', 'work', 'email', 'personal'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all ${
                filterCategory === cat ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Task List */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2.5">
        {filteredTasks.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-xs space-y-2">
            <CheckCircle2 className="w-8 h-8 opacity-40 mx-auto" />
            <p>No tasks found in this view.</p>
          </div>
        ) : (
          filteredTasks.map((task) => (
            <div
              key={task.id}
              className={`p-3.5 rounded-xl border transition-all space-y-2 ${
                task.completed
                  ? 'bg-slate-900/40 border-slate-800/60 opacity-60'
                  : 'bg-slate-800/60 border-slate-700/60 hover:border-slate-600'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <button
                    onClick={() => toggleTask(task.id)}
                    className={`p-1 rounded-lg transition-colors mt-0.5 ${
                      task.completed ? 'text-emerald-400' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {task.completed ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
                  </button>

                  <div className="space-y-1 flex-1 min-w-0">
                    <span
                      className={`text-xs font-medium block leading-relaxed ${
                        task.completed ? 'line-through text-slate-500' : 'text-slate-100'
                      }`}
                    >
                      {task.title}
                    </span>

                    {/* Meeting ID Badge & Saved Source Email Badge */}
                    <div className="flex items-center gap-2 flex-wrap mt-1">
                      {task.meetingId && (
                        <span className="text-[11px] font-mono font-bold text-purple-300 bg-purple-950/70 border border-purple-800/70 px-2.5 py-1 rounded-lg flex items-center gap-1.5">
                          <Video className="w-3 h-3 text-purple-400 shrink-0" />
                          <span>Meeting ID: <strong>{task.meetingId}</strong></span>
                        </span>
                      )}

                      {task.sourceEmailSubject && (
                        <button
                          onClick={() => setSelectedEmailDetail({
                            subject: task.sourceEmailSubject!,
                            from: task.sourceEmailFrom || 'Gmail Contact',
                            snippet: task.sourceEmailSnippet,
                          })}
                          className="text-[11px] text-blue-300 bg-blue-950/60 hover:bg-blue-900/80 border border-blue-800/60 px-2.5 py-1 rounded-lg flex items-center gap-1.5 w-fit transition-all group"
                        >
                          <Mail className="w-3 h-3 text-blue-400 shrink-0" />
                          <span className="truncate">Saved Email: <strong className="text-white group-hover:underline">{task.sourceEmailSubject}</strong></span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`px-2 py-0.5 text-[10px] uppercase font-bold tracking-wider rounded-md border ${
                      task.category === 'urgent'
                        ? 'bg-red-500/10 text-red-400 border-red-500/20'
                        : task.category === 'email'
                        ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    {task.category}
                  </span>

                  <button
                    onClick={() => deleteTask(task.id)}
                    className="p-1.5 text-slate-500 hover:text-red-400 rounded-lg hover:bg-slate-800 transition-colors"
                    title="Delete task"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Saved Email Context Modal */}
      {selectedEmailDetail && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Mail className="w-5 h-5 text-blue-400" />
                <h3 className="font-bold text-white text-sm">Saved Email Context</h3>
              </div>
              <button
                onClick={() => setSelectedEmailDetail(null)}
                className="text-slate-400 hover:text-white text-xs font-semibold px-2 py-1 bg-slate-800 rounded-lg"
              >
                Close
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div>
                <span className="text-slate-400">Subject: </span>
                <span className="font-bold text-white">{selectedEmailDetail.subject}</span>
              </div>
              <div>
                <span className="text-slate-400">From: </span>
                <span className="font-semibold text-blue-300">{selectedEmailDetail.from}</span>
              </div>
              {selectedEmailDetail.snippet && (
                <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700/60 text-slate-300 leading-relaxed mt-2">
                  "{selectedEmailDetail.snippet}"
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
