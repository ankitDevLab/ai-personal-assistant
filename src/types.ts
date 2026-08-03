export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  suggestions?: string[];
  isThinking?: boolean;
}

export interface CalendarEvent {
  id: string;
  meetingId?: string;
  meetUrl?: string;
  title: string;
  date: string;
  time: string;
  location?: string;
  attendees?: string[];
  description?: string;
  sourceEmailId?: string;
  sourceEmailSubject?: string;
  status: 'scheduled' | 'confirmed' | 'cancelled';
  createdAt: string;
  syncedToGoogleCalendar?: boolean;
  phoneNumber?: string;
  callReminderSet?: boolean;
  callReminderTime?: string;
}

export type EmailRiskLevel = 'high' | 'medium' | 'low' | 'uncategorized';

export interface EmailMessage {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  date: string;
  snippet: string;
  body?: string;
  unread: boolean;
  summary?: string;
  riskLevel?: EmailRiskLevel;
  isAutomated?: boolean;
  requiresApproval?: boolean;
  isToday?: boolean;
  period?: 'today' | 'yesterday' | 'past';
  category?: 'work' | 'personal';
  draft?: string;
  draftYes?: string;
  draftNo?: string;
  isStarred?: boolean;
  isInternshipOffer?: boolean;
  isFake?: boolean;
  draftStatus?: 'ready' | 'sent' | 'pending';
  isMeetingRequest?: boolean;
  meetingDetails?: {
    id?: string;
    meetingId?: string;
    title: string;
    date: string;
    time: string;
    attendees?: string[];
    meetUrl?: string;
  };
}

export interface TaskItem {
  id: string;
  title: string;
  completed: boolean;
  category: 'work' | 'email' | 'personal' | 'urgent';
  createdAt: string;
  sourceEmailSubject?: string;
  sourceEmailFrom?: string;
  sourceEmailSnippet?: string;
  sourceEmailId?: string;
  meetingId?: string;
  meetUrl?: string;
}

export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role?: string;
  notes?: string;
  createdAt: string;
}

export interface UserProfile {
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  phoneNumber?: string;
  autoConfirmMeetings?: boolean;
}
