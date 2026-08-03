import { EmailMessage, CalendarEvent } from '../types';
import { getAccessToken } from './firebase';

const STORAGE_KEY = 'shadow_ai_calendar_events';

export function parseEventDateTimeToISO(dateStr: string, timeStr: string): { startISO: string; endISO: string } {
  try {
    let year = 2026;
    let month = 7; // August (0-indexed)
    let day = 3;

    // Try matching month name and day, e.g. "Aug 7, 2026", "August 5", "Aug 3"
    const mMatch = dateStr.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{1,2})(?:st|nd|rd|th)?(?:\s*,?\s*(\d{4}))?\b/i);
    if (mMatch) {
      const monthsMap: Record<string, number> = {
        jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
        jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11
      };
      const mName = mMatch[1].substring(0, 3).toLowerCase();
      if (monthsMap[mName] !== undefined) {
        month = monthsMap[mName];
      }
      day = parseInt(mMatch[2], 10);
      if (mMatch[3]) year = parseInt(mMatch[3], 10);
    } else if (dateStr.toLowerCase().includes('friday')) {
      day = 7;
    } else if (dateStr.toLowerCase().includes('wednesday')) {
      day = 5;
    } else if (dateStr.toLowerCase().includes('monday')) {
      day = 3;
    } else if (dateStr.toLowerCase().includes('tuesday')) {
      day = 4;
    } else if (dateStr.toLowerCase().includes('thursday')) {
      day = 6;
    }

    // Parse time string e.g. "3:00 PM EST", "11:00 AM", "2:00 PM", "15:00"
    let hours = 15; // default 3 PM
    let minutes = 0;
    const tMatch = timeStr.match(/\b([0-1]?[0-9]|2[0-3]):?([0-5][0-9])?\s*(am|pm)?\b/i);
    if (tMatch) {
      let h = parseInt(tMatch[1], 10);
      const m = tMatch[2] ? parseInt(tMatch[2], 10) : 0;
      const ampm = tMatch[3] ? tMatch[3].toLowerCase() : '';
      if (ampm === 'pm' && h < 12) h += 12;
      if (ampm === 'am' && h === 12) h = 0;
      hours = h;
      minutes = m;
    }

    const startDate = new Date(Date.UTC(year, month, day, hours, minutes, 0));
    const endDate = new Date(startDate.getTime() + 60 * 60 * 1000); // 1 hour duration

    return {
      startISO: startDate.toISOString(),
      endISO: endDate.toISOString(),
    };
  } catch (err) {
    const defaultStart = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const defaultEnd = new Date(defaultStart.getTime() + 60 * 60 * 1000);
    return {
      startISO: defaultStart.toISOString(),
      endISO: defaultEnd.toISOString(),
    };
  }
}

// Sync event directly to Google Calendar via REST API if access token exists
export async function syncEventToGoogleCalendarAPI(event: CalendarEvent): Promise<boolean> {
  const token = getAccessToken();
  if (!token) {
    console.log('No Google OAuth access token found yet; event stored locally and ready for calendar template link.');
    return false;
  }

  const { startISO, endISO } = parseEventDateTimeToISO(event.date, event.time);

  try {
    const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        summary: event.title,
        description: event.description || `Meeting with ${event.attendees?.join(', ')}`,
        location: event.location || 'Google Meet',
        start: {
          dateTime: startISO,
          timeZone: 'UTC',
        },
        end: {
          dateTime: endISO,
          timeZone: 'UTC',
        },
        attendees: (event.attendees || ['ankit820772@gmail.com']).map((email) => ({ email })),
      }),
    });

    if (res.ok) {
      console.log('Successfully posted event directly to Google Calendar API:', event.title);
      return true;
    } else {
      const errText = await res.text();
      console.warn('Google Calendar API returned error status:', res.status, errText);
      return false;
    }
  } catch (err) {
    console.warn('Failed to sync to Google Calendar API:', err);
    return false;
  }
}

export async function fetchEventsFromGoogleCalendarAPI(): Promise<CalendarEvent[]> {
  const token = getAccessToken();
  if (!token) return [];

  try {
    const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=' + new Date().toISOString() + '&maxResults=25&singleEvents=true&orderBy=startTime', {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!res.ok) return [];
    const data = await res.json();
    const items = data.items || [];

    const fetchedEvents: CalendarEvent[] = items.map((item: any) => {
      const startDateTime = item.start?.dateTime || item.start?.date;
      const startDateObj = startDateTime ? new Date(startDateTime) : new Date();
      
      const dateFormatted = startDateObj.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        weekday: 'short',
      });
      const timeFormatted = startDateObj.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      });

      return {
        id: `gcal_${item.id}`,
        title: item.summary || 'Google Calendar Event',
        date: dateFormatted,
        time: timeFormatted,
        location: item.location || 'Google Meet',
        attendees: item.attendees ? item.attendees.map((a: any) => a.email) : ['ankit820772@gmail.com'],
        description: item.description || 'Synced directly from Google Calendar API',
        status: 'scheduled',
        createdAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        syncedToGoogleCalendar: true,
      };
    });

    return fetchedEvents;
  } catch (err) {
    console.warn('Failed to fetch from Google Calendar API:', err);
    return [];
  }
}

const PHONE_STORAGE_KEY = 'shadow_ai_user_phone_number';

export function getStoredUserPhoneNumber(): string {
  try {
    const saved = localStorage.getItem(PHONE_STORAGE_KEY);
    if (saved && saved.trim().length > 0) return saved.trim();
  } catch (e) {
    // fallback
  }
  return '+1 (555) 892-3021';
}

export function saveUserPhoneNumber(num: string): string {
  const cleaned = num.trim() || '+1 (555) 892-3021';
  try {
    localStorage.setItem(PHONE_STORAGE_KEY, cleaned);
  } catch (e) {
    console.warn('Failed to save phone number:', e);
  }
  return cleaned;
}

// Default initial meetings extracted automatically from incoming emails
const INITIAL_MEETINGS: CalendarEvent[] = [
  {
    id: 'evt_boss_meeting',
    meetingId: 'MTG-Q3-BOSS-892',
    meetUrl: 'https://meet.google.com/q3-boss-okrs',
    title: 'Q3 Performance Review & Team OKRs',
    date: 'Aug 7, 2026 (Friday)',
    time: '3:00 PM EST',
    location: 'Google Meet',
    attendees: ['boss@company.com', 'ankit820772@gmail.com'],
    description: 'Automatically assigned & confirmed from email sent by Boss / Executive Director. Topic: Review Q3 department performance deliverables and team OKRs on Friday, Aug 7, 2026.',
    sourceEmailId: 'sample_boss_meeting',
    sourceEmailSubject: '📅 Schedule a Meeting: Q3 Performance Review & Team OKRs',
    status: 'confirmed',
    createdAt: 'Aug 2, 2026',
    syncedToGoogleCalendar: true,
    phoneNumber: '+1 (555) 892-3021',
    callReminderSet: true,
    callReminderTime: '30 minutes before',
  },
  {
    id: 'evt_ashish_meeting',
    meetingId: 'MTG-ARCH-ASHISH-310',
    meetUrl: 'https://meet.google.com/arch-ai-sync',
    title: 'Architecture & AI Pipeline Sync',
    date: 'Aug 3, 2026 (Monday)',
    time: '2:00 PM EST',
    location: 'Google Meet',
    attendees: ['ashish@techcorp.io', 'ankit820772@gmail.com'],
    description: 'Automatically assigned & confirmed from email sent by Ashish Kumar. Topic: Review LLM integration benchmarks and deployment steps on Monday, Aug 3, 2026.',
    sourceEmailId: 'sample_ashish_meeting',
    sourceEmailSubject: '📅 Schedule a Meeting: Architecture & AI Pipeline Sync',
    status: 'confirmed',
    createdAt: 'Aug 2, 2026',
    syncedToGoogleCalendar: true,
    phoneNumber: '+1 (555) 892-3021',
    callReminderSet: true,
    callReminderTime: '30 minutes before',
  },
  {
    id: 'evt_dp_meeting',
    meetingId: 'MTG-UI-DEEPA-505',
    meetUrl: 'https://meet.google.com/ui-design-token',
    title: 'Design System & UI Redesign',
    date: 'Aug 5, 2026 (Wednesday)',
    time: '11:00 AM EST',
    location: 'Google Meet',
    attendees: ['dp@design-pro.com', 'ankit820772@gmail.com'],
    description: 'Automatically assigned & confirmed from email sent by DP / Deepa Sharma. Topic: Figma design tokens and component mockups sync on Wednesday, Aug 5, 2026.',
    sourceEmailId: 'sample_dp_meeting',
    sourceEmailSubject: '📅 Schedule a Meeting: Design System & UI Redesign',
    status: 'confirmed',
    createdAt: 'Aug 2, 2026',
    syncedToGoogleCalendar: true,
    phoneNumber: '+1 (555) 892-3021',
    callReminderSet: true,
    callReminderTime: '30 minutes before',
  },
  {
    id: 'evt_nushka_meeting',
    meetingId: 'MTG-PITCH-NUSHKA-404',
    meetUrl: 'https://meet.google.com/pitch-demo-run',
    title: 'AI Product Demo & Startup Pitch',
    date: 'Aug 3, 2026',
    time: '4:00 PM EST',
    location: 'Google Meet',
    attendees: ['nushka@startup.io', 'ankit820772@gmail.com'],
    description: 'Automatically assigned & confirmed from email sent by Nushka / Anushka Ray. Topic: Seed pitch deck review and live AI demo dry run on Aug 3, 2026.',
    sourceEmailId: 'sample_nushka_meeting',
    sourceEmailSubject: '📅 Schedule a Meeting: AI Product Demo & Startup Pitch',
    status: 'confirmed',
    createdAt: 'Aug 2, 2026',
    syncedToGoogleCalendar: true,
    phoneNumber: '+1 (555) 892-3021',
    callReminderSet: true,
    callReminderTime: '30 minutes before',
  },
  {
    id: 'evt_sample_1',
    title: 'Product Roadmap & Sprint Sync',
    date: 'Aug 3, 2026',
    time: '3:00 PM EST',
    location: 'Google Meet (meet.google.com/abc-defg-hij)',
    attendees: ['sarah@design-lead.com', 'ankit820772@gmail.com'],
    description: 'Review Q3 product roadmap and sprint deliverables with Sarah Jenkins on Aug 3, 2026.',
    sourceEmailId: 'sample_meeting_1',
    sourceEmailSubject: 'Schedule a Meeting: Product Roadmap & Sprint Sync',
    status: 'confirmed',
    createdAt: 'Aug 2, 2026',
    syncedToGoogleCalendar: true,
    phoneNumber: '+1 (555) 892-3021',
    callReminderSet: true,
    callReminderTime: '30 minutes before',
  },
];

export function getStoredCalendarEvents(): CalendarEvent[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn('Failed to parse stored calendar events:', e);
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_MEETINGS));
  return INITIAL_MEETINGS;
}

export function saveCalendarEvents(events: CalendarEvent[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
  } catch (e) {
    console.warn('Failed to save calendar events:', e);
  }
}

/**
 * Extracts meeting details from an email (subject + snippet + body)
 */
export function extractMeetingFromEmail(email: EmailMessage): CalendarEvent | null {
  const text = `${email.subject} ${email.snippet} ${email.body || ''}`.toLowerCase();
  
  // Explicit check if email is marked as meeting request or contains scheduling keywords
  const isScheduleIntent =
    email.isMeetingRequest ||
    text.includes('schedule a meeting') ||
    text.includes('schedule meeting') ||
    text.includes('meet on') ||
    text.includes('meeting at') ||
    text.includes('zoom sync') ||
    text.includes('schedule time') ||
    text.includes('meeting request') ||
    text.includes('let\'s meet') ||
    text.includes('lets meet') ||
    text.includes('discuss at') ||
    (text.includes('meeting') && (text.includes('at') || text.includes('pm') || text.includes('am')));

  if (!isScheduleIntent) return null;

  // Extract Date
  let dateStr = 'Aug 3, 2026';
  if (email.meetingDetails?.date) {
    dateStr = email.meetingDetails.date;
  } else {
    // Regex for Month Day, Year or Month Day e.g. "Aug 7, 2026", "August 5", "Aug 3"
    const monthDayMatch = text.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{1,2})(?:st|nd|rd|th)?(?:\s*,?\s*(\d{4}))?\b/i);
    if (monthDayMatch) {
      const month = monthDayMatch[1].charAt(0).toUpperCase() + monthDayMatch[1].slice(1, 3).toLowerCase();
      const day = monthDayMatch[2];
      const year = monthDayMatch[3] || '2026';
      dateStr = `${month} ${day}, ${year}`;
    } else if (text.includes('friday')) {
      dateStr = 'Aug 7, 2026 (Friday)';
    } else if (text.includes('monday')) {
      dateStr = 'Aug 3, 2026 (Monday)';
    } else if (text.includes('wednesday')) {
      dateStr = 'Aug 5, 2026 (Wednesday)';
    } else if (text.includes('tuesday')) {
      dateStr = 'Aug 4, 2026 (Tuesday)';
    } else if (text.includes('thursday')) {
      dateStr = 'Aug 6, 2026 (Thursday)';
    } else if (text.includes('saturday')) {
      dateStr = 'Aug 8, 2026 (Saturday)';
    } else if (text.includes('sunday')) {
      dateStr = 'Aug 9, 2026 (Sunday)';
    } else if (text.includes('tomorrow')) {
      dateStr = 'Aug 3, 2026';
    } else if (text.includes('today')) {
      dateStr = 'Aug 2, 2026';
    }
  }

  // Extract Time
  let timeStr = '3:00 PM EST';
  if (email.meetingDetails?.time) {
    timeStr = email.meetingDetails.time;
  } else {
    const timeMatch = text.match(/\b([0-1]?[0-9]|2[0-3])(:[0-5][0-9])?\s*(am|pm|est|pst|utc)\b/i);
    if (timeMatch) {
      timeStr = timeMatch[0].toUpperCase();
    }
  }

  // Extract Title
  let titleStr = email.meetingDetails?.title || email.subject.replace(/^(re:|fwd:|schedule a meeting:|schedule:)\s*/i, '').trim();
  if (!titleStr) {
    titleStr = `Meeting with ${email.from.split('<')[0].trim()}`;
  }

  const senderEmail = email.from.includes('<')
    ? email.from.match(/<([^>]+)>/)?.[1] || email.from
    : email.from;

  const userPhone = getStoredUserPhoneNumber();

  return {
    id: `evt_auto_${email.id}`,
    title: titleStr,
    date: dateStr,
    time: timeStr,
    location: 'Google Meet',
    attendees: [senderEmail, 'ankit820772@gmail.com'],
    description: `Automatically assigned & confirmed meeting from email: "${email.subject}". Sender: ${email.from}`,
    sourceEmailId: email.id,
    sourceEmailSubject: email.subject,
    status: 'confirmed',
    createdAt: new Date().toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }),
    syncedToGoogleCalendar: true,
    phoneNumber: userPhone,
    callReminderSet: true,
    callReminderTime: '30 minutes before',
  };
}

/**
 * Automatically scans incoming emails and schedules meetings into calendar
 */
export function autoScheduleMeetingsFromEmails(emails: EmailMessage[]): {
  events: CalendarEvent[];
  newlyAddedCount: number;
  lastAddedEvent: CalendarEvent | null;
} {
  const existingEvents = getStoredCalendarEvents();
  const existingIds = new Set(existingEvents.map((e) => e.id));
  
  let newlyAddedCount = 0;
  let lastAddedEvent: CalendarEvent | null = null;
  const updatedList = [...existingEvents];

  for (const email of emails) {
    const extracted = extractMeetingFromEmail(email);
    if (extracted && !existingIds.has(extracted.id)) {
      updatedList.unshift(extracted);
      existingIds.add(extracted.id);
      newlyAddedCount++;
      lastAddedEvent = extracted;
      // Sync to Google Calendar API if logged in with OAuth
      syncEventToGoogleCalendarAPI(extracted);
    }
  }

  if (newlyAddedCount > 0) {
    saveCalendarEvents(updatedList);
  }

  return {
    events: updatedList,
    newlyAddedCount,
    lastAddedEvent,
  };
}

export function addManualCalendarEvent(params: {
  title: string;
  date: string;
  time: string;
  location?: string;
  attendees?: string[];
  description?: string;
  sourceEmailId?: string;
  phoneNumber?: string;
}): CalendarEvent {
  const current = getStoredCalendarEvents();
  const userPhone = params.phoneNumber || getStoredUserPhoneNumber();
  const newEvent: CalendarEvent = {
    id: `evt_custom_${Date.now()}`,
    title: params.title.trim(),
    date: params.date.trim() || 'Tomorrow',
    time: params.time.trim() || '2:00 PM EST',
    location: params.location || 'Google Meet',
    attendees: params.attendees && params.attendees.length > 0 ? params.attendees : ['ankit820772@gmail.com'],
    description: params.description || 'Assigned & confirmed via Shadow AI Assistant',
    sourceEmailId: params.sourceEmailId,
    status: 'confirmed',
    createdAt: new Date().toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }),
    syncedToGoogleCalendar: true,
    phoneNumber: userPhone,
    callReminderSet: true,
    callReminderTime: '30 minutes before',
  };

  const updated = [newEvent, ...current];
  saveCalendarEvents(updated);
  syncEventToGoogleCalendarAPI(newEvent);
  return newEvent;
}
