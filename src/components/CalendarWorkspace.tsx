import React, { useState, useEffect } from 'react';
import { Calendar, Clock, Plus, Video, Users, CheckCircle2, Search, ExternalLink, Sparkles, Mail, Trash2, Check, AlertCircle, PhoneCall, Smartphone, PhoneOutgoing, Phone, ShieldCheck, BellRing } from 'lucide-react';
import { CalendarEvent, UserProfile, EmailMessage } from '../types';
import { getStoredCalendarEvents, saveCalendarEvents, addManualCalendarEvent, fetchEventsFromGoogleCalendarAPI, getStoredUserPhoneNumber, saveUserPhoneNumber } from '../lib/meetingScheduler';

interface CalendarWorkspaceProps {
  user: UserProfile | null;
  emails: EmailMessage[];
  theme?: 'light' | 'dark';
  lang?: 'hi' | 'en';
  onNavigateToEmail?: (emailId: string) => void;
}

export const CalendarWorkspace: React.FC<CalendarWorkspaceProps> = ({
  user,
  emails,
  theme = 'light',
  lang = 'hi',
  onNavigateToEmail,
}) => {
  const isDark = theme === 'dark';
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'upcoming' | 'confirmed'>('all');

  // Phone Number & Automated Call Reminder State
  const [userPhone, setUserPhone] = useState<string>(() => getStoredUserPhoneNumber());
  const [isEditingPhone, setIsEditingPhone] = useState(false);
  const [tempPhone, setTempPhone] = useState(userPhone);
  const [testCallActive, setTestCallActive] = useState(false);
  const [simulatingCall, setSimulatingCall] = useState(false);

  // Modal State for manual meeting creation
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [meetingTitle, setMeetingTitle] = useState('');
  const [meetingDate, setMeetingDate] = useState('Tomorrow');
  const [meetingTime, setMeetingTime] = useState('3:00 PM EST');
  const [meetingLocation, setMeetingLocation] = useState('Google Meet');
  const [meetingAttendees, setMeetingAttendees] = useState('');
  const [meetingDesc, setMeetingDesc] = useState('');
  const [meetingPhone, setMeetingPhone] = useState(userPhone);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  useEffect(() => {
    const loaded = getStoredCalendarEvents();
    setEvents(loaded);

    // Also attempt fetching real Google Calendar API events if access token is present
    fetchEventsFromGoogleCalendarAPI().then((apiEvents) => {
      if (apiEvents && apiEvents.length > 0) {
        setEvents((prev) => {
          const combined = [...prev];
          apiEvents.forEach((apiEvt) => {
            if (!combined.some((item) => item.id === apiEvt.id || item.title === apiEvt.title)) {
              combined.push(apiEvt);
            }
          });
          return combined;
        });
      }
    });
  }, []);

  const handleSavePhone = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const saved = saveUserPhoneNumber(tempPhone);
    setUserPhone(saved);
    setIsEditingPhone(false);
    setSuccessToast(`📱 Phone number updated to ${saved}. 30-minute pre-meeting automated calls enabled!`);
    setTimeout(() => setSuccessToast(null), 5000);
  };

  const handleSimulateTestCall = () => {
    setSimulatingCall(true);
    setTestCallActive(true);
    setTimeout(() => {
      setSimulatingCall(false);
    }, 1500);
  };

  const handleCreateMeeting = (e: React.FormEvent) => {
    e.preventDefault();
    if (!meetingTitle.trim()) return;

    const attendeesList = meetingAttendees
      .split(',')
      .map((a) => a.trim())
      .filter((a) => a.length > 0);

    if (meetingPhone && meetingPhone !== userPhone) {
      saveUserPhoneNumber(meetingPhone);
      setUserPhone(meetingPhone);
    }

    const created = addManualCalendarEvent({
      title: meetingTitle,
      date: meetingDate,
      time: meetingTime,
      location: meetingLocation,
      attendees: attendeesList.length > 0 ? attendeesList : [user?.email || 'ankit820772@gmail.com'],
      description: meetingDesc,
      phoneNumber: meetingPhone || userPhone,
    });

    const updated = [created, ...events];
    setEvents(updated);
    setShowScheduleModal(false);
    setMeetingTitle('');
    setMeetingDesc('');
    setMeetingAttendees('');

    setSuccessToast(`📅 Meeting "${created.title}" assigned & auto-confirmed! Automated call scheduled for 30 minutes before to ${meetingPhone || userPhone}.`);
    setTimeout(() => setSuccessToast(null), 6000);
  };

  const handleDeleteEvent = (id: string) => {
    const updated = events.filter((e) => e.id !== id);
    setEvents(updated);
    saveCalendarEvents(updated);
  };

  const handleConfirmEvent = (id: string) => {
    const updated = events.map((e) => (e.id === id ? { ...e, status: 'confirmed' as const } : e));
    setEvents(updated);
    saveCalendarEvents(updated);
    setSuccessToast('✅ Meeting confirmed!');
    setTimeout(() => setSuccessToast(null), 3000);
  };

  const filteredEvents = events.filter((e) => {
    const q = searchQuery.toLowerCase();
    const matchSearch =
      e.title.toLowerCase().includes(q) ||
      e.date.toLowerCase().includes(q) ||
      e.time.toLowerCase().includes(q) ||
      (e.description && e.description.toLowerCase().includes(q));

    if (!matchSearch) return false;
    if (selectedFilter === 'confirmed') return e.status === 'confirmed';
    if (selectedFilter === 'upcoming') return e.status === 'scheduled';
    return true;
  });

  const userEmail = user?.email || 'ankit820772@gmail.com';
  const userName = user?.displayName || 'Ankit';

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Calendar Header Card */}
      <div className={`p-6 rounded-2xl border shadow-lg space-y-4 transition-colors ${
        isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
      }`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-bold">
                  {lang === 'hi' ? 'आपका गूगल कैलेंडर व मीटिंग शेड्यूल' : "User's Logged-in Calendar"}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Google Calendar Connected</span>
                </span>
              </div>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Logged in as <strong className="text-blue-500">{userEmail}</strong> ({userName}). Meetings requested in emails are automatically scheduled here.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowScheduleModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-md transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>{lang === 'hi' ? 'मीटिंग शेड्यूल करें' : 'Schedule a Meeting'}</span>
            </button>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter meetings by title, date, or attendee..."
              className="w-full pl-9 pr-4 py-2 bg-slate-100 dark:bg-slate-800 text-xs rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex items-center gap-1.5 self-end sm:self-auto">
            <button
              onClick={() => setSelectedFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                selectedFilter === 'all'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              All ({events.length})
            </button>
            <button
              onClick={() => setSelectedFilter('upcoming')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                selectedFilter === 'upcoming'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              Scheduled ({events.filter((e) => e.status === 'scheduled').length})
            </button>
            <button
              onClick={() => setSelectedFilter('confirmed')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                selectedFilter === 'confirmed'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              Confirmed ({events.filter((e) => e.status === 'confirmed').length})
            </button>
          </div>
        </div>
      </div>

      {/* Automated 30-Minute Pre-Meeting Voice Call Settings Banner */}
      <div className={`p-5 rounded-2xl border shadow-md space-y-4 transition-colors ${
        isDark ? 'bg-slate-900/90 border-indigo-900/60 text-white' : 'bg-gradient-to-r from-indigo-50/90 via-blue-50/90 to-purple-50/90 border-indigo-200/80 text-slate-900'
      }`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center shrink-0 shadow-md">
              <PhoneCall className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-sm">Automated 30-Minute Pre-Meeting Voice Call</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                  <span>Always Enabled</span>
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 border border-indigo-500/30">
                  Auto-Confirm Active
                </span>
              </div>
              <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                Shadow AI places an automated reminder call to your number <strong>30 minutes before</strong> every assigned meeting.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap self-start md:self-auto">
            {isEditingPhone ? (
              <form onSubmit={handleSavePhone} className="flex items-center gap-2">
                <input
                  type="tel"
                  value={tempPhone}
                  onChange={(e) => setTempPhone(e.target.value)}
                  placeholder="e.g. +1 (555) 892-3021"
                  className="px-3 py-1.5 bg-white dark:bg-slate-800 text-xs rounded-xl border border-indigo-400 text-slate-900 dark:text-white font-mono focus:outline-none shadow-sm"
                  autoFocus
                />
                <button
                  type="submit"
                  className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow transition-all"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditingPhone(false)}
                  className="px-2.5 py-1.5 bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs rounded-xl"
                >
                  Cancel
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-3 py-1.5 bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 font-mono text-xs font-bold rounded-xl border border-indigo-200 dark:border-slate-700 flex items-center gap-1.5 shadow-sm">
                  <Smartphone className="w-3.5 h-3.5 text-indigo-500" />
                  <span>{userPhone}</span>
                </span>
                <button
                  onClick={() => { setTempPhone(userPhone); setIsEditingPhone(true); }}
                  className="px-3 py-1.5 bg-white dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold rounded-xl transition-all shadow-sm"
                >
                  Edit Number
                </button>
                <button
                  onClick={handleSimulateTestCall}
                  className="px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center gap-1.5"
                >
                  <PhoneOutgoing className="w-3.5 h-3.5" />
                  <span>Test Call Now</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Simulated Live Call Banner Modal */}
      {testCallActive && (
        <div className="p-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border-2 border-indigo-500 text-white rounded-2xl shadow-2xl space-y-3 animate-in slide-in-from-top duration-300">
          <div className="flex items-center justify-between border-b border-indigo-800/80 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
              <h4 className="font-bold text-xs uppercase tracking-wider text-indigo-200 flex items-center gap-1.5">
                <PhoneCall className="w-4 h-4 text-emerald-400 animate-bounce" />
                <span>Simulated AI Voice Call Reminder (30 Mins Before Meeting)</span>
              </h4>
            </div>
            <button
              onClick={() => setTestCallActive(false)}
              className="text-xs bg-slate-800 hover:bg-slate-700 px-2.5 py-1 rounded-lg text-slate-300"
            >
              Close Simulator
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
            <div className="space-y-1">
              <p className="font-mono text-indigo-300 flex items-center gap-2">
                <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                <span>Dialing destination: <strong>{userPhone}</strong></span>
              </p>
              <div className="p-3 bg-slate-950/80 rounded-xl border border-indigo-500/30 text-emerald-300 font-sans italic text-xs leading-relaxed">
                "{simulatingCall ? 'Connecting voice synthesis pipeline...' : `Hello Ankit! This is your Shadow AI Voice Assistant. Reminder: Your meeting "Q3 Performance Review & Team OKRs" starts in 30 minutes at 3:00 PM EST. All attendees have been notified and calendar invite is confirmed.`}"
              </div>
            </div>

            <div className="shrink-0 flex items-center gap-2">
              <span className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[11px] font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Call Active</span>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Events Grid / List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main List Column */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-500" />
              <span>Upcoming Scheduled Meetings</span>
            </h3>
            <span className="text-xs text-slate-500">
              Showing {filteredEvents.length} event{filteredEvents.length === 1 ? '' : 's'}
            </span>
          </div>

          {filteredEvents.length === 0 ? (
            <div className={`p-8 rounded-2xl border text-center space-y-3 ${
              isDark ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-white border-slate-200 text-slate-500'
            }`}>
              <Calendar className="w-10 h-10 text-slate-400 mx-auto opacity-50" />
              <p className="text-sm font-medium">No meetings scheduled for this filter.</p>
              <button
                onClick={() => setShowScheduleModal(true)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl shadow-md inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Schedule a Meeting</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredEvents.map((evt) => (
                <div
                  key={evt.id}
                  className={`p-4 rounded-2xl border transition-all hover:shadow-lg space-y-3 ${
                    isDark
                      ? 'bg-slate-900/90 border-slate-800 text-white hover:border-blue-500/50'
                      : 'bg-white border-slate-200 text-slate-900 hover:border-blue-400'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                          <span>{evt.title}</span>
                        </h4>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-purple-500/10 text-purple-600 dark:text-purple-300 border border-purple-500/30 flex items-center gap-1">
                          <Video className="w-3 h-3 text-purple-400" />
                          <span>Meeting ID: {evt.meetingId || `MTG-${evt.id.substring(0, 8).toUpperCase()}`}</span>
                        </span>
                        {evt.sourceEmailId && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-indigo-500" />
                            <span>Auto-Scheduled from Email</span>
                          </span>
                        )}
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                          evt.status === 'confirmed'
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                            : 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/30'
                        }`}>
                          <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                          <span>Assigned & Confirmed</span>
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400 flex-wrap pt-0.5">
                        <span className="flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>{evt.date}</span>
                        </span>
                        <span className="flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-300">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{evt.time}</span>
                        </span>
                        {evt.location && (
                          <span className="flex items-center gap-1 text-slate-500">
                            <Video className="w-3.5 h-3.5 text-emerald-500" />
                            <span>{evt.location}</span>
                          </span>
                        )}
                      </div>

                      {/* 30-Minute AI Voice Call Reminder Pill */}
                      <div className="pt-1">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20">
                          <PhoneCall className="w-3 h-3 text-indigo-500 animate-pulse" />
                          <span>AI Call Reminder: <strong>30 mins before meeting</strong> to <code className="font-mono">{evt.phoneNumber || userPhone}</code></span>
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {evt.status !== 'confirmed' && (
                        <button
                          onClick={() => handleConfirmEvent(evt.id)}
                          className="px-2.5 py-1 bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-xs font-semibold rounded-lg transition-all flex items-center gap-1"
                          title="Confirm Meeting"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Confirm</span>
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteEvent(evt.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg transition-colors"
                        title="Remove Meeting"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {evt.description && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 leading-relaxed">
                      {evt.description}
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-[11px]">
                        Attendees: {evt.attendees?.join(', ') || userEmail}
                      </span>
                    </div>

                    <a
                      href={`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(evt.title)}&details=${encodeURIComponent(evt.description || '')}&dates=20260803T150000Z/20260803T160000Z`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                    >
                      <span>Open in Google Calendar</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar Info & Google Calendar Integration Card */}
        <div className="space-y-4">
          <div className={`p-5 rounded-2xl border space-y-3 ${
            isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-sm'
          }`}>
            <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <h3 className="font-bold text-xs uppercase tracking-wider">Auto-Schedule Engine</h3>
            </div>

            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Shadow AI scans incoming emails for meeting requests (e.g., date, time, topic) and automatically places them into your Google Calendar.
            </p>

            <div className="space-y-2 text-xs">
              <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl space-y-1">
                <span className="font-bold text-blue-600 dark:text-blue-400 block">📅 Logged-In User Account:</span>
                <span className="text-slate-700 dark:text-slate-300 font-mono text-[11px] block truncate">
                  {userEmail}
                </span>
              </div>

              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl space-y-1">
                <span className="font-bold text-emerald-600 dark:text-emerald-400 block">✨ Recent Meeting Emails:</span>
                <span className="text-slate-700 dark:text-slate-300 text-[11px] block">
                  Found {emails.filter((e) => e.isMeetingRequest || e.subject.toLowerCase().includes('meeting') || e.snippet.toLowerCase().includes('schedule')).length} meeting requests in inbox.
                </span>
              </div>
            </div>

            <button
              onClick={() => setShowScheduleModal(true)}
              className="w-full py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Schedule a Meeting</span>
            </button>
          </div>
        </div>
      </div>

      {/* Schedule a Meeting Modal */}
      {showScheduleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 text-slate-100 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-white font-bold text-base">
                <Calendar className="w-5 h-5 text-blue-400" />
                <span>Schedule a Meeting</span>
              </div>
              <button onClick={() => setShowScheduleModal(false)} className="text-slate-400 hover:text-white">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateMeeting} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Meeting Title *</label>
                <input
                  type="text"
                  value={meetingTitle}
                  onChange={(e) => setMeetingTitle(e.target.value)}
                  placeholder="e.g. Q3 Strategy Sync or Client Onboarding"
                  required
                  className="w-full bg-slate-800 text-white p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Date *</label>
                  <input
                    type="text"
                    value={meetingDate}
                    onChange={(e) => setMeetingDate(e.target.value)}
                    placeholder="e.g. Tomorrow or Aug 5"
                    required
                    className="w-full bg-slate-800 text-white p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Time *</label>
                  <input
                    type="text"
                    value={meetingTime}
                    onChange={(e) => setMeetingTime(e.target.value)}
                    placeholder="e.g. 3:00 PM EST"
                    required
                    className="w-full bg-slate-800 text-white p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Location / Link</label>
                <input
                  type="text"
                  value={meetingLocation}
                  onChange={(e) => setMeetingLocation(e.target.value)}
                  placeholder="e.g. Google Meet"
                  className="w-full bg-slate-800 text-white p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Attendees (comma separated emails)</label>
                <input
                  type="text"
                  value={meetingAttendees}
                  onChange={(e) => setMeetingAttendees(e.target.value)}
                  placeholder="e.g. sarah@design-lead.com, anuj@gmail.com"
                  className="w-full bg-slate-800 text-white p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Phone Number for 30-Min AI Call Reminder 📞 *</label>
                <input
                  type="tel"
                  value={meetingPhone}
                  onChange={(e) => setMeetingPhone(e.target.value)}
                  placeholder="e.g. +1 (555) 892-3021"
                  required
                  className="w-full bg-slate-800 text-white p-2.5 rounded-xl border border-indigo-500/50 font-mono focus:outline-none focus:border-indigo-400"
                />
                <p className="text-[10px] text-indigo-300 mt-1">
                  ⚡ Meeting is automatically assigned & confirmed. An automated AI voice call reminder will be placed to this number exactly 30 minutes before start time.
                </p>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Meeting Notes / Agenda</label>
                <textarea
                  value={meetingDesc}
                  onChange={(e) => setMeetingDesc(e.target.value)}
                  placeholder="Optional agenda notes..."
                  rows={2}
                  className="w-full bg-slate-800 text-white p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowScheduleModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-md"
                >
                  Add to Google Calendar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
