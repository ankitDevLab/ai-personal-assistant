import React from 'react';
import { Bot, Mail, Sparkles, LogIn, LogOut, Info, ShieldCheck, CheckCircle2, Sun, Moon, Languages, Calendar, PhoneCall } from 'lucide-react';
import { UserProfile } from '../types';

interface HeaderProps {
  user: UserProfile | null;
  needsAuth: boolean;
  onLogin: () => void;
  onLogout: () => void;
  onOpenSecretsGuide: () => void;
  activeTab: 'chat' | 'gmail' | 'tasks' | 'calendar';
  setActiveTab: (tab: 'chat' | 'gmail' | 'tasks' | 'calendar') => void;
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
  lang: 'hi' | 'en';
  setLang: (lang: 'hi' | 'en') => void;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  needsAuth,
  onLogin,
  onLogout,
  onOpenSecretsGuide,
  activeTab,
  setActiveTab,
  theme,
  setTheme,
  lang,
  setLang,
}) => {
  const isDark = theme === 'dark';

  return (
    <header className={`sticky top-0 z-40 backdrop-blur-md border-b transition-colors ${
      isDark
        ? 'bg-slate-900/95 border-slate-800 text-slate-100'
        : 'bg-white/95 border-slate-200 text-slate-800 shadow-sm'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Identity */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 p-0.5 shadow-lg shadow-blue-500/20">
              <div className={`w-full h-full rounded-[10px] flex items-center justify-center text-blue-500 ${
                isDark ? 'bg-slate-900' : 'bg-white'
              }`}>
                <Bot className="w-5 h-5 animate-pulse" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className={`font-bold text-base tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  Shadow AI
                </h1>
                <span className="px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 rounded-full">
                  Assistant
                </span>
              </div>
              <p className={`text-xs flex items-center gap-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                Gemini 3.6 Flash Active
              </p>
            </div>
          </div>

          {/* Nav Tabs */}
          <nav className={`hidden md:flex items-center p-1 rounded-xl border ${
            isDark ? 'bg-slate-800/60 border-slate-700/50' : 'bg-slate-100 border-slate-200'
          }`}>
            <button
              onClick={() => setActiveTab('chat')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'chat'
                  ? 'bg-blue-600 text-white shadow-md'
                  : isDark
                  ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? 'एआई चैट (AI Chat)' : 'AI Chat & Voice'}</span>
            </button>
            <button
              onClick={() => setActiveTab('gmail')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'gmail'
                  ? 'bg-blue-600 text-white shadow-md'
                  : isDark
                  ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? 'जीमेल वर्कस्पेस (Gmail)' : 'Gmail Workspace'}</span>
              {!needsAuth && user && (
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
              )}
            </button>
            <button
              onClick={() => setActiveTab('tasks')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'tasks'
                  ? 'bg-blue-600 text-white shadow-md'
                  : isDark
                  ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? 'प्लानर व कार्य (Planner)' : 'Planner & Tasks'}</span>
            </button>
            <button
              onClick={() => setActiveTab('calendar')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'calendar'
                  ? 'bg-blue-600 text-white shadow-md'
                  : isDark
                  ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              <span>{lang === 'hi' ? 'कैलेण्डर व मीटिंग (Calendar)' : 'Calendar & Meetings'}</span>
            </button>
          </nav>

          {/* Right Action Bar */}
          <div className="flex items-center gap-2.5">
            {/* Phone Number Call Reminder Pill */}
            <button
              onClick={() => setActiveTab('calendar')}
              className={`hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                isDark
                  ? 'bg-indigo-950/60 text-indigo-300 border-indigo-800 hover:bg-indigo-900/60'
                  : 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100'
              }`}
              title="30-Min Pre-Meeting Voice Call Reminder Active"
            >
              <PhoneCall className="w-3.5 h-3.5 text-indigo-500 animate-pulse" />
              <span>30m Voice Call Active</span>
            </button>

            {/* Language Switcher */}
            <button
              onClick={() => setLang(lang === 'hi' ? 'en' : 'hi')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                isDark
                  ? 'bg-slate-800 text-indigo-300 border-slate-700 hover:bg-slate-700'
                  : 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100'
              }`}
              title="Toggle Language / भाषा बदलें"
            >
              <Languages className="w-3.5 h-3.5 text-indigo-500" />
              <span>{lang === 'hi' ? '🇮🇳 हिंदी' : '🇬🇧 English'}</span>
            </button>

            {/* Light / Dark Mode Toggle */}
            <button
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              className={`p-2 rounded-xl text-xs font-semibold border transition-all ${
                isDark
                  ? 'bg-slate-800 text-amber-300 border-slate-700 hover:bg-slate-700'
                  : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
              }`}
              title={isDark ? 'Switch to Light Mode (White Look)' : 'Switch to Dark Mode'}
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )}
            </button>

            <button
              onClick={onOpenSecretsGuide}
              className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-xl border transition-colors ${
                isDark
                  ? 'text-slate-300 bg-slate-800 border-slate-700 hover:bg-slate-700'
                  : 'text-slate-700 bg-slate-100 border-slate-200 hover:bg-slate-200'
              }`}
              title="Cloud & Secrets Setup Status"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-blue-500" />
              <span>Env Info</span>
            </button>

            {user ? (
              <div className={`flex items-center gap-2 pl-2 border-l ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                {user.photoURL ? (
                  <img src={user.photoURL} alt="Profile" className="w-8 h-8 rounded-full border border-blue-500/30" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-semibold text-xs flex items-center justify-center">
                    {user.displayName?.[0] || 'U'}
                  </div>
                )}
                <div className="hidden lg:block text-left">
                  <p className={`text-xs font-medium truncate max-w-[120px] ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {user.displayName || 'Connected User'}
                  </p>
                  <p className="text-[10px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-semibold">
                    <CheckCircle2 className="w-2.5 h-2.5" />
                    Google Auth
                  </p>
                </div>
                <button
                  onClick={onLogout}
                  className={`p-1.5 rounded-lg transition-colors ${
                    isDark
                      ? 'text-slate-400 hover:text-red-400 hover:bg-slate-800'
                      : 'text-slate-500 hover:text-red-600 hover:bg-slate-100'
                  }`}
                  title="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={onLogin}
                className="gsi-material-button flex items-center gap-2 px-3.5 py-1.5 bg-blue-600 text-white rounded-xl text-xs font-semibold hover:bg-blue-500 transition-all shadow-md shadow-blue-600/20"
              >
                <svg className="w-4 h-4" viewBox="0 0 48 48">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                </svg>
                <span>Connect Gmail</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile Tab bar */}
        <div className={`flex md:hidden border-t py-2 justify-around ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
          <button
            onClick={() => setActiveTab('chat')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium ${
              activeTab === 'chat' ? 'bg-blue-600 text-white' : isDark ? 'text-slate-400' : 'text-slate-600'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? 'चैट' : 'Chat'}</span>
          </button>
          <button
            onClick={() => setActiveTab('gmail')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium ${
              activeTab === 'gmail' ? 'bg-blue-600 text-white' : isDark ? 'text-slate-400' : 'text-slate-600'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? 'जीमेल' : 'Gmail'}</span>
          </button>
          <button
            onClick={() => setActiveTab('tasks')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium ${
              activeTab === 'tasks' ? 'bg-blue-600 text-white' : isDark ? 'text-slate-400' : 'text-slate-600'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? 'कार्य' : 'Tasks'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
