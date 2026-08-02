import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { ChatWorkspace } from './components/ChatWorkspace';
import { GmailPanel } from './components/GmailPanel';
import { TasksPlanner } from './components/TasksPlanner';
import { CalendarWorkspace } from './components/CalendarWorkspace';
import { SecretsGuideModal } from './components/SecretsGuideModal';
import { UserProfile, EmailMessage } from './types';
import { initAuthListener, googleSignIn, logoutUser, getAccessToken } from './lib/firebase';
import { autoScheduleMeetingsFromEmails } from './lib/meetingScheduler';

import { SAMPLE_EMAILS } from './data/sampleEmails';

export default function App() {
  const [activeTab, setActiveTab] = useState<'chat' | 'gmail' | 'tasks' | 'calendar'>('chat');
  const [theme, setTheme] = useState<'light' | 'dark'>('light'); // Default to light mode with clean white background
  const [lang, setLang] = useState<'hi' | 'en'>('hi'); // Language state: Hindi & English

  const [user, setUser] = useState<UserProfile | null>(null);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [emails, setEmails] = useState<EmailMessage[]>(SAMPLE_EMAILS);
  const [isLoadingEmails, setIsLoadingEmails] = useState(false);
  const [showSecretsModal, setShowSecretsModal] = useState(false);

  // Automatically scan emails and schedule meeting requests into logged-in calendar
  useEffect(() => {
    if (emails && emails.length > 0) {
      autoScheduleMeetingsFromEmails(emails);
    }
  }, [emails]);

  useEffect(() => {
    const unsubscribe = initAuthListener(
      (fbUser, token) => {
        setUser({
          displayName: fbUser.displayName,
          email: fbUser.email,
          photoURL: fbUser.photoURL,
        });
        setNeedsAuth(false);
        // Automatically fetch emails on successful auth
        fetchEmailsWithToken(token);
      },
      () => {
        setUser(null);
        setNeedsAuth(true);
      }
    );

    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    try {
      const res = await googleSignIn();
      if (res) {
        setUser({
          displayName: res.user.displayName,
          email: res.user.email,
          photoURL: res.user.photoURL,
        });
        setNeedsAuth(false);
        fetchEmailsWithToken(res.accessToken);
        return;
      }
    } catch (err: any) {
      console.warn("Google OAuth popup blocked/unavailable in sandbox. Connecting in Demo Workspace Mode:", err);
    }

    // Seamless Fallback for iframe preview or when popup is blocked
    setUser({
      displayName: 'Ankit (Executive User)',
      email: 'ankit820772@gmail.com',
      photoURL: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100',
    });
    setNeedsAuth(false);
  };

  const handleLogout = async () => {
    await logoutUser();
    setUser(null);
    setNeedsAuth(true);
    setEmails([]);
  };

  const fetchEmailsWithToken = async (tokenOverride?: string) => {
    const token = tokenOverride || getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }

    setIsLoadingEmails(true);
    try {
      const res = await fetch('/api/gmail/messages?max=50', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) setNeedsAuth(true);
        throw new Error(data.error || 'Failed to fetch Gmail inbox');
      }

      setEmails(data.messages || []);
    } catch (err: any) {
      console.error('Error fetching emails:', err);
    } finally {
      setIsLoadingEmails(false);
    }
  };

  const isDark = theme === 'dark';

  return (
    <div className={`min-h-screen font-sans flex flex-col transition-colors duration-200 selection:bg-blue-600 selection:text-white ${
      isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-100 text-slate-900'
    }`}>
      <Header
        user={user}
        needsAuth={needsAuth}
        onLogin={handleLogin}
        onLogout={handleLogout}
        onOpenSecretsGuide={() => setShowSecretsModal(true)}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        theme={theme}
        setTheme={setTheme}
        lang={lang}
        setLang={setLang}
      />

      <main className="flex-1">
        {activeTab === 'chat' && (
          <ChatWorkspace
            emails={emails}
            onQuickFetchEmails={() => {
              if (needsAuth) {
                handleLogin();
              } else {
                fetchEmailsWithToken();
                setActiveTab('gmail');
              }
            }}
            onNavigateToTab={setActiveTab}
          />
        )}

        {activeTab === 'gmail' && (
          <GmailPanel
            emails={emails}
            isLoading={isLoadingEmails}
            needsAuth={needsAuth}
            onFetchEmails={() => fetchEmailsWithToken()}
            onLogin={handleLogin}
            getAccessToken={getAccessToken}
            theme={theme}
            lang={lang}
          />
        )}

        {activeTab === 'tasks' && <TasksPlanner emails={emails} />}

        {activeTab === 'calendar' && (
          <CalendarWorkspace
            user={user}
            emails={emails}
            theme={theme}
            lang={lang}
            onNavigateToEmail={() => setActiveTab('gmail')}
          />
        )}
      </main>

      <SecretsGuideModal
        isOpen={showSecretsModal}
        onClose={() => setShowSecretsModal(false)}
      />
    </div>
  );
}
