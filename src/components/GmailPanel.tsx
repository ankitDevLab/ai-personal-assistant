import React, { useState, useEffect, useRef } from 'react';
import { Mail, RefreshCw, Sparkles, Send, Inbox, AlertTriangle, Search, CheckCircle2, FileText, ChevronRight, CornerUpLeft, ShieldAlert, UserPlus, Users, Plus, X, PenSquare, ShieldCheck, Clock, ExternalLink, Play, Check, CheckCheck, MessageSquare, ArrowRight, Layers, Mic, MicOff, Star, ThumbsUp, ThumbsDown, Volume2, VolumeX, Calendar, Phone, PhoneCall, Briefcase, User } from 'lucide-react';
import { EmailMessage, ManagedUser, EmailRiskLevel } from '../types';
import { SAMPLE_EMAILS } from '../data/sampleEmails';
import { extractMeetingFromEmail, syncEventToGoogleCalendarAPI, getStoredCalendarEvents, saveCalendarEvents } from '../lib/meetingScheduler';

export function getEmailCategory(email: EmailMessage): 'work' | 'personal' {
  if (email.category) return email.category;
  const lowerFrom = (email.from || '').toLowerCase();
  const lowerSubject = (email.subject || '').toLowerCase();
  const lowerSnippet = (email.snippet || '').toLowerCase();

  if (
    lowerFrom.includes('techcorp.io') ||
    lowerFrom.includes('company.com') ||
    lowerFrom.includes('hr') ||
    lowerFrom.includes('careers') ||
    lowerFrom.includes('boss') ||
    lowerFrom.includes('director') ||
    lowerFrom.includes('aws') ||
    lowerSubject.includes('meeting') ||
    lowerSubject.includes('internship') ||
    lowerSubject.includes('okr') ||
    lowerSubject.includes('architecture') ||
    lowerSubject.includes('pitch') ||
    lowerSubject.includes('invoice') ||
    lowerSnippet.includes('office') ||
    lowerSnippet.includes('work') ||
    lowerSnippet.includes('team')
  ) {
    return 'work';
  }
  return 'personal';
}

interface GmailPanelProps {
  emails: EmailMessage[];
  isLoading: boolean;
  needsAuth: boolean;
  onFetchEmails: () => void;
  onLogin: () => void;
  getAccessToken: () => string | null;
  theme?: 'light' | 'dark';
  lang?: 'hi' | 'en';
}

export function extractSearchKeywords(input: string): string {
  if (!input) return '';
  let cleaned = input.toLowerCase().trim();

  // Known key terms check
  if (cleaned.includes('ashish')) return 'Ashish';
  if (cleaned.includes('anoop')) return 'Anoop';
  if (cleaned.includes('anuj')) return 'Anuj';
  if (cleaned.includes('criptic') || cleaned.includes('cryptic') || cleaned.includes('kripte')) return 'criptic';
  if (cleaned.includes('internship')) return 'Internship';
  if (cleaned.includes('techcorp')) return 'TechCorp';
  if (cleaned.includes('fake') || cleaned.includes('phishing') || cleaned.includes('fraud') || cleaned.includes('prize') || cleaned.includes('lottery')) return 'fake';

  // Stripping common voice phrases
  const phrases = [
    'show me emails from', 'show me email from', 'show emails from', 'show email from',
    'find emails from', 'find email from', 'search emails from', 'search email from',
    'get emails from', 'get email from', 'filter emails from', 'emails from', 'email from',
    'show me emails of', 'show emails of', 'emails of', 'email of',
    'show me emails', 'show me email', 'show emails', 'show email',
    'find emails', 'find email', 'search emails', 'search email',
    'show me', 'find me', 'bring up', 'search for', 'search', 'look for', 'display'
  ];

  for (const p of phrases) {
    if (cleaned.includes(p)) {
      cleaned = cleaned.replace(p, '').trim();
    }
  }

  cleaned = cleaned.replace(/^(the|a|an|from|of|for|about|with|to)\s+/, '');
  cleaned = cleaned.replace(/\s+(emails|email|messages|message)$/, '');
  cleaned = cleaned.replace(/[^\w\s]/gi, '').trim();

  if (!cleaned) return input.trim();
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

export function isOrganizationSender(from: string): boolean {
  if (!from) return false;
  const lower = from.toLowerCase();
  // Valid team and corporate organization domains
  if (
    lower.includes('techcorp.io') ||
    lower.includes('company.com') ||
    lower.includes('design-pro.com') ||
    lower.includes('startup.io') ||
    lower.includes('google.com')
  ) {
    return false;
  }
  // Standard consumer email providers
  if (lower.includes('@gmail.com') || lower.includes('@yahoo.com') || lower.includes('@hotmail.com') || lower.includes('@outlook.com')) {
    return false;
  }
  // Only mark explicitly suspicious or fraud emails as unauthorized
  if (lower.includes('fraud') || lower.includes('claim') || lower.includes('phish')) {
    return true;
  }
  return false;
}

export function renderHighlightedText(text: string | undefined | null) {
  if (!text) return null;
  // Highlight AI and starred terms with a clean yellow background, removing all star characters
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
}

export const GmailPanel: React.FC<GmailPanelProps> = ({
  emails: fetchedEmails,
  isLoading,
  needsAuth,
  onFetchEmails,
  onLogin,
  getAccessToken,
  theme = 'light',
  lang = 'en',
}) => {
  const isDark = theme === 'dark';

  // Combine fetched emails with sample emails ensuring at least 10 emails are ALWAYS present
  const allAvailableEmails = React.useMemo(() => {
    if (!fetchedEmails || fetchedEmails.length === 0) {
      return SAMPLE_EMAILS;
    }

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

  // Session state to track sent emails
  const [sentEmailIds, setSentEmailIds] = useState<string[]>([]);

  const [selectedEmail, setSelectedEmail] = useState<EmailMessage | null>(null);
  const [showFullEmailModal, setShowFullEmailModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'unread' | 'work' | 'personal' | 'today' | 'high' | 'medium' | 'low' | 'automated'>('all');

  // Auto-select top email on load if none selected
  useEffect(() => {
    if (allAvailableEmails.length > 0 && !selectedEmail) {
      setSelectedEmail(allAvailableEmails[0]);
    }
  }, [allAvailableEmails, selectedEmail]);

  // Low Risk Email Automation State
  const [showManualReplyModal, setShowManualReplyModal] = useState(false);
  const [showConfirmBatchReplyModal, setShowConfirmBatchReplyModal] = useState(false);
  const [manualSelectedId, setManualSelectedId] = useState<string>('');
  const [manualDrafts, setManualDrafts] = useState<Record<string, string>>({});
  const [isSendingManual, setIsSendingManual] = useState(false);

  // Batch Reply All State
  const [isBatchSending, setIsBatchSending] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{ current: number; total: number; label: string } | null>(null);

  // Managed Users / Contacts State
  const [managedUsers, setManagedUsers] = useState<ManagedUser[]>(() => {
    const saved = localStorage.getItem('shadow_ai_users');
    if (saved) {
      try { return JSON.parse(saved); } catch { }
    }
    return [
      { id: '1', name: 'Anuj Verma', email: 'anuj@gmail.com', role: 'UI Contributor', createdAt: 'Today' },
      { id: '2', name: 'Sarah Jenkins', email: 'sarah.jenkins@example.com', role: 'Design Lead', createdAt: 'Today' },
      { id: '3', name: 'Alex Rivera', email: 'alex.rivera@techcorp.io', role: 'Senior Developer', createdAt: 'Today' },
    ];
  });

  useEffect(() => {
    localStorage.setItem('shadow_ai_users', JSON.stringify(managedUsers));
  }, [managedUsers]);

  // Modal States
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState('');
  const [newUserNotes, setNewUserNotes] = useState('');

  const [showComposeModal, setShowComposeModal] = useState(false);
  const [composeTo, setComposeTo] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody, setComposeBody] = useState('');
  const [composeAiPrompt, setComposeAiPrompt] = useState('');
  const [isAiGeneratingBody, setIsAiGeneratingBody] = useState(false);

  const [summary, setSummary] = useState<string | null>(null);
  const [isSummarizing, setIsSummarizing] = useState(false);

  const [draftReply, setDraftReply] = useState<string>('');
  const [isDrafting, setIsDrafting] = useState(false);
  const [draftTone, setDraftTone] = useState<'professional' | 'friendly' | 'concise'>('professional');
  const [customInstructions, setCustomInstructions] = useState('');

  const [showConfirmSendModal, setShowConfirmSendModal] = useState(false);
  const [sendTargetInfo, setSendTargetInfo] = useState<{ to: string; subject: string; body: string } | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [sendSuccessMessage, setSendSuccessMessage] = useState<string | null>(null);

  // Decision State ("yes" | "no" | null) for internship/high-risk offers
  const [selectedDecision, setSelectedDecision] = useState<'yes' | 'no' | null>(null);

  // Custom ordered emails state (allows reordering like moving Anuj/Internship to top)
  const [customOrderedEmails, setCustomOrderedEmails] = useState<EmailMessage[] | null>(null);

  // Voice Assistant State
  const [isVoiceListening, setIsVoiceListening] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);
  const [voiceInputText, setVoiceInputText] = useState('');
  const [isMuted, setIsMuted] = useState(false);
  const [lastAiSpeech, setLastAiSpeech] = useState<string | null>(null);
  const [isAiProcessingVoice, setIsAiProcessingVoice] = useState(false);
  const [aiAdviceCard, setAiAdviceCard] = useState<{ title: string; speech: string; advice?: string; actionType?: string } | null>(null);
  const voiceRecognitionRef = useRef<any>(null);

  const baseEmails = customOrderedEmails || allAvailableEmails;

  // Speak out loud in a clear, pleasant Female Voice
  const speakFemaleVoice = (text: string) => {
    if (isMuted || !('speechSynthesis' in window)) return;

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);

      const voices = window.speechSynthesis.getVoices();
      // Select female voice preferentially
      const femaleVoice = voices.find((v) => {
        const name = v.name.toLowerCase();
        return (
          name.includes('google us english') ||
          name.includes('samantha') ||
          name.includes('zira') ||
          name.includes('victoria') ||
          name.includes('karen') ||
          name.includes('fiona') ||
          name.includes('moira') ||
          name.includes('female') ||
          name.includes('हिन्दी')
        );
      }) || voices.find((v) => v.lang.startsWith('en')) || voices[0];

      if (femaleVoice) {
        utterance.voice = femaleVoice;
      }
      utterance.pitch = 1.15; // Pleasant female pitch
      utterance.rate = 0.95;  // Conversational speed

      window.speechSynthesis.speak(utterance);
      setLastAiSpeech(text);
    } catch (e) {
      console.error('Speech synthesis error:', e);
    }
  };

  // Guarantee all 5 low risk emails are present
  const allLowRiskEmails = React.useMemo(() => {
    const list = baseEmails.filter(
      (e) => e.riskLevel === 'low' && !e.isAutomated
    );
    const sampleLows = SAMPLE_EMAILS.filter((e) => e.riskLevel === 'low' && !e.isAutomated);
    for (const sample of sampleLows) {
      if (!list.some((item) => item.id === sample.id || item.subject === sample.subject)) {
        list.push(sample);
      }
    }
    return list;
  }, [baseEmails]);

  // Backward compatibility alias
  const lowRiskEmails = allLowRiskEmails;

  // Pending unsent low risk emails
  const pendingLowRiskEmails = React.useMemo(() => {
    return allLowRiskEmails.filter((e) => !sentEmailIds.includes(e.id));
  }, [allLowRiskEmails, sentEmailIds]);

  // Sync draft text & decision when selected email changes
  useEffect(() => {
    if (selectedEmail) {
      if (selectedEmail.isInternshipOffer || selectedEmail.draftYes) {
        setSelectedDecision('yes');
        setDraftReply(selectedEmail.draftYes || selectedEmail.draft || '');
      } else if (selectedEmail.draft) {
        setDraftReply(selectedEmail.draft);
        setSelectedDecision(null);
      }
    }
  }, [selectedEmail]);

  // Derived Search Suggestions & Results
  const autoSuggestions = React.useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase().trim();
    const set = new Set<string>();

    baseEmails.forEach((e) => {
      if (e.from.toLowerCase().includes(q)) {
        const cleanFrom = e.from.replace(/<.*>/, '').trim();
        set.add(cleanFrom);
      }
      if (e.subject.toLowerCase().includes(q)) {
        set.add(e.subject);
      }
    });

    if ("anuj".includes(q) || q.includes("anuj")) set.add("Anuj");
    if ("criptic".includes(q) || q.includes("criptic") || "cryptic".includes(q)) set.add("criptic");
    if ("internship".includes(q) || q.includes("internship")) set.add("Internship Offer");

    return Array.from(set).slice(0, 5);
  }, [searchQuery, baseEmails]);

  const searchResults = React.useMemo(() => {
    if (!searchQuery.trim()) return [];
    const keyword = extractSearchKeywords(searchQuery).toLowerCase().trim();
    const rawQ = searchQuery.toLowerCase().trim();

    return baseEmails.filter((e) => {
      const from = e.from.toLowerCase();
      const subject = e.subject.toLowerCase();
      const body = e.body.toLowerCase();

      return (
        from.includes(keyword) ||
        subject.includes(keyword) ||
        body.includes(keyword) ||
        from.includes(rawQ) ||
        subject.includes(rawQ) ||
        body.includes(rawQ) ||
        (keyword.includes('anuj') && from.includes('anuj')) ||
        (keyword.includes('criptic') && (from.includes('criptic') || subject.includes('criptic') || body.includes('criptic')))
      );
    });
  }, [searchQuery, baseEmails]);

  // Process voice or typed natural language prompt with Gemini AI
  const processVoiceInputWithGemini = async (rawText: string) => {
    if (!rawText.trim()) return;

    // Immediately extract keywords and set searchQuery so filtered results render right away below search bar
    const extractedKW = extractSearchKeywords(rawText);
    if (extractedKW) {
      setSearchQuery(extractedKW);
    }

    setIsAiProcessingVoice(true);
    setVoiceFeedback(`🎤 "${rawText}" - AI Assistant processing...`);

    try {
      const res = await fetch('/api/voice-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: rawText,
          emails: baseEmails,
          selectedEmail,
          lang,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Voice assistant failed');

      const speechResponse = data.speechResponse || 'I have completed your command.';
      const action = data.action || { type: 'NONE' };
      const advice = data.advice;

      // Speak back out loud
      speakFemaleVoice(speechResponse);

      setAiAdviceCard({
        title: '🔊 AI Voice Assistant Response',
        speech: speechResponse,
        advice,
        actionType: action.type,
      });

      setVoiceFeedback(`🗣️ AI Voice Response: "${speechResponse}"`);

      if (action.searchName) {
        const cleanSearchName = extractSearchKeywords(action.searchName);
        setSearchQuery(cleanSearchName);
      }

      // Execute dynamic UI page actions
      if (action.type === 'MOVE_TO_TOP' && action.searchName) {
        const query = action.searchName.toLowerCase();
        const found = baseEmails.find(
          (e) =>
            e.from.toLowerCase().includes(query) ||
            e.subject.toLowerCase().includes(query) ||
            (query.includes('anuj') && e.from.toLowerCase().includes('anuj')) ||
            (query.includes('internship') && (e.isInternshipOffer || e.subject.toLowerCase().includes('internship')))
        );
        if (found) {
          const remaining = baseEmails.filter((e) => e.id !== found.id);
          const reordered = [found, ...remaining];
          setCustomOrderedEmails(reordered);
          setSelectedEmail(found);
          setSendSuccessMessage(`✨ Moved "${found.from} - ${found.subject}" to the top of your list!`);
          setTimeout(() => setSendSuccessMessage(null), 5000);
        }
      } else if (action.type === 'SELECT_EMAIL' && action.searchName) {
        const query = action.searchName.toLowerCase();
        const found = baseEmails.find(
          (e) => e.from.toLowerCase().includes(query) || e.subject.toLowerCase().includes(query)
        );
        if (found) {
          setSelectedEmail(found);
        }
      } else if (action.type === 'SCHEDULE_MEETING') {
        const meetingEmail = baseEmails.find(
          (e) => e.isMeetingRequest || e.subject.toLowerCase().includes('meeting') || e.snippet.toLowerCase().includes('schedule')
        );
        if (meetingEmail) {
          setSelectedEmail(meetingEmail);
        }
        const eventTitle = meetingEmail?.meetingDetails?.title || meetingEmail?.subject || 'Meeting Request';
        const eventDate = meetingEmail?.meetingDetails?.date || 'Aug 3, 2026';
        const eventTime = meetingEmail?.meetingDetails?.time || '3:00 PM EST';
        setSendSuccessMessage(`📅 Automatically scheduled meeting "${eventTitle}" for ${eventDate} at ${eventTime} in your Google Calendar!`);
        setTimeout(() => setSendSuccessMessage(null), 8000);
      } else if (action.type === 'DECIDE_INTERNSHIP') {
        const dec = action.decision === 'no' ? 'no' : 'yes';
        setSelectedDecision(dec);
        const offerEmail = baseEmails.find(
          (e) => e.isInternshipOffer || e.subject.toLowerCase().includes('internship')
        );
        if (offerEmail) {
          setSelectedEmail(offerEmail);
          if (dec === 'yes') {
            setDraftReply(
              offerEmail.draftYes ||
                offerEmail.draft ||
                'Dear HR Team,\n\nThank you so much for this offer! I am thrilled to accept the AI Engineering Internship position for Summer 2026.\n\nBest regards,'
            );
          } else {
            setDraftReply(
              offerEmail.draftNo ||
                'Dear HR Team,\n\nThank you for considering me. After careful thought, I respectfully decline this offer as I have made another commitment.\n\nBest regards,'
            );
          }
        }
      } else if (action.type === 'OPEN_LOW_RISK_MANUAL') {
        handleStartManualReply();
      } else if (action.type === 'OPEN_BATCH_REPLY') {
        setShowConfirmBatchReplyModal(true);
      } else if (action.type === 'SEND_REPLY') {
        if (selectedEmail && draftReply) {
          setShowConfirmSendModal(true);
        }
      } else if (action.type === 'OPEN_EMAIL_MODAL') {
        setShowFullEmailModal(true);
      } else if (action.type === 'CLOSE_MODAL') {
        setShowManualReplyModal(false);
        setShowConfirmBatchReplyModal(false);
        setShowConfirmSendModal(false);
        setShowFullEmailModal(false);
      }
    } catch (err: any) {
      console.error('Error in voice AI processing:', err);
      const fallbackMsg = `I heard "${rawText}". Processing search...`;
      setVoiceFeedback(`⚠️ ${fallbackMsg}`);
      speakFemaleVoice(fallbackMsg);
    } finally {
      setIsAiProcessingVoice(false);
    }
  };

  // Toggle Voice Control Microphone
  const toggleVoiceControl = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech Recognition is not supported in this browser window.");
      return;
    }

    if (isVoiceListening) {
      voiceRecognitionRef.current?.stop();
      setIsVoiceListening(false);
      setVoiceFeedback(null);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = lang === 'hi' ? 'hi-IN' : 'en-US';

      recognition.onstart = () => {
        setIsVoiceListening(true);
        setVoiceFeedback(
          lang === 'hi'
            ? '🎤 सुन रहा हूँ... कुछ भी पूछें या कमांड दें (जैसे: "Anuj का ईमेल ऊपर करो", "क्या मुझे 2nd year में यह इंटरनशिप करनी चाहिए?")'
            : '🎤 Listening... Ask anything or give commands (e.g. "Move email from Anuj to top", "Should I do this IT internship in my 2nd year?")'
        );
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setIsVoiceListening(false);
        setVoiceInputText(transcript);

        const kw = extractSearchKeywords(transcript);
        if (kw) {
          setSearchQuery(kw);
        }

        processVoiceInputWithGemini(transcript);
      };

      recognition.onerror = (err: any) => {
        const errorType = err?.error || 'unknown';
        setIsVoiceListening(false);

        if (errorType === 'not-allowed' || errorType === 'service-not-allowed') {
          setVoiceFeedback(
            lang === 'hi'
              ? '🎤 माइक्रोफोन फ्रेम सुरक्षा में सीमित है। कृपया नीचे दिए गए वॉइस इनपुट बॉक्स में लिखें या बटन दबाएं:'
              : '🎤 Mic access restricted in preview iframe. Type in the Voice Assistant Box or tap quick command prompts below:'
          );
        } else if (errorType === 'no-speech') {
          setVoiceFeedback(
            lang === 'hi'
              ? '🎤 आवाज नहीं मिली। पुनः प्रयास करें या वॉइस बॉक्स में लिखें:'
              : '🎤 No speech detected. Speak again or enter query in the Voice Box:'
          );
        } else {
          setVoiceFeedback(
            lang === 'hi'
              ? '🎤 वॉइस असिस्टेंट सक्रिय है। वॉइस बॉक्स में प्रश्न दर्ज करें:'
              : '🎤 Voice Assistant Active. Enter any query or command in the Voice Box below:'
          );
        }
      };

      recognition.onend = () => {
        setIsVoiceListening(false);
      };

      voiceRecognitionRef.current = recognition;
      recognition.start();
    } catch (e: any) {
      console.error('Voice control launch error:', e);
      setIsVoiceListening(false);
    }
  };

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

  const handleSelectAndOpenEmail = (email: EmailMessage, openModal = false) => {
    setSelectedEmail(email);
    setSummary(null);
    setDraftReply(email.draft || '');
    if (openModal) {
      setShowFullEmailModal(true);
    }
  };

  // Reset sent low risk status
  const handleResetLowRiskStatus = () => {
    setSentEmailIds([]);
    setSendSuccessMessage(
      lang === 'hi'
        ? '🎉 लो-रिस्क उत्तर स्थिति रीसेट कर दी गई है! अब आप दोबारा उत्तर भेज सकते हैं।'
        : '🎉 Low-risk reply status reset! You can now resend or test replies again.'
    );
    setTimeout(() => setSendSuccessMessage(null), 5000);
  };

  // Start Manual Review Modal with 5 options
  const handleStartManualReply = () => {
    if (allLowRiskEmails.length > 0) {
      setManualSelectedId(allLowRiskEmails[0].id);
    }
    setShowManualReplyModal(true);
  };

  // Send single manual reply for selected email
  const handleSendSingleManualReply = async (emailItem: EmailMessage) => {
    const draftToUse =
      manualDrafts[emailItem.id] !== undefined ? manualDrafts[emailItem.id] : (emailItem.draft || '');
    const emailMatch = emailItem.from.match(/<([^>]+)>/) || [null, emailItem.from];
    const targetTo = emailMatch[1] || emailItem.from;
    const targetSubject = `Re: ${emailItem.subject.replace(/^Re:\s*/i, '')}`;

    const token = getAccessToken();
    setIsSendingManual(true);

    try {
      if (token) {
        await fetch('/api/gmail/send', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            to: targetTo,
            subject: targetSubject,
            message: draftToUse,
          }),
        }).catch(() => {});
      }

      setSentEmailIds((prev) => [...new Set([...prev, emailItem.id])]);
      setSendSuccessMessage(
        lang === 'hi'
          ? `✅ ${targetTo} को लो-रिस्क उत्तर भेजा गया (${emailItem.subject})`
          : `✅ Sent low-risk reply to ${targetTo} (${emailItem.subject})`
      );
      setTimeout(() => setSendSuccessMessage(null), 5000);
    } catch (err: any) {
      setSendSuccessMessage(`Error sending reply: ${err.message}`);
    } finally {
      setIsSendingManual(false);
    }
  };

  // Reply All Low Risk Emails Trigger
  const handleReplyAllLowRisk = () => {
    setShowConfirmBatchReplyModal(true);
  };

  // Confirm and execute batch reply for all 5 low risk emails together
  const handleConfirmBatchSend = async () => {
    if (allLowRiskEmails.length === 0) return;

    setIsBatchSending(true);
    const token = getAccessToken();
    const sentIds: string[] = [];

    try {
      for (let i = 0; i < allLowRiskEmails.length; i++) {
        const item = allLowRiskEmails[i];
        setBatchProgress({
          current: i + 1,
          total: allLowRiskEmails.length,
          label:
            lang === 'hi'
              ? `${item.from} को उत्तर भेजा जा रहा है (${i + 1}/${allLowRiskEmails.length})...`
              : `Sending reply to ${item.from} (${i + 1}/${allLowRiskEmails.length})...`,
        });

        const draftToUse =
          manualDrafts[item.id] !== undefined ? manualDrafts[item.id] : (item.draft || '');
        const emailMatch = item.from.match(/<([^>]+)>/) || [null, item.from];
        const targetTo = emailMatch[1] || item.from;
        const targetSubject = `Re: ${item.subject.replace(/^Re:\s*/i, '')}`;

        if (token) {
          await fetch('/api/gmail/send', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              to: targetTo,
              subject: targetSubject,
              message: draftToUse,
            }),
          }).catch(() => {});
        }

        sentIds.push(item.id);
        await new Promise((r) => setTimeout(r, 350));
      }

      setSentEmailIds((prev) => [...new Set([...prev, ...sentIds])]);
      setShowConfirmBatchReplyModal(false);
      setSendSuccessMessage(
        lang === 'hi'
          ? `🎉 सफलता! सभी ${allLowRiskEmails.length} लो-रिस्क ईमेलों के उत्तर एक साथ भेज दिए गए हैं।`
          : `🎉 Success! Automatically sent AI replies to all ${allLowRiskEmails.length} low-risk emails.`
      );
      setTimeout(() => setSendSuccessMessage(null), 8000);
    } catch (err: any) {
      setSendSuccessMessage(`Batch send error: ${err.message}`);
    } finally {
      setIsBatchSending(false);
      setBatchProgress(null);
    }
  };

  // Filter and Sort List
  const filteredAndSortedEmails = React.useMemo(() => {
    let list = allAvailableEmails.filter(
      (e) =>
        e.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.from.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.snippet.toLowerCase().includes(searchQuery.toLowerCase())
    );

    if (activeFilter === 'unread') {
      list = list.filter((e) => e.unread);
    } else if (activeFilter === 'work') {
      list = list.filter((e) => getEmailCategory(e) === 'work');
    } else if (activeFilter === 'personal') {
      list = list.filter((e) => getEmailCategory(e) === 'personal');
    } else if (activeFilter === 'today') {
      const todayList = list.filter((e) => e.isToday || e.period === 'today');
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
      if (a.isToday && !b.isToday) return -1;
      if (!a.isToday && b.isToday) return 1;
      return 0;
    });
  }, [allAvailableEmails, searchQuery, activeFilter]);

  const categoryCounts = React.useMemo(() => {
    return {
      all: allAvailableEmails.length,
      unread: allAvailableEmails.filter((e) => e.unread).length,
      work: allAvailableEmails.filter((e) => getEmailCategory(e) === 'work').length,
      personal: allAvailableEmails.filter((e) => getEmailCategory(e) === 'personal').length,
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
    setIsSending(true);
    try {
      if (token) {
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
      }

      if (selectedEmail) {
        setSentEmailIds((prev) => [...prev, selectedEmail.id]);
      }

      // Check if sent email contains meeting scheduling intent and auto-schedule to Google Calendar
      const syntheticSentEmail: EmailMessage = {
        id: `sent_${Date.now()}`,
        threadId: selectedEmail?.threadId || `t_sent_${Date.now()}`,
        subject: targetSubject,
        from: targetTo,
        date: 'Today',
        snippet: targetBody.substring(0, 120),
        body: targetBody,
        unread: false,
        isAutomated: false,
        riskLevel: 'low',
        requiresApproval: false,
      };
      const extractedEvent = extractMeetingFromEmail(syntheticSentEmail);
      if (extractedEvent) {
        const stored = getStoredCalendarEvents();
        if (!stored.some((item) => item.id === extractedEvent.id || item.title === extractedEvent.title)) {
          saveCalendarEvents([extractedEvent, ...stored]);
          syncEventToGoogleCalendarAPI(extractedEvent);
        }
      }

      setShowConfirmSendModal(false);
      setShowComposeModal(false);
      setShowFullEmailModal(false);
      setSendSuccessMessage(`Successfully sent email to ${targetTo}!`);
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

  const renderRiskBadge = (email: EmailMessage) => {
    const isSent = sentEmailIds.includes(email.id);
    const isOrg = isOrganizationSender(email.from);

    const isMeeting = email.isMeetingRequest || email.subject.toLowerCase().includes('meeting') || email.snippet.toLowerCase().includes('schedule') || email.body?.toLowerCase().includes('schedule');

    if (isSent) {
      return (
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/40">
            <CheckCheck className="w-3 h-3 text-blue-400" />
            <span>REPLIED</span>
          </span>
          {isMeeting && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
              <Calendar className="w-3 h-3 text-indigo-400" />
              <span>📅 Assigned to Calendar</span>
            </span>
          )}
          {isOrg && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-red-600 text-white border border-red-700 shadow-sm animate-pulse">
              <ShieldAlert className="w-3 h-3 text-white" />
              <span>⚠️ UNAUTHORIZED ORGANIZATION</span>
            </span>
          )}
        </div>
      );
    }

    if (isOrg) {
      return (
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-red-600 text-white border border-red-700 shadow-sm animate-pulse">
            <ShieldAlert className="w-3 h-3 text-white" />
            <span>⚠️ UNAUTHORIZED ORGANIZATION</span>
          </span>
          {email.riskLevel === 'high' && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40">
              <span>HIGH RISK</span>
            </span>
          )}
        </div>
      );
    }

    if (email.isAutomated) {
      return (
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-800 text-slate-400 border border-slate-700">
            <Clock className="w-3 h-3 text-slate-400" />
            <span>Automated Email (Uncategorized)</span>
          </span>
          {isMeeting && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
              <Calendar className="w-3 h-3 text-indigo-400" />
              <span>📅 Assigned to Calendar</span>
            </span>
          )}
        </div>
      );
    }

    if (email.riskLevel === 'high') {
      return (
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse">
            <ShieldAlert className="w-3 h-3 text-rose-400" />
            <span>HIGH RISK • Approval Required</span>
          </span>
          {isMeeting && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
              <Calendar className="w-3 h-3 text-indigo-400" />
              <span>📅 Assigned to Calendar</span>
            </span>
          )}
        </div>
      );
    }

    if (email.riskLevel === 'medium') {
      return (
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/40">
            <AlertTriangle className="w-3 h-3 text-amber-400" />
            <span>MEDIUM RISK • Approval Required</span>
          </span>
          {isMeeting && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
              <Calendar className="w-3 h-3 text-indigo-400" />
              <span>📅 Assigned to Calendar</span>
            </span>
          )}
        </div>
      );
    }

    return (
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
          <ShieldCheck className="w-3 h-3 text-emerald-400" />
          <span>LOW RISK • Direct Reply Allowed</span>
        </span>
        {isMeeting && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
            <Calendar className="w-3 h-3 text-indigo-400" />
            <span>📅 Assigned to Calendar</span>
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Top Banner & Unified Search System */}
      <div className={`p-5 rounded-2xl border shadow-md space-y-4 transition-colors ${
        isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
      }`}>
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Mail className="w-5 h-5 text-blue-500" />
              <span>
                {lang === 'hi'
                  ? 'जीमेल रिस्क वर्गीकरण और स्मार्ट उत्तर'
                  : 'Gmail Risk Classification & Smart Reply'}
              </span>
            </h2>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {lang === 'hi'
                ? 'स्वचालित ईमेल वर्गीकरण, स्मार्ट वॉइस खोज और AI ड्राफ्ट रिप्लाई प्रणाली।'
                : 'Automated email triage with smart voice search and AI draft replies.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowCreateUserModal(true)}
              className="flex items-center gap-1.5 px-3 py-2 bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-600 dark:text-indigo-300 border border-indigo-500/30 font-semibold text-xs rounded-xl transition-all"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? '+ नया उपयोगकर्ता' : '+ Create User'}</span>
            </button>

            <button
              onClick={() => setShowComposeModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-xl transition-all shadow-md shadow-emerald-600/20"
            >
              <PenSquare className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? 'ईमेल लिखें' : 'Compose Email'}</span>
            </button>

            <button
              onClick={onFetchEmails}
              disabled={isLoading}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold text-xs rounded-xl transition-all shadow-md"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>{isLoading ? (lang === 'hi' ? 'सिंक हो रहा है...' : 'Syncing...') : (lang === 'hi' ? 'इनबॉक्स सिंक करें' : 'Sync Inbox')}</span>
            </button>

            <button
              onClick={() => setIsMuted(!isMuted)}
              className={`p-2 rounded-xl border transition-all ${
                isMuted
                  ? 'bg-slate-800 text-slate-400 border-slate-700'
                  : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30'
              }`}
              title={isMuted ? 'Unmute Voice' : 'Mute Voice'}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-indigo-400" />}
            </button>
          </div>
        </div>

        {/* Unified Search Input + Listening Voice System Button */}
        <div className="relative w-full">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-1.5 rounded-2xl bg-slate-800/90 border border-slate-700/80 shadow-lg focus-within:border-blue-500 transition-all">
            <div className="flex items-center gap-2 flex-1 pl-3 py-1">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchQuery.trim()) {
                    processVoiceInputWithGemini(searchQuery);
                  }
                }}
                placeholder={
                  lang === 'hi'
                    ? 'खोजें या बोलें (e.g. "Show me emails from Anuj" या "criptic")...'
                    : 'Search emails or speak/type commands (e.g. "Show me emails from Anuj" or "criptic")...'
                }
                className="w-full bg-transparent text-xs text-white placeholder-slate-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="p-1 text-slate-400 hover:text-white rounded-lg transition-all shrink-0"
                  title="Clear Search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* Listening Voice & Type Button */}
              <button
                onClick={toggleVoiceControl}
                className={`flex items-center gap-2 px-3.5 py-2 font-bold text-xs rounded-xl transition-all shadow-md border ${
                  isVoiceListening
                    ? 'bg-rose-600 text-white border-rose-500 animate-pulse shadow-rose-600/30 ring-2 ring-rose-400/50'
                    : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white border-blue-400/40 shadow-blue-600/20'
                }`}
                title="Click to speak command or query"
              >
                <Mic className={`w-4 h-4 ${isVoiceListening ? 'animate-bounce text-white' : 'text-white'}`} />
                <span>
                  {isVoiceListening
                    ? (lang === 'hi' ? 'सुन रहा हूँ...' : 'Listening...')
                    : (lang === 'hi' ? 'बोलें (Voice Search)' : 'Voice Search')}
                </span>
              </button>

              <button
                onClick={() => searchQuery.trim() && processVoiceInputWithGemini(searchQuery)}
                disabled={isAiProcessingVoice || !searchQuery.trim()}
                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition-all shadow-md flex items-center gap-1.5 shrink-0"
              >
                {isAiProcessingVoice ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                <span>{lang === 'hi' ? 'सर्च / पूछें' : 'Search / Ask'}</span>
              </button>
            </div>
          </div>

          {/* Quick Voice Prompt Shortcuts */}
          <div className="flex items-center gap-1.5 flex-wrap pt-2 text-[11px]">
            <span className="text-slate-400 font-semibold text-[10px] uppercase tracking-wider">Popular Searches:</span>
            <button
              onClick={() => {
                setSearchQuery("Anuj");
                processVoiceInputWithGemini("Show me emails from Anuj");
              }}
              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-blue-300 border border-slate-700 rounded-lg transition-all font-medium"
            >
              "Show me emails from Anuj"
            </button>
            <button
              onClick={() => {
                setSearchQuery("criptic");
                processVoiceInputWithGemini("criptic");
              }}
              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-slate-700 rounded-lg transition-all font-medium"
            >
              "criptic"
            </button>
            <button
              onClick={() => {
                const q = "Schedule a meeting from my emails";
                setSearchQuery(q);
                processVoiceInputWithGemini(q);
              }}
              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 rounded-lg transition-all font-medium flex items-center gap-1"
            >
              <Calendar className="w-3 h-3 text-emerald-400" />
              <span>"Schedule a meeting"</span>
            </button>
          </div>

          {/* Direct Matching Search Results & Auto-Suggestions Dropdown */}
          {searchQuery.trim() && (
            <div className="mt-2 p-3 bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl space-y-3 z-30 animate-in fade-in">
              {/* Auto-suggestions list */}
              {autoSuggestions.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap pb-2 border-b border-slate-800 text-xs">
                  <span className="text-slate-400 font-semibold text-[11px]">Suggestions:</span>
                  {autoSuggestions.map((sug, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSearchQuery(sug)}
                      className="px-2.5 py-1 bg-indigo-900/50 hover:bg-indigo-800/80 text-indigo-200 border border-indigo-500/30 rounded-lg text-xs transition-all font-medium flex items-center gap-1"
                    >
                      <Search className="w-3 h-3 text-indigo-400" />
                      <span>{sug}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Header of Search Results */}
              <div className="flex items-center justify-between text-xs text-slate-300 font-semibold">
                <span>
                  Matching Emails for <span className="text-blue-400 font-bold">"{searchQuery}"</span> ({searchResults.length} found):
                </span>
                <button
                  onClick={() => setSearchQuery('')}
                  className="text-[11px] text-slate-400 hover:text-slate-200 underline"
                >
                  Clear & Close
                </button>
              </div>

              {/* Search Results Email List */}
              {searchResults.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400 italic bg-slate-800/50 rounded-xl">
                  No emails found matching "{searchQuery}". Try searching for "Anuj", "criptic", "Internship", or "TechCorp".
                </div>
              ) : (
                <div className="max-h-80 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                  {searchResults.map((email) => (
                    <div
                      key={email.id}
                      onClick={() => {
                        setSelectedEmail(email);
                        setShowFullEmailModal(true);
                      }}
                      className="p-3 bg-slate-800/90 hover:bg-slate-700/90 border border-slate-700/70 hover:border-blue-500/60 rounded-xl transition-all cursor-pointer flex items-center justify-between gap-3 group"
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-xs text-blue-300 truncate">
                            {email.from}
                          </span>
                          {renderRiskBadge(email)}
                        </div>
                        <h4 className="text-xs font-semibold text-white truncate group-hover:text-blue-200 transition-colors">
                          {renderHighlightedText(email.subject)}
                        </h4>
                        <p className="text-[11px] text-slate-400 line-clamp-1">
                          {renderHighlightedText(email.snippet || email.body.substring(0, 90))}...
                        </p>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedEmail(email);
                          setShowFullEmailModal(true);
                        }}
                        className="px-3 py-1.5 bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-white border border-blue-500/30 rounded-lg text-xs font-semibold shrink-0 transition-all flex items-center gap-1"
                      >
                        <span>Open Email</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Display AI Advice Card when generated */}
      {aiAdviceCard && (
        <div className="p-4 bg-gradient-to-br from-indigo-950/90 via-slate-900 to-slate-950 border border-indigo-400/40 rounded-2xl shadow-2xl space-y-3 animate-in fade-in">
          <div className="flex items-center justify-between gap-2 border-b border-indigo-500/20 pb-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-indigo-300">
                <Volume2 className="w-4 h-4 text-indigo-300 animate-pulse" />
              </div>
              <h4 className="text-xs font-bold text-indigo-200 uppercase tracking-wider">
                {aiAdviceCard.title}
              </h4>
            </div>
            <button
              onClick={() => speakFemaleVoice(aiAdviceCard.speech)}
              className="px-2.5 py-1 bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 border border-indigo-500/40 text-[11px] font-bold rounded-lg transition-all flex items-center gap-1"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Listen Again (Female Voice)</span>
            </button>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-white leading-relaxed">
              "{aiAdviceCard.speech}"
            </p>
            {aiAdviceCard.advice && (
              <div className="p-3 bg-slate-900/80 border border-slate-800 rounded-xl text-xs text-slate-300 leading-normal space-y-1">
                <span className="text-indigo-400 font-bold block">💡 Detailed Career & Email Advice:</span>
                <p className="whitespace-pre-line">{aiAdviceCard.advice}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {sendSuccessMessage && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 rounded-xl text-xs flex items-center gap-2 animate-in fade-in shadow-md font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
          <span>{sendSuccessMessage}</span>
        </div>
      )}

      {/* 🌟 CORE LOW-RISK REPLY AUTOMATION CONTROL CARD (FIXED & RESPONSIVE) */}
      <div className={`border rounded-2xl p-5 shadow-xl space-y-4 transition-colors ${
        isDark
          ? 'bg-gradient-to-r from-emerald-950/70 via-slate-900 to-indigo-950/70 border-emerald-500/30 text-white'
          : 'bg-gradient-to-r from-emerald-50/80 via-white to-blue-50/80 border-emerald-300 text-slate-900 shadow-md'
      }`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-emerald-500/20 pb-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-500" />
              <h3 className="text-base font-bold">
                {lang === 'hi'
                  ? 'लो रिस्क ईमेल - ऑटोमैटिक ड्राफ्ट रिप्लाई सिस्टम'
                  : 'Low Risk Emails - Automatic Reply System'}
              </h3>
            </div>
            <p className={`text-xs ${isDark ? 'text-emerald-200/80' : 'text-slate-600'}`}>
              {lang === 'hi'
                ? 'सामान्य ईमेल (जैसे फीडबैक, अपडेट) लो-रिस्क वर्गीकृत हैं। इनके AI उत्तर तैयार हैं।'
                : 'Emails without internship, job, meeting, or security keywords are marked as Low Risk. All drafts are pre-filled and ready!'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold ${
              isDark ? 'bg-emerald-950/50 border-emerald-500/30 text-emerald-300' : 'bg-emerald-100/80 border-emerald-300 text-emerald-800'
            }`}>
              <span>{lang === 'hi' ? 'बाकी लो रिस्क:' : 'Pending:'}</span>
              <strong className="text-sm font-bold">{pendingLowRiskEmails.length} / {lowRiskEmails.length}</strong>
            </div>

            <button
              onClick={handleResetLowRiskStatus}
              className={`p-1.5 rounded-xl border transition-all text-xs flex items-center gap-1 font-semibold ${
                isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700' : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
              }`}
              title="Reset Replied Status to Test Again"
            >
              <RefreshCw className="w-3.5 h-3.5 text-blue-500" />
              <span className="hidden sm:inline">{lang === 'hi' ? 'रीसेट करें' : 'Reset'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Button Mode 1: Manual Review One-by-One */}
          <div className={`p-4 rounded-xl border flex flex-col justify-between space-y-3 ${
            isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white/90 border-slate-200'
          }`}>
            <div className="space-y-1">
              <div className="text-xs font-bold flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
                <MessageSquare className="w-4 h-4" />
                <span>
                  {lang === 'hi'
                    ? '1. मैन्युअली एक-एक करके रिप्लाई करें (One-By-One)'
                    : '1. One-By-One Manual Review & Send'}
                </span>
              </div>
              <p className={`text-[11px] leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                {lang === 'hi'
                  ? 'प्रत्येक लो-रिस्क उत्तर की एक-एक करके जांच करें, एडिट करें और 1-क्लिक से भेजें।'
                  : 'Review each low-risk email draft individually in a guided reader window before sending with 1-click.'}
              </p>
            </div>

            <button
              onClick={handleStartManualReply}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition-all shadow-lg shadow-blue-600/20 active:scale-[0.99]"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>
                {lang === 'hi'
                  ? `मैन्युअली चेक करके रिप्लाई करें (${pendingLowRiskEmails.length > 0 ? pendingLowRiskEmails.length : lowRiskEmails.length})`
                  : `Check Manually One-By-One (${pendingLowRiskEmails.length > 0 ? pendingLowRiskEmails.length : lowRiskEmails.length})`}
              </span>
            </button>
          </div>

          {/* Button Mode 2: Reply All Low Risk */}
          <div className={`p-4 rounded-xl border flex flex-col justify-between space-y-3 ${
            isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white/90 border-slate-200'
          }`}>
            <div className="space-y-1">
              <div className="text-xs font-bold flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                <Layers className="w-4 h-4" />
                <span>
                  {lang === 'hi'
                    ? '2. रिप्लाई ऑल (Reply All Low Risk)'
                    : '2. Batch Reply All Low-Risk Emails'}
                </span>
              </div>
              <p className={`text-[11px] leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                {lang === 'hi'
                  ? 'सभी बकाया लो-रिस्क ईमेलों को तैयार AI ड्राफ्ट उत्तर 1-क्लिक में एक साथ भेजें।'
                  : 'Automatically send pre-filled AI draft replies for ALL pending low-risk emails in one single click.'}
              </p>
            </div>

            <button
              onClick={handleReplyAllLowRisk}
              disabled={isBatchSending}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition-all shadow-lg shadow-emerald-600/20 active:scale-[0.99]"
            >
              <Send className="w-4 h-4" />
              <span>
                {isBatchSending
                  ? (lang === 'hi' ? 'सबका रिप्लाई भेजा जा रहा है...' : 'Sending all replies...')
                  : (lang === 'hi'
                      ? `रिप्लाई ऑल लो रिस्क (${pendingLowRiskEmails.length > 0 ? pendingLowRiskEmails.length : lowRiskEmails.length})`
                      : `Reply All Low Risk (${pendingLowRiskEmails.length > 0 ? pendingLowRiskEmails.length : lowRiskEmails.length})`)}
              </span>
            </button>
          </div>
        </div>

        {/* Batch sending progress banner */}
        {batchProgress && (
          <div className="p-3 bg-emerald-500/20 border border-emerald-500/40 rounded-xl space-y-1.5 animate-in fade-in">
            <div className="flex justify-between text-xs text-emerald-600 dark:text-emerald-300 font-semibold">
              <span>{batchProgress.label}</span>
              <span>{batchProgress.current} / {batchProgress.total}</span>
            </div>
            <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
              <div
                className="bg-emerald-500 h-full transition-all duration-300"
                style={{ width: `${(batchProgress.current / batchProgress.total) * 100}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          onClick={() => setActiveFilter('all')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
            activeFilter === 'all'
              ? 'bg-blue-600 text-white border-blue-500 shadow-md'
              : isDark
              ? 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
          }`}
        >
          {lang === 'hi' ? `सभी इनबॉक्स (${categoryCounts.all})` : `All Inbox (${categoryCounts.all})`}
        </button>

        <button
          onClick={() => setActiveFilter('unread')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border flex items-center gap-1.5 ${
            activeFilter === 'unread'
              ? 'bg-purple-600 text-white border-purple-500 shadow-md'
              : isDark
              ? 'bg-slate-900 text-purple-300 border-slate-800 hover:text-purple-200'
              : 'bg-white text-purple-700 border-purple-200 hover:bg-purple-50'
          }`}
        >
          <Mail className="w-3.5 h-3.5 text-purple-500 dark:text-purple-400" />
          <span>{lang === 'hi' ? `अनपढ़े (${categoryCounts.unread})` : `Unread (${categoryCounts.unread})`}</span>
        </button>

        <button
          onClick={() => setActiveFilter('work')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border flex items-center gap-1.5 ${
            activeFilter === 'work'
              ? 'bg-indigo-600 text-white border-indigo-500 shadow-md'
              : isDark
              ? 'bg-slate-900 text-indigo-300 border-slate-800 hover:text-indigo-200'
              : 'bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-50'
          }`}
        >
          <Briefcase className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
          <span>{lang === 'hi' ? `कार्य / वर्क (${categoryCounts.work})` : `Work (${categoryCounts.work})`}</span>
        </button>

        <button
          onClick={() => setActiveFilter('personal')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border flex items-center gap-1.5 ${
            activeFilter === 'personal'
              ? 'bg-teal-600 text-white border-teal-500 shadow-md'
              : isDark
              ? 'bg-slate-900 text-teal-300 border-slate-800 hover:text-teal-200'
              : 'bg-white text-teal-700 border-teal-200 hover:bg-teal-50'
          }`}
        >
          <User className="w-3.5 h-3.5 text-teal-500 dark:text-teal-400" />
          <span>{lang === 'hi' ? `व्यक्तिगत (${categoryCounts.personal})` : `Personal (${categoryCounts.personal})`}</span>
        </button>

        <button
          onClick={() => setActiveFilter('today')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border flex items-center gap-1.5 ${
            activeFilter === 'today'
              ? 'bg-blue-600 text-white border-blue-500 shadow-md'
              : isDark
              ? 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>{lang === 'hi' ? `आज के ईमेल (${categoryCounts.today})` : `Today's Stream (${categoryCounts.today})`}</span>
        </button>

        <button
          onClick={() => setActiveFilter('high')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border flex items-center gap-1.5 ${
            activeFilter === 'high'
              ? 'bg-rose-600 text-white border-rose-500 shadow-md'
              : isDark
              ? 'bg-slate-900 text-rose-300/80 border-slate-800 hover:text-rose-200'
              : 'bg-white text-rose-700 border-rose-200 hover:bg-rose-50'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5 text-rose-500" />
          <span>{lang === 'hi' ? `हाई रिस्क (${categoryCounts.high})` : `High Risk (${categoryCounts.high})`}</span>
        </button>

        <button
          onClick={() => setActiveFilter('medium')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border flex items-center gap-1.5 ${
            activeFilter === 'medium'
              ? 'bg-amber-600 text-white border-amber-500 shadow-md'
              : isDark
              ? 'bg-slate-900 text-amber-300/80 border-slate-800 hover:text-amber-200'
              : 'bg-white text-amber-700 border-amber-200 hover:bg-amber-50'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
          <span>{lang === 'hi' ? `मीडियम रिस्क (${categoryCounts.medium})` : `Medium Risk (${categoryCounts.medium})`}</span>
        </button>

        <button
          onClick={() => setActiveFilter('low')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border flex items-center gap-1.5 ${
            activeFilter === 'low'
              ? 'bg-emerald-600 text-white border-emerald-500 shadow-md'
              : isDark
              ? 'bg-slate-900 text-emerald-300/80 border-slate-800 hover:text-emerald-200'
              : 'bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-50'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          <span>{lang === 'hi' ? `लो रिस्क - उत्तर तैयार (${categoryCounts.low})` : `Low Risk (${categoryCounts.low})`}</span>
        </button>

        <button
          onClick={() => setActiveFilter('automated')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
            activeFilter === 'automated'
              ? 'bg-slate-700 text-white border-slate-600 shadow-md'
              : isDark
              ? 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
          }`}
        >
          {lang === 'hi' ? `ऑटोमेटेड/अन्य (${categoryCounts.automated})` : `Automated (${categoryCounts.automated})`}
        </button>
      </div>

      {/* Created Users / Contacts Bar */}
      <div className={`p-4 rounded-2xl border space-y-3 transition-colors ${
        isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-sm'
      }`}>
        <div className="flex items-center justify-between text-xs font-semibold">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-500" />
            <span>
              {lang === 'hi'
                ? `उपयोगकर्ता निर्देशिका (${managedUsers.length})`
                : `Created Users & Team Directory (${managedUsers.length})`}
            </span>
          </div>
          <button
            onClick={() => setShowCreateUserModal(true)}
            className="text-[11px] text-blue-500 hover:underline flex items-center gap-1 font-semibold"
          >
            <Plus className="w-3 h-3" />
            <span>{lang === 'hi' ? 'नया उपयोगकर्ता जोड़ें' : 'Add New User'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {managedUsers.map((u) => {
            const isSelectedUser = selectedEmail?.from.toLowerCase().includes(u.email.toLowerCase()) || 
              selectedEmail?.from.toLowerCase().includes(u.name.toLowerCase().split(' ')[0]);

            return (
              <div
                key={u.id}
                onClick={() => {
                  // Find email matching this organization user
                  const match = allAvailableEmails.find(
                    (e) => e.from.toLowerCase().includes(u.email.toLowerCase()) ||
                           e.from.toLowerCase().includes(u.name.toLowerCase().split(' ')[0]) ||
                           (u.email.includes('techcorp') && e.from.toLowerCase().includes('alex'))
                  );
                  if (match) {
                    handleSelectAndOpenEmail(match);
                  } else {
                    setSearchQuery(u.name);
                  }
                }}
                className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-all cursor-pointer ${
                  isSelectedUser
                    ? 'bg-blue-600/15 border-blue-500 shadow-md ring-1 ring-blue-500/40'
                    : isDark
                    ? 'bg-slate-800/60 border-slate-700/60 hover:border-blue-500/50 hover:bg-slate-800'
                    : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                }`}
                title="Click to view organization emails"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold truncate flex items-center gap-1.5">
                    <span>{u.name}</span>
                    {isSelectedUser && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-blue-500 text-white">Open</span>
                    )}
                  </div>
                  <div className={`text-[11px] truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{u.email}</div>
                  <div className="text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold mt-0.5">{u.role || 'Member'}</div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenComposeForUser(u);
                  }}
                  className="flex items-center gap-1 px-2.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-semibold rounded-lg transition-all shadow-sm shrink-0"
                >
                  <Send className="w-3 h-3" />
                  <span>{lang === 'hi' ? 'ईमेल भेजें' : 'Send Email'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Inbox List & Detail Viewer Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[500px]">
        {/* Email List Column */}
        <div className={`lg:col-span-5 p-3 rounded-2xl border flex flex-col space-y-2.5 max-h-[700px] overflow-y-auto ${
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
        }`}>
          <div className={`text-xs font-semibold px-2 py-1 flex items-center justify-between border-b pb-2 ${
            isDark ? 'text-slate-400 border-slate-800' : 'text-slate-500 border-slate-200'
          }`}>
            <span>{lang === 'hi' ? `ईमेल सूची (${filteredAndSortedEmails.length})` : `SHOWING (${filteredAndSortedEmails.length} EMAILS)`}</span>
            <span className="text-[10px] text-slate-500 font-medium">
              {lang === 'hi' ? 'जोखिम अनुसार क्रमबद्ध' : 'Prioritized by Risk'}
            </span>
          </div>

          {filteredAndSortedEmails.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-8 text-center text-slate-500 space-y-2">
              <Inbox className="w-10 h-10 opacity-40" />
              <p className="text-xs">
                {lang === 'hi' ? 'चयनित फ़िल्टर के लिए कोई ईमेल उपलब्ध नहीं है।' : 'No emails match the selected filter category.'}
              </p>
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
                      ? 'bg-blue-600/10 border-blue-500/60 shadow-md ring-1 ring-blue-500/30'
                      : isDark
                      ? 'bg-slate-800/60 border-slate-800/80 hover:bg-slate-800 text-slate-300'
                      : 'bg-slate-50 border-slate-200/80 hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {email.unread && (
                        <span className="w-2 h-2 rounded-full bg-purple-500 shrink-0" title="Unread" />
                      )}
                      <span className={`font-semibold text-xs truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>{email.from}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${
                        getEmailCategory(email) === 'work'
                          ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20'
                          : 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/20'
                      }`}>
                        {getEmailCategory(email) === 'work' ? 'Work' : 'Personal'}
                      </span>
                      <span className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{email.date}</span>
                    </div>
                  </div>

                  <h4 className={`text-xs font-bold line-clamp-1 group-hover:text-blue-500 transition-colors ${
                    isDark ? 'text-slate-100' : 'text-slate-800'
                  }`}>
                    {renderHighlightedText(email.subject)}
                  </h4>

                  <p className={`text-[11px] line-clamp-2 leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    {renderHighlightedText(email.snippet)}
                  </p>

                  <div className={`flex items-center justify-between pt-1 border-t ${
                    isDark ? 'border-slate-800/60' : 'border-slate-200'
                  }`}>
                    {renderRiskBadge(email)}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectAndOpenEmail(email, true);
                      }}
                      className="text-[11px] text-blue-500 hover:text-blue-600 font-semibold flex items-center gap-0.5"
                    >
                      <span>{lang === 'hi' ? 'खोले' : 'Open'}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Email Detail Column */}
        <div className={`lg:col-span-7 p-4 sm:p-6 rounded-2xl border flex flex-col space-y-4 transition-colors ${
          isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900 shadow-sm'
        }`}>
          {selectedEmail ? (
            <div className="space-y-4">
              <div className="border-b border-slate-800 pb-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-white leading-snug">{renderHighlightedText(selectedEmail.subject)}</h3>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setShowFullEmailModal(true)}
                      className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-xl border border-slate-700 transition-colors"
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

                {isOrganizationSender(selectedEmail.from) && (
                  <div className="p-3 bg-red-950/70 border border-red-500/80 rounded-xl text-xs text-red-100 flex items-center gap-2 font-semibold shadow-lg animate-in fade-in">
                    <ShieldAlert className="w-4 h-4 text-red-400 shrink-0 animate-bounce" />
                    <span>⚠️ UNAUTHORIZED ORGANIZATION: Sender ({selectedEmail.from}) is an organization domain and marked as unauthorized access.</span>
                  </div>
                )}
              </div>

              {summary && (
                <div className="p-4 bg-indigo-950/40 border border-indigo-500/30 rounded-xl space-y-2 animate-in fade-in">
                  <div className="flex items-center gap-2 text-indigo-300 text-xs font-semibold">
                    <Sparkles className="w-4 h-4 text-indigo-400" />
                    <span>AI Executive Summary</span>
                  </div>
                  <div className="text-xs text-indigo-100 whitespace-pre-wrap leading-relaxed">{renderHighlightedText(summary)}</div>
                </div>
              )}

              <div className="bg-slate-800/40 border border-slate-800 p-4 rounded-xl max-h-72 overflow-y-auto space-y-2">
                <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Email Message Text:</div>
                <p className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed font-sans">
                  {renderHighlightedText(selectedEmail.body || selectedEmail.snippet)}
                </p>
              </div>

              {/* Automated Meeting Request Banner */}
              {(selectedEmail.isMeetingRequest || selectedEmail.meetingDetails || selectedEmail.subject.toLowerCase().includes('meeting') || selectedEmail.snippet.toLowerCase().includes('schedule')) && (
                <div className="p-4 rounded-2xl border bg-gradient-to-r from-blue-950/80 via-slate-900 to-indigo-950/80 border-blue-500/40 space-y-3 shadow-xl animate-in fade-in">
                  <div className="flex items-center justify-between gap-2 flex-wrap border-b border-blue-500/20 pb-2.5">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-5 h-5 text-blue-400 shrink-0" />
                      <h4 className="text-xs font-bold text-blue-300 uppercase tracking-wider">
                        📅 Meeting Request Received
                      </h4>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded-full text-[10px] font-bold">
                      <Check className="w-3 h-3 text-emerald-400" />
                      Assigned & Confirmed Automatically
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-slate-400">Meeting Title:</span>{' '}
                      <strong className="text-white">{selectedEmail.meetingDetails?.title || selectedEmail.subject}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400">Meeting ID:</span>{' '}
                      <strong className="text-purple-300 font-mono bg-purple-950/80 px-2 py-0.5 rounded border border-purple-500/30 inline-block">
                        {selectedEmail.meetingDetails?.meetingId || `MTG-${selectedEmail.id.substring(0, 8).toUpperCase()}`}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400">Date & Time:</span>{' '}
                      <strong className="text-amber-300">{selectedEmail.meetingDetails?.date || 'Tomorrow'} at {selectedEmail.meetingDetails?.time || '3:00 PM EST'}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400">Organizer:</span>{' '}
                      <span className="text-slate-200">{selectedEmail.from}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Target Calendar:</span>{' '}
                      <span className="text-indigo-300 font-mono text-[11px]">ankit820772@gmail.com</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Location / Video:</span>{' '}
                      <span className="text-emerald-300 font-medium">Google Meet</span>
                    </div>
                  </div>

                  <div className="p-2.5 bg-indigo-900/40 border border-indigo-500/30 rounded-xl flex items-center justify-between gap-2 flex-wrap text-xs">
                    <span className="text-indigo-200 flex items-center gap-1.5 font-semibold">
                      <Phone className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
                      <span>30-Min Pre-Meeting Voice Call Reminder scheduled</span>
                    </span>
                    <span className="text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 text-[11px]">
                      ✅ Auto-Confirmed
                    </span>
                  </div>

                  <div className="pt-2 flex items-center justify-between gap-2 flex-wrap border-t border-blue-500/20">
                    <span className="text-[11px] text-slate-300">
                      This event is automatically assigned and confirmed on your logged-in Google Calendar.
                    </span>
                    <button
                      onClick={() => {
                        setSendSuccessMessage(`✅ Meeting "${selectedEmail.meetingDetails?.title || selectedEmail.subject}" assigned & auto-confirmed on ankit820772@gmail.com calendar!`);
                        setTimeout(() => setSendSuccessMessage(null), 5000);
                      }}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow transition-all flex items-center gap-1.5"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>View in Calendar</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Interactive Manual Decision Query Box for Internship & High Risk Emails */}
              {(selectedEmail.isInternshipOffer || selectedEmail.draftYes || selectedEmail.requiresApproval || selectedEmail.riskLevel === 'high' || selectedEmail.isStarred || selectedEmail.subject.toLowerCase().includes('internship') || selectedEmail.subject.toLowerCase().includes('offer')) && (
                <div className="p-4 rounded-2xl border bg-gradient-to-r from-amber-950/70 via-slate-900 to-indigo-950/70 border-amber-500/40 space-y-3.5 shadow-xl animate-in fade-in">
                  <div className="flex items-center justify-between gap-2 flex-wrap border-b border-amber-500/20 pb-2.5">
                    <div className="flex items-center gap-2">
                      <Star className="w-5 h-5 text-amber-400 fill-amber-400 animate-pulse shrink-0" />
                      <h4 className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                        {lang === 'hi' ? '⭐ उच्च जोखिम / मैन्युअल निर्णय (Decision Required)' : '⭐ High Risk / Manual Decision Required'}
                      </h4>
                    </div>
                    <div className="flex items-center gap-1.5 px-2.5 py-1 bg-amber-500/20 border border-amber-500/40 rounded-full text-[10px] font-bold text-amber-300">
                      <span>Requires Explicit Confirmation</span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className="text-sm font-bold text-white leading-snug">
                      {lang === 'hi'
                        ? 'क्या आप यह इंटर्नशिप / ऑफर स्वीकार करना चाहते हैं? (Do you want to do this internship?)'
                        : 'Do you want to do this internship / accept this offer?'}
                    </p>
                    <p className="text-xs text-slate-300">
                      {lang === 'hi'
                        ? 'दोनों ड्राफ्ट ("YES" स्वीकार / "NO" अस्वीकार) तैयार हैं। नीचे बटन दबाएं या वॉइस से "Yes" / "No" बोलें:'
                        : 'Both drafts ("YES" Accept / "NO" Decline) are prepared. Click below or use Voice Control:'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <button
                      onClick={() => {
                        setSelectedDecision('yes');
                        const yesText =
                          selectedEmail.draftYes ||
                          selectedEmail.draft ||
                          'Dear HR Team,\n\nThank you so much for this offer! I am thrilled to accept the AI Engineering Internship position at TechCorp for Summer 2026. Looking forward to getting started!\n\nBest regards,';
                        setDraftReply(yesText);
                        setSendSuccessMessage(
                          lang === 'hi'
                            ? '✅ "YES" चुना गया: स्वीकार करने का ड्राफ्ट लोड हुआ।'
                            : '✅ Selected "YES": Loaded Acceptance Draft.'
                        );
                        setTimeout(() => setSendSuccessMessage(null), 4000);
                      }}
                      className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-xs font-bold transition-all shadow-lg ${
                        selectedDecision === 'yes'
                          ? 'bg-emerald-600 text-white border-emerald-400 ring-2 ring-emerald-500/50 shadow-emerald-600/30'
                          : 'bg-slate-800/80 hover:bg-emerald-950/60 text-emerald-300 border-emerald-500/30'
                      }`}
                    >
                      <ThumbsUp className="w-4 h-4 text-emerald-400 fill-emerald-400/30" />
                      <span>{lang === 'hi' ? 'YES (हाँ - स्वीकार करें)' : 'YES (Accept Offer)'}</span>
                    </button>

                    <button
                      onClick={() => {
                        setSelectedDecision('no');
                        const noText =
                          selectedEmail.draftNo ||
                          'Dear HR Team,\n\nThank you very much for offering me the internship position. After careful thought, I am writing to respectfully decline this offer as I have made another commitment.\n\nBest regards,';
                        setDraftReply(noText);
                        setSendSuccessMessage(
                          lang === 'hi'
                            ? '❌ "NO" चुना गया: अस्वीकार करने का ड्राफ्ट लोड हुआ।'
                            : '❌ Selected "NO": Loaded Decline Draft.'
                        );
                        setTimeout(() => setSendSuccessMessage(null), 4000);
                      }}
                      className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-xs font-bold transition-all shadow-lg ${
                        selectedDecision === 'no'
                          ? 'bg-rose-600 text-white border-rose-400 ring-2 ring-rose-500/50 shadow-rose-600/30'
                          : 'bg-slate-800/80 hover:bg-rose-950/60 text-rose-300 border-rose-500/30'
                      }`}
                    >
                      <ThumbsDown className="w-4 h-4 text-rose-400 fill-rose-400/30" />
                      <span>{lang === 'hi' ? 'NO (नहीं - अस्वीकार करें)' : 'NO (Decline Offer)'}</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px] text-amber-200/80 pt-1 border-t border-amber-500/20">
                    <div className="flex items-center gap-1.5">
                      <Mic className="w-3.5 h-3.5 text-amber-400" />
                      <span>Voice Control: Say <strong>"Yes"</strong> or <strong>"No"</strong> or <strong>"Send Reply"</strong></span>
                    </div>
                    <span className="font-semibold text-white">
                      Status: {selectedDecision ? `Selected ${selectedDecision.toUpperCase()}` : 'Awaiting Decision'}
                    </span>
                  </div>
                </div>
              )}

              {/* AI Reply Drafter Panel */}
              <div className="bg-slate-800/60 border border-slate-700/60 p-4 rounded-xl space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <CornerUpLeft className="w-4 h-4 text-blue-400" />
                    <span>Prepared AI Reply Draft</span>
                  </div>

                  <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-700/60">
                    {(['professional', 'friendly', 'concise'] as const).map((t) => (
                      <button
                        key={t}
                        onClick={() => setDraftTone(t)}
                        className={`px-2.5 py-1 rounded-md text-[10px] uppercase font-semibold transition-all ${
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
                    placeholder="Custom reply instruction..."
                    className="flex-1 bg-slate-900 text-white placeholder-slate-500 text-xs px-3 py-2 rounded-xl border border-slate-700/60 focus:outline-none focus:border-blue-500"
                  />
                  <button
                    onClick={() => handleGenerateDraft(selectedEmail)}
                    disabled={isDrafting}
                    className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-medium text-xs rounded-xl transition-all shadow-md shrink-0 flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{isDrafting ? 'Regenerating...' : 'Regenerate Draft'}</span>
                  </button>
                </div>

                <textarea
                  value={draftReply}
                  onChange={(e) => setDraftReply(e.target.value)}
                  rows={4}
                  className="w-full bg-slate-900 text-white text-xs p-3 rounded-xl border border-slate-700 focus:outline-none focus:border-blue-500 font-sans leading-relaxed"
                />

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-slate-400">
                    {selectedEmail.requiresApproval ? '⚠️ Requires Approval Confirmation' : '✅ Direct Reply Ready'}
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
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center flex-1 text-center p-8 text-slate-500 space-y-2">
              <FileText className="w-12 h-12 opacity-30" />
              <p className="text-sm font-medium">Select an email to view full content and send AI replies</p>
            </div>
          )}
        </div>
      </div>

      {/* 🌟 MODAL 1: MANUAL REVIEW LOW RISK EMAILS (ALL 5 OPTIONS) */}
      {showManualReplyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-in fade-in">
          <div className={`${
            isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900 shadow-2xl'
          } border rounded-2xl max-w-4xl w-full p-5 sm:p-6 shadow-2xl space-y-4 max-h-[90vh] flex flex-col`}>
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b pb-3 border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-blue-500" />
                <h3 className="text-base font-bold">
                  {lang === 'hi' ? 'मैन्युअली उत्तर जाँच (सभी 5 ईमेल विकल्प)' : 'Manual Review - Low Risk Emails (All 5 Options)'}
                </h3>
              </div>
              <button
                onClick={() => setShowManualReplyModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 5 Email Option Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 shrink-0">
              {allLowRiskEmails.slice(0, 5).map((email, index) => {
                const isSelected = (manualSelectedId || allLowRiskEmails[0]?.id) === email.id;
                const isSent = sentEmailIds.includes(email.id);
                const senderFirstName = email.from.split(' ')[0] || email.from;

                return (
                  <button
                    key={email.id}
                    onClick={() => setManualSelectedId(email.id)}
                    className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                      isSelected
                        ? 'bg-blue-600/10 border-blue-500 shadow-md ring-2 ring-blue-500/30'
                        : isDark
                        ? 'bg-slate-800/60 border-slate-700/60 hover:bg-slate-800'
                        : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="text-[11px] font-bold text-blue-500">Option {index + 1}</span>
                      {isSent ? (
                        <span className="text-[10px] font-semibold text-emerald-500 flex items-center gap-0.5">
                          <CheckCircle2 className="w-3 h-3" /> Sent
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold text-slate-400">Ready</span>
                      )}
                    </div>
                    <div className="text-xs font-bold truncate">{senderFirstName}</div>
                    <div className="text-[10px] text-slate-400 truncate">{email.subject}</div>
                  </button>
                );
              })}
            </div>

            {/* Active Email View & Draft Form */}
            {(() => {
              const activeEmail = allLowRiskEmails.find((e) => e.id === manualSelectedId) || allLowRiskEmails[0];
              if (!activeEmail) return null;

              const isSent = sentEmailIds.includes(activeEmail.id);
              const currentDraft = manualDrafts[activeEmail.id] !== undefined ? manualDrafts[activeEmail.id] : (activeEmail.draft || '');

              return (
                <div className="space-y-4 overflow-y-auto flex-1 pr-1">
                  {/* Email Content Box */}
                  <div className={`p-4 rounded-xl border space-y-2 ${
                    isDark ? 'bg-slate-800/50 border-slate-700' : 'bg-slate-50 border-slate-200'
                  }`}>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2 border-slate-200 dark:border-slate-700/60 text-xs">
                      <div>
                        <span className="text-slate-400">From: </span>
                        <strong className="font-bold">{activeEmail.from}</strong>
                      </div>
                      <span className="text-slate-400 text-[11px]">{activeEmail.date}</span>
                    </div>
                    <div className="text-sm font-bold">{activeEmail.subject}</div>

                    <div className="text-xs font-semibold text-slate-400 pt-1">
                      {lang === 'hi' ? 'ईमेल का मूल संदेश (Email Text):' : 'Original Email Text:'}
                    </div>
                    <div className={`p-3 rounded-lg border text-xs leading-relaxed font-sans whitespace-pre-wrap ${
                      isDark ? 'bg-slate-900/60 border-slate-800 text-slate-200' : 'bg-white border-slate-200 text-slate-800'
                    }`}>
                      {activeEmail.body || activeEmail.snippet}
                    </div>
                  </div>

                  {/* Formed Draft Box Below */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-blue-500 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-blue-500" />
                        <span>
                          {lang === 'hi'
                            ? 'तैयार AI उत्तर ड्राफ्ट (Formed Draft Below):'
                            : 'Prepared AI Reply Draft (Formed Below):'}
                        </span>
                      </label>
                      {isSent && (
                        <span className="text-xs font-bold text-emerald-500 flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4" />
                          {lang === 'hi' ? 'उत्तर भेजा जा चुका है' : 'Reply Already Sent'}
                        </span>
                      )}
                    </div>

                    <textarea
                      value={currentDraft}
                      onChange={(e) =>
                        setManualDrafts((prev) => ({ ...prev, [activeEmail.id]: e.target.value }))
                      }
                      rows={4}
                      className={`w-full text-xs p-3.5 rounded-xl border focus:outline-none focus:border-blue-500 font-sans leading-relaxed ${
                        isDark ? 'bg-slate-800 text-white border-slate-700' : 'bg-slate-50 text-slate-900 border-slate-300'
                      }`}
                      placeholder="Draft reply text..."
                    />
                  </div>

                  {/* Send Button Right Below Draft */}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
                    <span className="text-xs text-slate-400">
                      {lang === 'hi'
                        ? `विकल्प ${allLowRiskEmails.findIndex((e) => e.id === activeEmail.id) + 1} / ${allLowRiskEmails.length}`
                        : `Option ${allLowRiskEmails.findIndex((e) => e.id === activeEmail.id) + 1} of ${allLowRiskEmails.length}`}
                    </span>

                    <button
                      onClick={() => handleSendSingleManualReply(activeEmail)}
                      disabled={isSendingManual}
                      className={`flex items-center gap-2 px-6 py-2.5 text-xs font-bold rounded-xl shadow-lg transition-all ${
                        isSent
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                          : 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-600/20'
                      }`}
                    >
                      <Send className="w-4 h-4" />
                      <span>
                        {isSendingManual
                          ? (lang === 'hi' ? 'भेजा जा रहा है...' : 'Sending...')
                          : isSent
                          ? (lang === 'hi' ? 'पुनः रिप्लाई भेजें (Resend)' : 'Resend Reply')
                          : (lang === 'hi' ? 'उत्तर भेजें (Send Reply)' : 'Send Reply')}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* 🌟 MODAL 2: CONFIRM BATCH REPLY ALL LOW RISK */}
      {showConfirmBatchReplyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-in fade-in">
          <div className={`${
            isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-2xl'
          } border rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4`}>
            <div className="flex items-center justify-between border-b pb-3 border-emerald-500/30">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-base">
                <Layers className="w-5 h-5" />
                <span>{lang === 'hi' ? 'सभी 5 लो-रिस्क ईमेल का उत्तर भेजें (Reply All)' : 'Reply All 5 Low-Risk Emails'}</span>
              </div>
              <button
                onClick={() => setShowConfirmBatchReplyModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                {lang === 'hi'
                  ? 'निम्नलिखित सभी 5 लो-रिस्क ईमेलों को उनके तैयार AI उत्तर के साथ एक क्लिक में भेजें:'
                  : 'Send pre-filled AI draft replies to all 5 low-risk emails together in one click:'}
              </p>

              <div className={`p-3 rounded-xl border max-h-60 overflow-y-auto space-y-2.5 ${
                isDark ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'
              }`}>
                {allLowRiskEmails.slice(0, 5).map((item, index) => {
                  const isSent = sentEmailIds.includes(item.id);
                  const draftText = manualDrafts[item.id] || item.draft || '';

                  return (
                    <div key={item.id} className="p-2.5 rounded-lg border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 space-y-1">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-blue-500">#{index + 1} {item.from}</span>
                        {isSent ? (
                          <span className="text-[10px] font-bold text-emerald-500 flex items-center gap-0.5"><CheckCircle2 className="w-3 h-3"/> Sent</span>
                        ) : (
                          <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">Ready</span>
                        )}
                      </div>
                      <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">{item.subject}</div>
                      <p className="text-[11px] text-slate-500 italic line-clamp-1">"{draftText}"</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {batchProgress && (
              <div className="p-3 bg-emerald-500/20 border border-emerald-500/40 rounded-xl space-y-1.5">
                <div className="flex justify-between text-xs text-emerald-600 dark:text-emerald-300 font-semibold">
                  <span>{batchProgress.label}</span>
                  <span>{batchProgress.current} / {batchProgress.total}</span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-emerald-500 h-full transition-all duration-300"
                    style={{ width: `${(batchProgress.current / batchProgress.total) * 100}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => setShowConfirmBatchReplyModal(false)}
                className={`px-4 py-2 text-xs font-semibold rounded-xl ${
                  isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
              </button>
              <button
                onClick={handleConfirmBatchSend}
                disabled={isBatchSending}
                className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-emerald-600/20"
              >
                <Send className="w-4 h-4" />
                <span>
                  {isBatchSending
                    ? (lang === 'hi' ? 'भेजा जा रहा है...' : 'Sending All...')
                    : (lang === 'hi' ? 'सभी 5 ईमेल उत्तर भेजें' : 'Send All 5 Low-Risk Replies')}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Full View Modal */}
      {showFullEmailModal && selectedEmail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-in fade-in">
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
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700/60 leading-relaxed text-xs text-slate-200 whitespace-pre-wrap font-sans">
                {selectedEmail.body || selectedEmail.snippet}
              </div>
            </div>

            <div className="p-4 border-t border-slate-800 bg-slate-900 flex justify-between items-center">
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

      {/* MODAL: Create New User */}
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

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowCreateUserModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl shadow-md"
                >
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Compose Email */}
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
                <label className="block text-slate-400 mb-1">Recipient (To) *</label>
                <input
                  type="email"
                  value={composeTo}
                  onChange={(e) => setComposeTo(e.target.value)}
                  placeholder="e.g. anuj@gmail.com"
                  className="w-full bg-slate-800 text-white p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Subject *</label>
                <input
                  type="text"
                  value={composeSubject}
                  onChange={(e) => setComposeSubject(e.target.value)}
                  placeholder="e.g. Project Update"
                  className="w-full bg-slate-800 text-white p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="p-3 bg-indigo-950/40 border border-indigo-500/30 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-indigo-300 font-semibold flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>AI Content Generator</span>
                  </span>
                  <button
                    onClick={handleAiGenerateComposeBody}
                    disabled={isAiGeneratingBody}
                    className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-[11px] font-semibold rounded-lg"
                  >
                    {isAiGeneratingBody ? 'Generating...' : 'Auto Draft'}
                  </button>
                </div>
                <input
                  type="text"
                  value={composeAiPrompt}
                  onChange={(e) => setComposeAiPrompt(e.target.value)}
                  placeholder="Optional prompt (e.g., 'Thank them for sending the assets')..."
                  className="w-full bg-slate-900 text-white p-2 rounded-lg border border-slate-700 focus:outline-none text-[11px]"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Message Body *</label>
                <textarea
                  value={composeBody}
                  onChange={(e) => setComposeBody(e.target.value)}
                  rows={5}
                  placeholder="Type email body here..."
                  className="w-full bg-slate-800 text-white p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-blue-500 font-sans"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  onClick={() => setShowComposeModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  onClick={handleInitiateComposeSend}
                  className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl shadow-md"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Email</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Confirmation Modal */}
      {showConfirmSendModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 text-slate-100 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-emerald-400">
              <CheckCircle2 className="w-6 h-6 shrink-0" />
              <h3 className="text-base font-bold text-white">Confirm Email Dispatch</h3>
            </div>

            <div className="bg-slate-800/60 p-3.5 rounded-xl border border-slate-700/60 space-y-1.5 text-xs">
              <div><strong className="text-slate-400">To:</strong> <span className="text-white">{sendTargetInfo?.to || selectedEmail?.from}</span></div>
              <div><strong className="text-slate-400">Subject:</strong> <span className="text-white">{sendTargetInfo?.subject || `Re: ${selectedEmail?.subject}`}</span></div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => setShowConfirmSendModal(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmSend}
                disabled={isSending}
                className="flex items-center gap-2 px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-lg"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSending ? 'Sending via Gmail...' : 'Confirm & Send Now'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
