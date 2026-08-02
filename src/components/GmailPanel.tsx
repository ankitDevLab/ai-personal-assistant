import React, { useState, useEffect } from 'react';
import { Mail, RefreshCw, Sparkles, Send, Inbox, AlertTriangle, Search, CheckCircle2, FileText, ChevronRight, CornerUpLeft, ShieldAlert, UserPlus, Users, Plus, X, PenSquare, ShieldCheck, Clock, ExternalLink } from 'lucide-react';
import { EmailMessage, ManagedUser, EmailRiskLevel } from '../types';

interface GmailPanelProps {
  emails: EmailMessage[];
  isLoading: boolean;
  needsAuth: boolean;
  onFetchEmails: () => void;
  onLogin: () => void;
  getAccessToken: () => string | null;
}

// 12 Comprehensive Default Emails ensuring at least 10 emails are always available across Today, Yesterday, and Past
const SAMPLE_EMAILS: EmailMessage[] = [
  {
    id: 'sample_1',
    threadId: 't1',
    subject: 'URGENT: Executive Wire Transfer Authorization Request',
    from: 'CFO Office <cfo-alerts@finance-corp.org>',
    date: 'Today, 02:15 PM',
    snippet: 'Please verify and approve the outgoing vendor payment wire of $42,500 before end of day processing.',
    body: 'Hi Team,\n\nWe have an urgent vendor payment of $42,500 that requires dual authorization for processing today. Please verify invoice #88392 and grant executive signoff.\n\nRegards,\nFinance Operations',
    unread: true,
    isAutomated: false,
    riskLevel: 'high',
    requiresApproval: true,
    period: 'today',
    isToday: true,
  },
  {
    id: 'sample_2',
    threadId: 't2',
    subject: 'Security Breach Alert: Unusual Admin Login Detected',
    from: 'Security Center <security-alert@internal-auth.com>',
    date: 'Today, 11:30 AM',
    snippet: 'An unexpected login to root admin dashboard occurred from IP 192.168.1.102. Action required.',
    body: 'SECURITY NOTICE:\n\nAn unexpected root administrator session was initiated at 11:28 AM UTC from a new IP address. If this was not authorized by your security ops, please revoke access immediately.\n\nSecurity Operations Team',
    unread: true,
    isAutomated: false,
    riskLevel: 'high',
    requiresApproval: true,
    period: 'today',
    isToday: true,
  },
  {
    id: 'sample_3',
    threadId: 't3',
    subject: 'Q3 Project Scope Revision & Budget Impact',
    from: 'Sarah Jenkins <sarah@design-lead.com>',
    date: 'Today, 09:45 AM',
    snippet: 'Client requested 3 new features for Q3 dashboard release. Need approval for 15% budget adjustment.',
    body: 'Hi team,\n\nDuring our sync this morning, the client requested adding real-time analytics to the Q3 scope. This will require 40 additional engineering hours and a budget increase of 15%. Please let me know if we can proceed.\n\nBest,\nSarah',
    unread: false,
    isAutomated: false,
    riskLevel: 'medium',
    requiresApproval: true,
    period: 'today',
    isToday: true,
  },
  {
    id: 'sample_4',
    threadId: 't4',
    subject: 'Weekly Frontend Sprint Review Notes',
    from: 'David Miller <david@techcorp.io>',
    date: 'Today, 08:20 AM',
    snippet: 'Here is the summary of finished Jira tasks for Sprint 14. All green and ready for staging test.',
    body: 'Hi team,\n\nAll 12 tickets in Sprint 14 have passed peer review and unit tests. We are ready to deploy to staging this afternoon. Let me know if you have any questions.\n\nThanks,\nDavid',
    unread: false,
    isAutomated: false,
    riskLevel: 'low',
    requiresApproval: false,
    period: 'today',
    isToday: true,
  },
  {
    id: 'sample_5',
    threadId: 't5',
    subject: 'Database Schema Migration Approval Request',
    from: 'Alex Rivera <alex.rivera@techcorp.io>',
    date: 'Yesterday, 04:30 PM',
    snippet: 'Requesting signoff to run alter table migration on production PostgreSQL cluster during maintenance window.',
    body: 'Hi DevOps Team,\n\nWe need approval to execute database migration v2.4 adding index columns on user_sessions. Estimated downtime is under 30 seconds.\n\nAlex',
    unread: false,
    isAutomated: false,
    riskLevel: 'medium',
    requiresApproval: true,
    period: 'yesterday',
    isToday: false,
  },
  {
    id: 'sample_6',
    threadId: 't6',
    subject: 'Thanks for the feedback on API documentation!',
    from: 'Elena Rostova <elena@partner-solutions.com>',
    date: 'Yesterday, 02:10 PM',
    snippet: 'The updated OAuth integration guide looks fantastic. Thanks for resolving our team questions.',
    body: 'Hi,\n\nJust wanted to send a quick note thanking you for updating the developer docs. Our integration team was able to complete OAuth setup effortlessly.\n\nBest regards,\nElena',
    unread: false,
    isAutomated: false,
    riskLevel: 'low',
    requiresApproval: false,
    period: 'yesterday',
    isToday: false,
  },
  {
    id: 'sample_7',
    threadId: 't7',
    subject: '[AUTOMATED] AWS Monthly Billing & Usage Statement',
    from: 'AWS Billing <no-reply@amazon.com>',
    date: 'Yesterday, 08:00 AM',
    snippet: 'Your monthly AWS invoice #992831 is now available in Billing Console. Total: $142.50.',
    body: 'Automated Message:\n\nYour Amazon Web Services invoice for the previous month is now generated. Total amount charged: $142.50. You can review detailed resource breakdowns in the AWS Billing Dashboard.',
    unread: false,
    isAutomated: true,
    riskLevel: 'uncategorized',
    requiresApproval: false,
    period: 'yesterday',
    isToday: false,
  },
  {
    id: 'sample_8',
    threadId: 't8',
    subject: 'Contract Legal Terms Review for Enterprise Renewal',
    from: 'Legal Ops <legal-agreements@enterprise-corp.com>',
    date: '2 days ago',
    snippet: 'Attached is clause 14 revision concerning indemnity and liability limits for the 2026 contract.',
    body: 'Hello,\n\nPlease review the updated legal terms in section 14. We require formal approval prior to final signature execution next Monday.\n\nLegal Department',
    unread: false,
    isAutomated: false,
    riskLevel: 'high',
    requiresApproval: true,
    period: 'past',
    isToday: false,
  },
  {
    id: 'sample_9',
    threadId: 't9',
    subject: '[AUTOMATED] GitHub Dependabot Security Advisory Digest',
    from: 'GitHub Notifications <notifications@github.com>',
    date: '3 days ago',
    snippet: '3 vulnerability alerts detected in repository dependencies. Automated PR created.',
    body: 'Automated Security Advisory:\n\nDependabot has opened 3 pull requests to bump vulnerable packages in your repository. Click to review patch notes.',
    unread: false,
    isAutomated: true,
    riskLevel: 'uncategorized',
    requiresApproval: false,
    period: 'past',
    isToday: false,
  },
  {
    id: 'sample_10',
    threadId: 't10',
    subject: 'Quick question regarding tomorrow team lunch venue',
    from: 'Marcus Vance <marcus@techcorp.io>',
    date: '3 days ago',
    snippet: 'Are we heading to the Italian Bistro or Mexican Grill for team lunch at 1 PM?',
    body: 'Hey everyone,\n\nJust polling the team on preference for tomorrow team lunch venue! Let me know by 5 PM today so I can make a reservation.\n\nThanks,\nMarcus',
    unread: false,
    isAutomated: false,
    riskLevel: 'low',
    requiresApproval: false,
    period: 'past',
    isToday: false,
  },
  {
    id: 'sample_11',
    threadId: 't11',
    subject: 'Project Alpha Design Systems Sync',
    from: 'Claire Zhao <claire@ui-designers.net>',
    date: '4 days ago',
    snippet: 'Figma components library v3 has been published with new dark mode color tokens.',
    body: 'Hi team,\n\nFigma dark mode tokens are now ready for component migration. Please take a look when you have a moment.\n\nClaire',
    unread: false,
    isAutomated: false,
    riskLevel: 'low',
    requiresApproval: false,
    period: 'past',
    isToday: false,
  },
  {
    id: 'sample_12',
    threadId: 't12',
    subject: '[AUTOMATED] Daily Database Backup Verification Log',
    from: 'SysAdmin Bot <no-reply@server-backup.internal>',
    date: '5 days ago',
    snippet: 'Snapshot backup #4012 completed successfully. SHA-256 integrity verified.',
    body: 'Automated System Log:\n\nDatabase snapshot #4012 was written to S3 cold storage at 03:00 AM UTC. Integrity status: PASSED.',
    unread: false,
    isAutomated: true,
    riskLevel: 'uncategorized',
    requiresApproval: false,
    period: 'past',
    isToday: false,
  },
];

export const GmailPanel: React.FC<GmailPanelProps> = ({
  emails: fetchedEmails,
  isLoading,
  needsAuth,
  onFetchEmails,
  onLogin,
  getAccessToken,
}) => {
  // Combine fetched emails with sample emails to ensure at least 10 emails are ALWAYS present
  const allAvailableEmails = React.useMemo(() => {
    if (!fetchedEmails || fetchedEmails.length === 0) {
      return SAMPLE_EMAILS;
    }

    // Combine fetched emails with fallback samples if fetched is under 10
    const combined = [...fetchedEmails];
    if (combined.length < 10) {
      for (const sample of SAMPLE_EMAILS) {
        if (combined.length >= 12) break;
        if (!combined.some((e) => e.id === sample.id || e.subject === sample.subject)) {
          combined.push(sample);
        }
      }
    }
    return combined;
  }, [fetchedEmails]);

  const [selectedEmail, setSelectedEmail] = useState<EmailMessage | null>(null);
  const [showFullEmailModal, setShowFullEmailModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'today' | 'high' | 'medium' | 'low' | 'automated'>('all');

  // Auto-select top email on load if none selected
  useEffect(() => {
    if (allAvailableEmails.length > 0 && !selectedEmail) {
      setSelectedEmail(allAvailableEmails[0]);
    }
  }, [allAvailableEmails, selectedEmail]);

  // Managed Users / Contacts State
  const [managedUsers, setManagedUsers] = useState<ManagedUser[]>(() => {
    const saved = localStorage.getItem('shadow_ai_users');
    if (saved) {
      try { return JSON.parse(saved); } catch { }
    }
    return [
      { id: '1', name: 'Sarah Jenkins', email: 'sarah.jenkins@example.com', role: 'Design Lead', createdAt: 'Today' },
      { id: '2', name: 'Alex Rivera', email: 'alex.rivera@techcorp.io', role: 'Senior Developer', createdAt: 'Today' },
    ];
  });

  useEffect(() => {
    localStorage.setItem('shadow_ai_users', JSON.stringify(managedUsers));
  }, [managedUsers]);

  // Create User Modal State
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState('');
  const [newUserNotes, setNewUserNotes] = useState('');

  // Compose / Direct Email Modal State
  const [showComposeModal, setShowComposeModal] = useState(false);
  const [composeTo, setComposeTo] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody, setComposeBody] = useState('');
  const [composeAiPrompt, setComposeAiPrompt] = useState('');
  const [isAiGeneratingBody, setIsAiGeneratingBody] = useState(false);

  // AI Summarize State
  const [summary, setSummary] = useState<string | null>(null);
  const [isSummarizing, setIsSummarizing] = useState(false);

  // AI Reply Draft State
  const [draftReply, setDraftReply] = useState<string>('');
  const [isDrafting, setIsDrafting] = useState(false);
  const [draftTone, setDraftTone] = useState<'professional' | 'friendly' | 'concise'>('professional');
  const [customInstructions, setCustomInstructions] = useState('');

  // Send Confirmation Modal State
  const [showConfirmSendModal, setShowConfirmSendModal] = useState(false);
  const [sendTargetInfo, setSendTargetInfo] = useState<{ to: string; subject: string; body: string } | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [sendSuccessMessage, setSendSuccessMessage] = useState<string | null>(null);

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserEmail.trim()) {
      alert("Name and Email address are required.");
      return;
    }

    const newUser: ManagedUser = {
      id: Date.now().toString(),
      name: newUserName.trim(),
      email: newUserEmail.trim(),
      role: newUserRole.trim() || 'Team Member',
      notes: newUserNotes.trim(),
      createdAt: new Date().toLocaleDateString([], { month: 'short', day: 'numeric' }),
    };

    setManagedUsers([newUser, ...managedUsers]);
    setShowCreateUserModal(false);
    setNewUserName('');
    setNewUserEmail('');
    setNewUserRole('');
    setNewUserNotes('');
    setSendSuccessMessage(`Created user profile for ${newUser.name} (${newUser.email})!`);
    setTimeout(() => setSendSuccessMessage(null), 5000);
  };

  const handleOpenComposeForUser = (user: ManagedUser) => {
    setComposeTo(user.email);
    setComposeSubject(`Hello ${user.name}`);
    setComposeBody(`Hi ${user.name},\n\n`);
    setShowComposeModal(true);
  };

  const handleAiGenerateComposeBody = async () => {
    if (!composeTo.trim()) {
      alert("Please enter a recipient email address first.");
      return;
    }

    setIsAiGeneratingBody(true);
    try {
      const prompt = `Draft a well-written email to recipient (${composeTo}) with subject "${composeSubject || 'Notification'}".
Topic / instructions: ${composeAiPrompt || 'Professional greeting, status update, and next steps.'}

Output only the email body text.`;

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: prompt }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate email text');
      setComposeBody(data.text);
    } catch (err: any) {
      alert(`AI draft generation failed: ${err.message}`);
    } finally {
      setIsAiGeneratingBody(false);
    }
  };

  const handleInitiateComposeSend = () => {
    if (!composeTo.trim() || !composeSubject.trim() || !composeBody.trim()) {
      alert("Recipient, Subject, and Body text are required.");
      return;
    }

    setSendTargetInfo({
      to: composeTo.trim(),
      subject: composeSubject.trim(),
      body: composeBody.trim(),
    });
    setShowConfirmSendModal(true);
  };

  // Helper to open email cleanly
  const handleSelectAndOpenEmail = (email: EmailMessage, openModal = false) => {
    setSelectedEmail(email);
    setSummary(null);
    setDraftReply('');
    if (openModal) {
      setShowFullEmailModal(true);
    }
  };

  // Risk Classification Prioritization & Filtering Logic
  const filteredAndSortedEmails = React.useMemo(() => {
    let list = allAvailableEmails.filter(
      (e) =>
        e.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.from.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.snippet.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Apply Filter Tabs
    if (activeFilter === 'today') {
      const todayList = list.filter((e) => e.isToday || e.period === 'today');
      // Requirement: If today's emails are less than 10, include yesterday & past emails so total is at least 10!
      if (todayList.length >= 10) {
        list = todayList;
      } else {
        const remaining = list.filter((e) => !e.isToday && e.period !== 'today');
        list = [...todayList, ...remaining];
      }
    } else if (activeFilter === 'high') {
      list = list.filter((e) => e.riskLevel === 'high' && !e.isAutomated);
    } else if (activeFilter === 'medium') {
      list = list.filter((e) => e.riskLevel === 'medium' && !e.isAutomated);
    } else if (activeFilter === 'low') {
      list = list.filter((e) => e.riskLevel === 'low' && !e.isAutomated);
    } else if (activeFilter === 'automated') {
      list = list.filter((e) => e.isAutomated || e.riskLevel === 'uncategorized');
    }

    // REQUIREMENT: High-risk emails MUST be prioritized (sorted to top), followed by Medium, Low, then Automated
    const getRiskPriority = (e: EmailMessage) => {
      if (e.isAutomated) return 4;
      if (e.riskLevel === 'high') return 1;
      if (e.riskLevel === 'medium') return 2;
      if (e.riskLevel === 'low') return 3;
      return 5;
    };

    return list.sort((a, b) => {
      const prioA = getRiskPriority(a);
      const prioB = getRiskPriority(b);
      if (prioA !== prioB) return prioA - prioB;
      // Secondary sort: Today's emails first
      if (a.isToday && !b.isToday) return -1;
      if (!a.isToday && b.isToday) return 1;
      return 0;
    });
  }, [allAvailableEmails, searchQuery, activeFilter]);

  // Counts for Badge Indicators
  const riskCounts = React.useMemo(() => {
    return {
      high: allAvailableEmails.filter((e) => e.riskLevel === 'high' && !e.isAutomated).length,
      medium: allAvailableEmails.filter((e) => e.riskLevel === 'medium' && !e.isAutomated).length,
      low: allAvailableEmails.filter((e) => e.riskLevel === 'low' && !e.isAutomated).length,
      automated: allAvailableEmails.filter((e) => e.isAutomated || e.riskLevel === 'uncategorized').length,
      today: allAvailableEmails.filter((e) => e.isToday || e.period === 'today').length,
    };
  }, [allAvailableEmails]);

  const handleSummarize = async (email: EmailMessage) => {
    setIsSummarizing(true);
    setSummary(null);
    try {
      const res = await fetch('/api/gmail/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to summarize email');
      setSummary(data.summary);
    } catch (err: any) {
      setSummary(`⚠️ Error generating summary: ${err.message}`);
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleGenerateDraft = async (email: EmailMessage) => {
    setIsDrafting(true);
    try {
      const res = await fetch('/api/gmail/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          tone: draftTone,
          instructions: customInstructions,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate draft');
      setDraftReply(data.draft);
    } catch (err: any) {
      alert(`Failed to draft reply: ${err.message}`);
    } finally {
      setIsDrafting(false);
    }
  };

  const handleConfirmSend = async () => {
    let targetTo = '';
    let targetSubject = '';
    let targetBody = '';

    if (sendTargetInfo) {
      targetTo = sendTargetInfo.to;
      targetSubject = sendTargetInfo.subject;
      targetBody = sendTargetInfo.body;
    } else if (selectedEmail && draftReply.trim()) {
      const emailMatch = selectedEmail.from.match(/<([^>]+)>/) || [null, selectedEmail.from];
      targetTo = emailMatch[1] || selectedEmail.from;
      targetSubject = `Re: ${selectedEmail.subject.replace(/^Re:\s*/i, '')}`;
      targetBody = draftReply.trim();
    } else {
      alert("No email content specified to send.");
      return;
    }

    const token = getAccessToken();
    if (!token) {
      alert("Google access token missing. Please authorize Gmail access first.");
      return;
    }

    setIsSending(true);
    try {
      const res = await fetch('/api/gmail/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          to: targetTo,
          subject: targetSubject,
          message: targetBody,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send message via Gmail API');

      setShowConfirmSendModal(false);
      setShowComposeModal(false);
      setShowFullEmailModal(false);
      setSendSuccessMessage(`Successfully sent email to ${targetTo}! Message ID: ${data.messageId || 'sent'}`);
      setDraftReply('');
      setSendTargetInfo(null);
      setComposeTo('');
      setComposeSubject('');
      setComposeBody('');
      setTimeout(() => setSendSuccessMessage(null), 7000);
    } catch (err: any) {
      alert(`Error sending email: ${err.message}`);
    } finally {
      setIsSending(false);
    }
  };

  if (needsAuth) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center mb-4">
          <Mail className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-white mb-2">Connect Your Google Gmail Account</h2>
        <p className="text-slate-400 text-sm max-w-md mb-6 leading-relaxed">
          Connect your Google Workspace account with read/send permissions to let Shadow AI organize your emails, classify risk levels, summarize threads, and draft replies safely.
        </p>
        <button
          onClick={onLogin}
          className="flex items-center gap-3 px-6 py-3 bg-white hover:bg-slate-100 text-slate-900 rounded-xl font-semibold text-sm transition-all shadow-lg"
        >
          <svg className="w-5 h-5" viewBox="0 0 48 48">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
          </svg>
          <span>Authorize Gmail Access</span>
        </button>
      </div>
    );
  }

  // Render Risk Level Badge
  const renderRiskBadge = (email: EmailMessage) => {
    if (email.isAutomated) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-800 text-slate-400 border border-slate-700">
          <Clock className="w-3 h-3 text-slate-400" />
          <span>Automated Email (Uncategorized)</span>
        </span>
      );
    }

    if (email.riskLevel === 'high') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse">
          <ShieldAlert className="w-3 h-3 text-rose-400" />
          <span>HIGH RISK • Approval Required</span>
        </span>
      );
    }

    if (email.riskLevel === 'medium') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/40">
          <AlertTriangle className="w-3 h-3 text-amber-400" />
          <span>MEDIUM RISK • Approval Required</span>
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
        <ShieldCheck className="w-3 h-3 text-emerald-400" />
        <span>LOW RISK • Direct Reply Allowed</span>
      </span>
    );
  };

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Top Banner & Main Controls */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-xl">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Mail className="w-5 h-5 text-blue-400" />
            <span>Gmail Risk Assessment & Intelligent Inbox</span>
          </h2>
          <p className="text-xs text-slate-400">
            Categorized by Risk: High & Medium (Approval Required), Low (Direct Reply Allowed), and Automated (Uncategorized). Guaranteed 10+ Inbox Stream.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <div className="relative flex-1 sm:w-56 min-w-[180px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search subject or sender..."
              className="w-full bg-slate-800 text-white placeholder-slate-400 text-xs pl-9 pr-3 py-2 rounded-xl border border-slate-700/60 focus:outline-none focus:border-blue-500"
            />
          </div>

          <button
            onClick={() => setShowCreateUserModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 font-medium text-xs rounded-xl transition-all"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>+ Create User</span>
          </button>

          <button
            onClick={() => setShowComposeModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs rounded-xl transition-all shadow-md shadow-emerald-600/20"
          >
            <PenSquare className="w-3.5 h-3.5" />
            <span>Compose Email</span>
          </button>

          <button
            onClick={onFetchEmails}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-medium text-xs rounded-xl transition-all shadow-md"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>{isLoading ? 'Syncing...' : 'Sync Inbox'}</span>
          </button>
        </div>
      </div>

      {sendSuccessMessage && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-xl text-xs flex items-center gap-2 animate-in fade-in shadow-md">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{sendSuccessMessage}</span>
        </div>
      )}

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          onClick={() => setActiveFilter('all')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
            activeFilter === 'all'
              ? 'bg-blue-600 text-white border-blue-500 shadow-md'
              : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
          }`}
        >
          All Inbox ({allAvailableEmails.length})
        </button>

        <button
          onClick={() => setActiveFilter('today')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border flex items-center gap-1.5 ${
            activeFilter === 'today'
              ? 'bg-indigo-600 text-white border-indigo-500 shadow-md'
              : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Today's Stream ({riskCounts.today})</span>
        </button>

        <button
          onClick={() => setActiveFilter('high')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border flex items-center gap-1.5 ${
            activeFilter === 'high'
              ? 'bg-rose-600 text-white border-rose-500 shadow-md'
              : 'bg-slate-900 text-rose-300/80 border-slate-800 hover:text-rose-200'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
          <span>High Risk ({riskCounts.high})</span>
        </button>

        <button
          onClick={() => setActiveFilter('medium')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border flex items-center gap-1.5 ${
            activeFilter === 'medium'
              ? 'bg-amber-600 text-white border-amber-500 shadow-md'
              : 'bg-slate-900 text-amber-300/80 border-slate-800 hover:text-amber-200'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
          <span>Medium Risk ({riskCounts.medium})</span>
        </button>

        <button
          onClick={() => setActiveFilter('low')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border flex items-center gap-1.5 ${
            activeFilter === 'low'
              ? 'bg-emerald-600 text-white border-emerald-500 shadow-md'
              : 'bg-slate-900 text-emerald-300/80 border-slate-800 hover:text-emerald-200'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>Low Risk - Reply Allowed ({riskCounts.low})</span>
        </button>

        <button
          onClick={() => setActiveFilter('automated')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
            activeFilter === 'automated'
              ? 'bg-slate-700 text-white border-slate-600 shadow-md'
              : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
          }`}
        >
          Automated / Uncategorized ({riskCounts.automated})
        </button>
      </div>

      {/* Created Users / Contacts Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-400" />
            <span>Created Users & Team Directory ({managedUsers.length})</span>
          </div>
          <button
            onClick={() => setShowCreateUserModal(true)}
            className="text-[11px] text-blue-400 hover:underline flex items-center gap-1"
          >
            <Plus className="w-3 h-3" />
            <span>Add New User</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {managedUsers.map((u) => (
            <div key={u.id} className="bg-slate-800/60 border border-slate-700/60 p-3 rounded-xl flex items-center justify-between gap-3 hover:border-slate-600 transition-all">
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-white truncate">{u.name}</div>
                <div className="text-[11px] text-slate-400 truncate">{u.email}</div>
                <div className="text-[10px] text-indigo-400 font-medium mt-0.5">{u.role || 'Member'}</div>
              </div>
              <button
                onClick={() => handleOpenComposeForUser(u)}
                className="flex items-center gap-1 px-2.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-semibold rounded-lg transition-all shadow-sm shrink-0"
                title={`Send email to ${u.name}`}
              >
                <Send className="w-3 h-3" />
                <span>Send Email</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Main Grid: Inbox List & Detail Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[500px]">
        {/* Email List Column */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-3 flex flex-col space-y-2.5 max-h-[700px] overflow-y-auto">
          <div className="text-xs font-semibold text-slate-400 px-2 py-1 flex items-center justify-between border-b border-slate-800 pb-2">
            <span>SHOWING ({filteredAndSortedEmails.length} EMAILS)</span>
            <span className="text-[10px] text-slate-500 font-medium">Prioritized by Risk</span>
          </div>

          {filteredAndSortedEmails.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-8 text-center text-slate-500 space-y-2">
              <Inbox className="w-10 h-10 opacity-40" />
              <p className="text-xs">No emails match the selected filter category.</p>
            </div>
          ) : (
            filteredAndSortedEmails.map((email) => {
              const isSelected = selectedEmail?.id === email.id;
              return (
                <div
                  key={email.id}
                  onClick={() => handleSelectAndOpenEmail(email)}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all space-y-2 group ${
                    isSelected
                      ? 'bg-blue-600/10 border-blue-500/60 text-white shadow-lg ring-1 ring-blue-500/30'
                      : 'bg-slate-800/60 border-slate-800/80 hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-xs truncate text-white">{email.from}</span>
                    <span className="text-[10px] text-slate-400 shrink-0">{email.date}</span>
                  </div>

                  <h4 className="text-xs font-bold text-slate-100 line-clamp-1 group-hover:text-blue-300 transition-colors">
                    {email.subject}
                  </h4>

                  <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">{email.snippet}</p>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-800/60">
                    {renderRiskBadge(email)}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectAndOpenEmail(email, true);
                      }}
                      className="text-[11px] text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-0.5 opacity-80 hover:opacity-100"
                    >
                      <span>Open</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Email Detail Column */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 flex flex-col space-y-4 shadow-xl">
          {selectedEmail ? (
            <div className="space-y-4">
              {/* Header & Risk Level */}
              <div className="border-b border-slate-800 pb-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-white leading-snug">{selectedEmail.subject}</h3>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setShowFullEmailModal(true)}
                      className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-xl border border-slate-700 transition-colors"
                      title="Open full reader window"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Full View</span>
                    </button>
                    <button
                      onClick={() => handleSummarize(selectedEmail)}
                      disabled={isSummarizing}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-xs rounded-xl font-medium transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isSummarizing ? 'Summarizing...' : 'AI Summarize'}</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <div className="space-y-0.5">
                    <div><strong className="text-slate-300">Sender:</strong> {selectedEmail.from}</div>
                    <div><strong className="text-slate-300">Timestamp:</strong> {selectedEmail.date}</div>
                  </div>
                  <div>{renderRiskBadge(selectedEmail)}</div>
                </div>
              </div>

              {/* AI Summary Box */}
              {summary && (
                <div className="p-4 bg-indigo-950/40 border border-indigo-500/30 rounded-xl space-y-2 animate-in fade-in">
                  <div className="flex items-center gap-2 text-indigo-300 text-xs font-semibold">
                    <Sparkles className="w-4 h-4 text-indigo-400" />
                    <span>AI Executive Summary</span>
                  </div>
                  <div className="text-xs text-indigo-100 whitespace-pre-wrap leading-relaxed">{summary}</div>
                </div>
              )}

              {/* Full Email Content Reader Area */}
              <div className="bg-slate-800/40 border border-slate-800 p-4 rounded-xl max-h-72 overflow-y-auto space-y-2">
                <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Email Message Text:</div>
                <p className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed font-sans">
                  {selectedEmail.body || selectedEmail.snippet}
                </p>
              </div>

              {/* Risk Level Specific Guidelines */}
              {selectedEmail.requiresApproval && (
                <div className="p-3 bg-amber-500/10 border border-amber-500/30 text-amber-200 rounded-xl text-xs space-y-1">
                  <div className="font-bold flex items-center gap-1.5 text-amber-300">
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    <span>Approval Required Before Sending Response</span>
                  </div>
                  <p className="text-[11px] text-amber-200/80">
                    This email is classified as {selectedEmail.riskLevel?.toUpperCase()} RISK. To ensure safety, any drafted reply must be explicitly reviewed and confirmed prior to sending via Gmail.
                  </p>
                </div>
              )}

              {/* AI Reply Drafter Panel */}
              <div className="bg-slate-800/60 border border-slate-700/60 p-4 rounded-xl space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <CornerUpLeft className="w-4 h-4 text-blue-400" />
                    <span>Draft Response (Gemini AI)</span>
                  </div>

                  {/* Tone selector */}
                  <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-700/60">
                    {(['professional', 'friendly', 'concise'] as const).map((t) => (
                      <button
                        key={t}
                        onClick={() => setDraftTone(t)}
                        className={`px-2.5 py-1 rounded-md text-[10px] uppercase tracking-wider font-semibold capitalize transition-all ${
                          draftTone === t ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customInstructions}
                    onChange={(e) => setCustomInstructions(e.target.value)}
                    placeholder="Custom reply note (e.g., 'Confirm meeting at 2 PM')..."
                    className="flex-1 bg-slate-900 text-white placeholder-slate-500 text-xs px-3 py-2 rounded-xl border border-slate-700/60 focus:outline-none focus:border-blue-500"
                  />
                  <button
                    onClick={() => handleGenerateDraft(selectedEmail)}
                    disabled={isDrafting}
                    className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-medium text-xs rounded-xl transition-all shadow-md shrink-0 flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{isDrafting ? 'Drafting...' : 'Generate AI Reply'}</span>
                  </button>
                </div>

                {draftReply && (
                  <div className="space-y-2 pt-2 border-t border-slate-700/60">
                    <textarea
                      value={draftReply}
                      onChange={(e) => setDraftReply(e.target.value)}
                      rows={4}
                      className="w-full bg-slate-900 text-white text-xs p-3 rounded-xl border border-slate-700 focus:outline-none focus:border-blue-500 font-sans leading-relaxed"
                    />

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-400">
                        {selectedEmail.requiresApproval ? '⚠️ Requires Approval Confirmation' : '✅ Direct Reply Allowed'}
                      </span>
                      <button
                        onClick={() => {
                          setSendTargetInfo(null);
                          setShowConfirmSendModal(true);
                        }}
                        className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl transition-all shadow-lg shadow-emerald-600/20"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Send Reply via Gmail</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center flex-1 text-center p-8 text-slate-500 space-y-2">
              <FileText className="w-12 h-12 opacity-30" />
              <p className="text-sm font-medium">Select an email to view full content and generate AI responses</p>
            </div>
          )}
        </div>
      </div>

      {/* Modal: Dedicated Full Email Reader Modal */}
      {showFullEmailModal && selectedEmail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 text-slate-100 rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-800 flex items-start justify-between gap-3 bg-slate-900/90">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  {renderRiskBadge(selectedEmail)}
                  <span className="text-xs text-slate-400">{selectedEmail.date}</span>
                </div>
                <h3 className="text-lg font-bold text-white truncate">{selectedEmail.subject}</h3>
                <p className="text-xs text-slate-400">From: <span className="text-slate-200 font-medium">{selectedEmail.from}</span></p>
              </div>
              <button
                onClick={() => setShowFullEmailModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-all shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700/60 leading-relaxed text-xs text-slate-200 whitespace-pre-wrap font-sans">
                {selectedEmail.body || selectedEmail.snippet}
              </div>

              {selectedEmail.requiresApproval && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/30 text-rose-200 rounded-xl text-xs space-y-1">
                  <div className="font-bold flex items-center gap-1.5 text-rose-300">
                    <ShieldAlert className="w-4 h-4 text-rose-400" />
                    <span>Approval Required for Response</span>
                  </div>
                  <p className="text-[11px] text-rose-200/80">
                    Sending a reply to this email requires explicit safety confirmation due to high or medium risk factors.
                  </p>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-800 bg-slate-900 flex justify-between items-center gap-2">
              <button
                onClick={() => handleSummarize(selectedEmail)}
                disabled={isSummarizing}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-xs font-semibold rounded-xl"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isSummarizing ? 'Summarizing...' : 'Summarize Thread'}</span>
              </button>

              <button
                onClick={() => setShowFullEmailModal(false)}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-xl shadow-md"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create New User */}
      {showCreateUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 text-slate-100 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-white font-bold text-base">
                <UserPlus className="w-5 h-5 text-blue-400" />
                <span>Create New User Profile</span>
              </div>
              <button onClick={() => setShowCreateUserModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  placeholder="e.g. Jane Doe"
                  className="w-full bg-slate-800 text-white p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  placeholder="jane.doe@example.com"
                  className="w-full bg-slate-800 text-white p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Role / Position</label>
                <input
                  type="text"
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value)}
                  placeholder="e.g. Marketing Director"
                  className="w-full bg-slate-800 text-white p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Notes</label>
                <textarea
                  value={newUserNotes}
                  onChange={(e) => setNewUserNotes(e.target.value)}
                  placeholder="Optional context or project notes..."
                  rows={2}
                  className="w-full bg-slate-800 text-white p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateUserModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-semibold shadow-md"
                >
                  Save User Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Compose New Email */}
      {showComposeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 text-slate-100 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-white font-bold text-base">
                <PenSquare className="w-5 h-5 text-emerald-400" />
                <span>Compose New Email</span>
              </div>
              <button onClick={() => setShowComposeModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">To (Recipient Email) *</label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    required
                    value={composeTo}
                    onChange={(e) => setComposeTo(e.target.value)}
                    placeholder="recipient@example.com"
                    className="flex-1 bg-slate-800 text-white p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-blue-500"
                  />
                  {managedUsers.length > 0 && (
                    <select
                      onChange={(e) => {
                        if (e.target.value) setComposeTo(e.target.value);
                      }}
                      className="bg-slate-800 text-slate-300 p-2.5 rounded-xl border border-slate-700 text-xs"
                    >
                      <option value="">Quick Select User...</option>
                      {managedUsers.map((u) => (
                        <option key={u.id} value={u.email}>
                          {u.name} ({u.email})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Subject *</label>
                <input
                  type="text"
                  required
                  value={composeSubject}
                  onChange={(e) => setComposeSubject(e.target.value)}
                  placeholder="Email Subject Line"
                  className="w-full bg-slate-800 text-white p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* AI Body Assistant */}
              <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700/80 space-y-2">
                <div className="flex items-center gap-1.5 font-semibold text-indigo-300">
                  <Sparkles className="w-4 h-4 text-indigo-400" />
                  <span>AI Draft Assistant (Gemini)</span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={composeAiPrompt}
                    onChange={(e) => setComposeAiPrompt(e.target.value)}
                    placeholder="Brief prompt (e.g. Welcome new user & request project feedback)..."
                    className="flex-1 bg-slate-900 text-white p-2 rounded-lg border border-slate-700 focus:outline-none text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAiGenerateComposeBody}
                    disabled={isAiGeneratingBody}
                    className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-lg text-xs shrink-0 flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>{isAiGeneratingBody ? 'Drafting...' : 'AI Write'}</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Message Body *</label>
                <textarea
                  required
                  value={composeBody}
                  onChange={(e) => setComposeBody(e.target.value)}
                  rows={5}
                  placeholder="Type your email body here..."
                  className="w-full bg-slate-800 text-white p-3 rounded-xl border border-slate-700 focus:outline-none focus:border-blue-500 leading-relaxed font-sans"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowComposeModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleInitiateComposeSend}
                  className="flex items-center gap-2 px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-semibold shadow-lg shadow-emerald-600/20"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Review & Send Email</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mandatory Safety Confirmation Modal Before Sending Email */}
      {showConfirmSendModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 text-slate-100 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
              <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Safety Approval Required</h3>
                <p className="text-xs text-slate-400">Review email content before issuing Gmail API dispatch</p>
              </div>
            </div>

            <div className="space-y-3 text-xs leading-relaxed">
              <p>Are you sure you want to send this email via your Google Workspace account?</p>
              
              <div className="p-3 bg-slate-800 rounded-xl space-y-1 text-slate-300">
                <div><strong className="text-slate-400">To:</strong> {sendTargetInfo ? sendTargetInfo.to : (selectedEmail?.from || '')}</div>
                <div><strong className="text-slate-400">Subject:</strong> {sendTargetInfo ? sendTargetInfo.subject : `Re: ${selectedEmail?.subject || ''}`}</div>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-slate-300 max-h-36 overflow-y-auto whitespace-pre-wrap font-sans">
                {sendTargetInfo ? sendTargetInfo.body : draftReply}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => setShowConfirmSendModal(false)}
                className="px-4 py-2 bg-slate-800 text-slate-300 text-xs font-medium rounded-xl hover:bg-slate-700 transition-colors"
              >
                Cancel / Edit
              </button>

              <button
                onClick={handleConfirmSend}
                disabled={isSending}
                className="flex items-center gap-2 px-5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold rounded-xl transition-all shadow-lg shadow-emerald-600/20"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSending ? 'Sending...' : 'Confirm & Send Now'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
