import React, { useState, useMemo } from 'react';
import { Layout, Play, RefreshCw } from 'lucide-react';
import InputPanel from './components/InputPanel';
import ResultsPanel from './components/ResultsPanel';
import { extractCssClasses, extractHtmlClasses, generateCleanCss } from './utils/parser';
import { AnalysisResult } from './types';

// Default placeholders to help the user start quickly
const PLACEHOLDER_HTML = `
<div class="card p-4 bg-white shadow-md">
  <h1 class="text-xl font-bold mb-2">Hello World</h1>
  <p class="text-gray-600">This is a sample component.</p>
  <button class="btn btn-primary mt-4">Click Me</button>
</div>
`.trim();

const PLACEHOLDER_CSS = `
.card { border-radius: 8px; }
.p-4 { padding: 1rem; }
.bg-white { background: #fff; }
.shadow-md { box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); }
.text-xl { font-size: 1.25rem; }
.font-bold { font-weight: 700; }
.mb-2 { margin-bottom: 0.5rem; }
.text-gray-600 { color: #4b5563; }
.btn { padding: 0.5rem 1rem; border-radius: 4px; }
.btn-primary { background: blue; color: white; }
/* Unused styles below */
.sidebar { width: 250px; }
.footer-link { text-decoration: none; }
.hidden-alert { display: none; }
.nav-item:hover { color: blue; }
@media (max-width: 600px) {
  .card { padding: 0.5rem; }
  .sidebar { display: none; } /* Should be removed inside media query */
}
`.trim();

function App() {
  const [html, setHtml] = useState(PLACEHOLDER_HTML);
  const [css, setCss] = useState(PLACEHOLDER_CSS);
  const [isAnalyzed, setIsAnalyzed] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);

  const handleAnalyze = () => {
    // 1. Extract all words from HTML (tokens)
    const htmlTokens = extractHtmlClasses(html);
    
    // 2. Extract all defined classes from CSS for the report
    const { classNames: cssClasses } = extractCssClasses(css);

    const usedClasses: string[] = [];
    const unusedClasses: string[] = [];

    // Determine status of each defined class
    cssClasses.forEach((cls) => {
      if (htmlTokens.has(cls)) {
        usedClasses.push(cls);
      } else {
        unusedClasses.push(cls);
      }
    });

    const total = cssClasses.size;
    const unusedPercentage = total === 0 ? 0 : Math.round((unusedClasses.length / total) * 100);

    // 3. Generate the clean CSS string using robust parser
    const cleanedCss = generateCleanCss(css, html);

    const result: AnalysisResult = {
      totalCssClasses: total,
      unusedClasses,
      usedClasses,
      unusedPercentage,
      cleanedCss
    };

    setAnalysisResult(result);
    setIsAnalyzed(true);
  };

  const handleReset = () => {
    setIsAnalyzed(false);
    setAnalysisResult(null);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 font-sans selection:bg-indigo-500/30">
      
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 rounded-lg shadow-lg shadow-indigo-500/20">
              <Layout className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight text-slate-100">CSS Purge AI</h1>
              <p className="text-[10px] text-slate-400 font-mono uppercase tracking-wider">Scanner & Optimizer</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {!isAnalyzed ? (
              <button 
                onClick={handleAnalyze}
                className="flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-full transition-all shadow-lg shadow-indigo-600/20 hover:scale-105"
              >
                <Play className="w-4 h-4 fill-current" />
                Scan & Analyze
              </button>
            ) : (
               <button 
                onClick={handleReset}
                className="flex items-center gap-2 px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold rounded-full transition-all border border-slate-700"
              >
                <RefreshCw className="w-4 h-4" />
                Reset
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8 h-[calc(100vh-64px)]">
        
        {!isAnalyzed ? (
          <div className="h-full flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-500">
             <div className="mb-4 flex items-center justify-between">
                <h2 className="text-xl font-light text-slate-300">Input Source</h2>
                <span className="text-xs text-slate-500 font-mono">Ready to scan</span>
             </div>
             <div className="flex-1 min-h-0">
               <InputPanel 
                 html={html} 
                 css={css} 
                 setHtml={setHtml} 
                 setCss={setCss} 
               />
             </div>
          </div>
        ) : (
          <div className="h-full grid grid-cols-1 lg:grid-cols-12 gap-6 animate-in zoom-in-95 duration-300">
            {/* Left Side: Inputs (Read Only/Mini mode) */}
            <div className="lg:col-span-4 flex flex-col gap-4 h-full min-h-0">
               <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col h-1/2 overflow-hidden opacity-75 hover:opacity-100 transition-opacity">
                 <span className="text-xs font-mono text-slate-500 mb-2 block border-b border-slate-800 pb-2">HTML Source</span>
                 <pre className="text-[10px] font-mono text-slate-400 overflow-auto custom-scrollbar flex-1">{html}</pre>
               </div>
               <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col h-1/2 overflow-hidden opacity-75 hover:opacity-100 transition-opacity">
                 <span className="text-xs font-mono text-slate-500 mb-2 block border-b border-slate-800 pb-2">CSS Source</span>
                 <pre className="text-[10px] font-mono text-slate-400 overflow-auto custom-scrollbar flex-1">{css}</pre>
               </div>
            </div>

            {/* Right Side: Results */}
            <div className="lg:col-span-8 h-full min-h-0">
              {analysisResult && (
                <ResultsPanel 
                  results={analysisResult} 
                  htmlSnippet={html}
                  cssSnippet={css}
                />
              )}
            </div>
          </div>
        )}

      </main>
    </div>
  );
}

export default App;
