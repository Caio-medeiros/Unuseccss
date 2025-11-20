import React from 'react';
import { FileCode, FileType } from 'lucide-react';

interface InputPanelProps {
  html: string;
  css: string;
  setHtml: (val: string) => void;
  setCss: (val: string) => void;
}

const InputPanel: React.FC<InputPanelProps> = ({ html, css, setHtml, setCss }) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-full">
      {/* HTML Input */}
      <div className="flex flex-col gap-2 h-full">
        <div className="flex items-center gap-2 text-slate-400 mb-1">
          <FileCode className="w-4 h-4 text-orange-500" />
          <span className="text-sm font-mono font-medium tracking-wide">index.html / component.tsx</span>
        </div>
        <div className="relative flex-1 group">
          <div className="absolute inset-0 bg-gradient-to-b from-orange-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none rounded-lg" />
          <textarea
            className="w-full h-full bg-slate-900/50 border border-slate-700/50 rounded-lg p-4 font-mono text-xs md:text-sm text-slate-300 focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/20 resize-none shadow-inner transition-all placeholder-slate-600 leading-relaxed"
            placeholder="Paste your HTML or JSX here..."
            value={html}
            onChange={(e) => setHtml(e.target.value)}
            spellCheck={false}
          />
        </div>
      </div>

      {/* CSS Input */}
      <div className="flex flex-col gap-2 h-full">
        <div className="flex items-center gap-2 text-slate-400 mb-1">
          <FileType className="w-4 h-4 text-sky-500" />
          <span className="text-sm font-mono font-medium tracking-wide">main.css</span>
        </div>
        <div className="relative flex-1 group">
          <div className="absolute inset-0 bg-gradient-to-b from-sky-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none rounded-lg" />
          <textarea
            className="w-full h-full bg-slate-900/50 border border-slate-700/50 rounded-lg p-4 font-mono text-xs md:text-sm text-slate-300 focus:outline-none focus:border-sky-500/50 focus:ring-1 focus:ring-sky-500/20 resize-none shadow-inner transition-all placeholder-slate-600 leading-relaxed"
            placeholder="Paste your CSS here..."
            value={css}
            onChange={(e) => setCss(e.target.value)}
            spellCheck={false}
          />
        </div>
      </div>
    </div>
  );
};

export default InputPanel;
