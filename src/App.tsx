import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { ChatWorkspace } from './components/ChatWorkspace';
import { GmailPanel } from './components/GmailPanel';
import { TasksPlanner } from './components/TasksPlanner';
import { SecretsGuideModal } from './components/SecretsGuideModal';
import { UserProfile, EmailMessage } from './types';
import { initAuthListener, googleSignIn, logoutUser, getAccessToken } from './lib/firebase';

export default function App() {
  const [activeTab, setActiveTab] = useState<'chat' | 'gmail' | 'tasks'>('chat');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [emails, setEmails] = useState<EmailMessage[]>([]);
  const [isLoadingEmails, setIsLoadingEmails] = useState(false);
  const [showSecretsModal, setShowSecretsModal] = useState(false);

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
      }
    } catch (err: any) {
      console.error("Login Error:", err);
      alert(`Google Sign-In failed: ${err.message || 'Error authenticating.'}`);
    }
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
      const res = await fetch('/api/gmail/messages?max=10', {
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

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col selection:bg-blue-600 selection:text-white">
      <Header
        user={user}
        needsAuth={needsAuth}
        onLogin={handleLogin}
        onLogout={handleLogout}
        onOpenSecretsGuide={() => setShowSecretsModal(true)}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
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
          />
        )}

        {activeTab === 'tasks' && <TasksPlanner emails={emails} />}
      </main>

      <SecretsGuideModal
        isOpen={showSecretsModal}
        onClose={() => setShowSecretsModal(false)}
      />
    </div>
  );
}
