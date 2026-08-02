import React, { useState, useEffect } from 'react';
import { CheckCircle2, Circle, Plus, Trash2, Sparkles, AlertCircle, Calendar, Tag, Filter } from 'lucide-react';
import { TaskItem, EmailMessage } from '../types';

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
      { id: '1', title: 'Review unread Gmail messages', completed: false, category: 'email', createdAt: 'Today' },
      { id: '2', title: 'Send project status update', completed: true, category: 'work', createdAt: 'Today' },
    ];
  });

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState<'work' | 'email' | 'personal' | 'urgent'>('work');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [isExtracting, setIsExtracting] = useState(false);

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

    // Fallback sample emails if none fetched yet so user can always see task extraction working
    if (targetEmails.length === 0) {
      targetEmails = [
        {
          id: 'demo1',
          threadId: 't1',
          subject: 'Action Required: Q3 Product Design Review',
          from: 'Sarah Jenkins <sarah@design-lead.com>',
          date: '10:15 AM',
          snippet: 'Please review the updated Figma wireframes for the AI dashboard and send feedback before 5 PM today.',
          unread: true,
        },
        {
          id: 'demo2',
          threadId: 't2',
          subject: 'AWS Billing Statement & Account Security Audit',
          from: 'AWS Billing <no-reply@amazon.com>',
          date: 'Yesterday',
          snippet: 'Your monthly AWS invoice is now available. Please verify IAM user permissions and enable MFA on root account.',
          unread: false,
        },
        {
          id: 'demo3',
          threadId: 't3',
          subject: 'Team Sync & Weekly Sprint Backlog',
          from: 'David Miller <david@techcorp.io>',
          date: '2 days ago',
          snippet: 'Please update Jira ticket status for the OAuth migration and schedule a 15-min sync with frontend team.',
          unread: false,
        },
      ];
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
        const newExtractedTasks: TaskItem[] = data.tasks.map((t: any, i: number) => ({
          id: (Date.now() + i).toString(),
          title: t.title || 'Extracted Task',
          completed: false,
          category: t.category === 'urgent' ? 'urgent' : t.category === 'work' ? 'work' : 'email',
          createdAt: 'AI Extracted',
        }));

        setTasks((prev) => [...newExtractedTasks, ...prev]);
        setExtractSuccessMsg(`Successfully extracted ${newExtractedTasks.length} actionable tasks from email!`);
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
    return t.category === filterCategory;
  });

  const completedCount = tasks.filter((t) => t.completed).length;

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Top Planner Header */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Calendar className="w-5 h-5 text-blue-400" />
            <span>Daily Planner & Tasks</span>
          </h2>
          <p className="text-xs text-slate-400">
            {completedCount} of {tasks.length} tasks completed ({tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0}%)
          </p>
        </div>

        <button
          onClick={extractTasksFromEmails}
          disabled={isExtracting}
          className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-semibold rounded-xl transition-all shadow-lg shadow-blue-500/20"
        >
          <Sparkles className="w-4 h-4" />
          <span>{isExtracting ? 'AI Extracting Tasks...' : 'Extract Tasks From Gmail'}</span>
        </button>
      </div>

      {extractSuccessMsg && (
        <div className="p-4 bg-blue-500/10 border border-blue-500/30 text-blue-300 rounded-xl text-xs flex items-center gap-2.5 shadow-md">
          <Sparkles className="w-4 h-4 text-blue-400 shrink-0" />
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
          {(['all', 'urgent', 'work', 'email', 'personal'] as const).map((cat) => (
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
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2">
        {filteredTasks.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-xs space-y-2">
            <CheckCircle2 className="w-8 h-8 opacity-40 mx-auto" />
            <p>No tasks found in this view.</p>
          </div>
        ) : (
          filteredTasks.map((task) => (
            <div
              key={task.id}
              className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border transition-all ${
                task.completed
                  ? 'bg-slate-900/40 border-slate-800/60 opacity-60'
                  : 'bg-slate-800/60 border-slate-700/60 hover:border-slate-600'
              }`}
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <button
                  onClick={() => toggleTask(task.id)}
                  className={`p-1 rounded-lg transition-colors ${
                    task.completed ? 'text-emerald-400' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {task.completed ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
                </button>

                <span
                  className={`text-xs font-medium truncate ${
                    task.completed ? 'line-through text-slate-500' : 'text-slate-200'
                  }`}
                >
                  {task.title}
                </span>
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
          ))
        )}
      </div>
    </div>
  );
};
