import React, { useState, useEffect } from 'react';
import { Bot, Sparkles, ShieldCheck, Mail, Calendar, CheckCircle2 } from 'lucide-react';

interface LoadingScreenProps {
  message?: string;
}

export function LoadingScreen({ message = "Setting up your Shadow AI workspace..." }: LoadingScreenProps) {
  const [stepIndex, setStepIndex] = useState(0);

  const loadingSteps = [
    "Setting up your Shadow AI workspace...",
    "Scanning your account & authenticating...",
    "Syncing Gmail messages & calendar schedules...",
    "Initializing executive AI workspace..."
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setStepIndex((prev) => (prev + 1) % loadingSteps.length);
    }, 700);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen w-full bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans selection:bg-indigo-500 selection:text-white">
      {/* Background ambient glowing gradient spots */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-600/10 rounded-full blur-[140px] pointer-events-none animate-pulse" />

      <div className="relative z-10 w-full max-w-md bg-slate-900/70 backdrop-blur-2xl border border-slate-800/80 rounded-3xl p-8 sm:p-12 shadow-2xl shadow-indigo-950/60 flex flex-col items-center text-center space-y-6 animate-in fade-in duration-300">
        
        {/* Animated Glowing Ring & Bot Icon */}
        <div className="relative flex items-center justify-center">
          <div className="absolute w-20 h-20 rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-600 animate-spin blur-md opacity-75" />
          <div className="relative w-16 h-16 rounded-2xl bg-slate-950 border border-indigo-500/40 flex items-center justify-center shadow-xl">
            <Bot className="w-8 h-8 text-indigo-400 animate-bounce" />
          </div>
        </div>

        {/* Progress Spinner & Message */}
        <div className="space-y-3 w-full">
          <h2 className="text-lg font-bold text-white tracking-wide transition-all duration-300">
            {loadingSteps[stepIndex] || message}
          </h2>

          <div className="w-full bg-slate-800/80 h-1.5 rounded-full overflow-hidden border border-slate-700/50">
            <div className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-teal-400 rounded-full animate-pulse w-full transition-all duration-500" />
          </div>
        </div>

        {/* Mini Feature Chips */}
        <div className="flex items-center justify-center gap-3 pt-2 text-[11px] text-slate-400 font-medium">
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/60 border border-slate-700/50">
            <Mail className="w-3.5 h-3.5 text-indigo-400" />
            <span>Gmail Synced</span>
          </span>
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/60 border border-slate-700/50">
            <Calendar className="w-3.5 h-3.5 text-emerald-400" />
            <span>Calendar Ready</span>
          </span>
        </div>

      </div>
    </div>
  );
}
