export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  suggestions?: string[];
  isThinking?: boolean;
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
}

export interface TaskItem {
  id: string;
  title: string;
  completed: boolean;
  category: 'work' | 'email' | 'personal' | 'urgent';
  createdAt: string;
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
}
