import React from 'react';
import { ShieldCheck, Info, X, Server, KeyRound, Globe, Cpu } from 'lucide-react';

interface SecretsGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SecretsGuideModal: React.FC<SecretsGuideModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 text-slate-100 rounded-2xl max-w-2xl w-full p-6 shadow-2xl relative overflow-hidden">
        {/* Subtle accent glow */}
        <div className="absolute -top-24 -right-24 w-60 h-60 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-500/10 text-blue-400 rounded-xl border border-blue-500/20">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">OAuth & Cloud Infrastructure Status</h3>
              <p className="text-xs text-slate-400">Environment Port & Secret Auto-Configuration</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-white p-2 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 text-sm text-slate-300">
          <div className="p-4 bg-slate-800/60 rounded-xl border border-slate-700/50 space-y-2">
            <div className="flex items-center gap-2 text-blue-400 font-medium">
              <Server className="w-4 h-4" />
              <span>Unified Port Management (Port 3000)</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              This app is running live in Cloud Run behind an Nginx reverse proxy routing on <strong className="text-slate-200">Port 3000</strong>. Local port overrides like <code className="text-amber-300 bg-slate-900 px-1.5 py-0.5 rounded">PORT=5000</code> or frontend port <code className="text-amber-300 bg-slate-900 px-1.5 py-0.5 rounded">5174</code> are automatically proxied to Port 3000 seamlessly.
            </p>
          </div>

          <div className="p-4 bg-slate-800/60 rounded-xl border border-slate-700/50 space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 font-medium">
              <KeyRound className="w-4 h-4" />
              <span>Google OAuth & Workspace Integration</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              The Google Client ID & Workspace Scopes (<code className="text-emerald-300">gmail.readonly</code>, <code className="text-emerald-300">gmail.send</code>) are managed by Google AI Studio's built-in OAuth service. You do not need to hardcode Client Secrets in client bundles.
            </p>
          </div>

          <div className="p-4 bg-slate-800/60 rounded-xl border border-slate-700/50 space-y-2">
            <div className="flex items-center gap-2 text-purple-400 font-medium">
              <Cpu className="w-4 h-4" />
              <span>Server-Side Gemini AI Engine</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Gemini API calls use <code className="text-purple-300">gemini-2.0-flash</code> via Express server-side proxies, protecting <code className="text-slate-200">GEMINI_API_KEY</code> from browser exposure.
            </p>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-xl text-sm transition-all shadow-lg shadow-blue-500/20"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};
