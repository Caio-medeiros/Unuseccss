import React, { useEffect, useState } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { AnalysisResult, AiReport, TabView } from '../types';
import { analyzeUnusedClasses } from '../services/gemini';
import { AlertCircle, CheckCircle, Sparkles, Trash2, Zap, Loader2, Code2, Copy, Check } from 'lucide-react';

interface ResultsPanelProps {
  results: AnalysisResult;
  htmlSnippet: string;
  cssSnippet: string;
}

const ResultsPanel: React.FC<ResultsPanelProps> = ({ results, htmlSnippet, cssSnippet }) => {
  const [activeTab, setActiveTab] = useState<TabView>('overview');
  const [aiReport, setAiReport] = useState<AiReport | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [copied, setCopied] = useState(false);

  const data = [
    { name: 'Used', value: results.usedClasses.length },
    { name: 'Unused', value: results.unusedClasses.length },
  ];

  const COLORS = ['#10b981', '#f43f5e']; // Emerald-500, Rose-500

  const handleRunAi = async () => {
    setLoadingAi(true);
    const report = await analyzeUnusedClasses(results.unusedClasses, htmlSnippet, cssSnippet);
    setAiReport(report);
    setLoadingAi(false);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(results.cleanedCss);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Auto-run AI if tab is clicked and no report exists
  useEffect(() => {
    if (activeTab === 'ai' && !aiReport && !loadingAi) {
      handleRunAi();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  return (
    <div className="flex flex-col h-full gap-6 animate-in fade-in duration-500">
      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 flex flex-col items-center justify-center shadow-sm">
          <span className="text-slate-400 text-xs font-mono uppercase tracking-wider mb-1">Total Classes</span>
          <span className="text-3xl font-bold text-white">{results.totalCssClasses}</span>
        </div>
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 flex flex-col items-center justify-center shadow-sm">
          <span className="text-rose-400 text-xs font-mono uppercase tracking-wider mb-1">Unused</span>
          <span className="text-3xl font-bold text-rose-500">{results.unusedClasses.length}</span>
        </div>
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 flex flex-col items-center justify-center shadow-sm">
          <span className="text-slate-400 text-xs font-mono uppercase tracking-wider mb-1">Bloat %</span>
          <span className={`text-3xl font-bold ${results.unusedPercentage > 50 ? 'text-rose-500' : 'text-emerald-500'}`}>
            {results.unusedPercentage}%
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-700">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'overview' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-slate-400 hover:text-slate-300'
          }`}
        >
          Overview
        </button>
        <button
          onClick={() => setActiveTab('list')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'list' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-slate-400 hover:text-slate-300'
          }`}
        >
          Unused List
        </button>
        <button
          onClick={() => setActiveTab('clean')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'clean' ? 'border-emerald-500 text-emerald-400' : 'border-transparent text-slate-400 hover:text-emerald-300'
          }`}
        >
          <Code2 className="w-4 h-4" /> Clean CSS
        </button>
        <button
          onClick={() => setActiveTab('ai')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'ai' ? 'border-purple-500 text-purple-400' : 'border-transparent text-slate-400 hover:text-purple-300'
          }`}
        >
          <Sparkles className="w-3 h-3" /> AI Insights
        </button>
      </div>

      {/* Tab Content */}
      <div className="flex-1 min-h-0 overflow-hidden bg-slate-800/30 rounded-xl border border-slate-700/50 p-4 relative">
        
        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="h-full flex flex-col md:flex-row items-center justify-around">
            <div className="w-full h-64 md:w-1/2">
               <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {data.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#f8fafc' }}
                    itemStyle={{ color: '#f8fafc' }}
                  />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="md:w-1/2 text-center md:text-left space-y-4 p-4">
              <h3 className="text-xl font-semibold text-slate-200">Scan Complete</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                We found <span className="text-rose-400 font-bold">{results.unusedClasses.length}</span> CSS classes that appear to be unused in your provided HTML. 
                Removing them could reduce your CSS file size by approximately <span className="text-emerald-400 font-bold">{results.unusedPercentage}%</span>.
              </p>
              <div className="flex gap-2 justify-center md:justify-start">
                <button 
                  onClick={() => setActiveTab('clean')}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs rounded-lg transition-colors flex items-center gap-2 shadow-lg shadow-emerald-900/20"
                >
                  <Code2 className="w-3 h-3" /> View Clean Code
                </button>
                <button 
                  onClick={() => setActiveTab('list')}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-xs rounded-lg transition-colors flex items-center gap-2"
                >
                  <Trash2 className="w-3 h-3" /> View Details
                </button>
              </div>
            </div>
          </div>
        )}

        {/* List Tab */}
        {activeTab === 'list' && (
          <div className="h-full overflow-y-auto custom-scrollbar">
             {results.unusedClasses.length === 0 ? (
               <div className="h-full flex items-center justify-center flex-col text-slate-500">
                 <CheckCircle className="w-12 h-12 text-emerald-500/50 mb-4" />
                 <p>No unused classes found! Great job.</p>
               </div>
             ) : (
               <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                 {results.unusedClasses.map((cls) => (
                   <div key={cls} className="group flex items-center justify-between p-3 bg-slate-900/50 border border-slate-700/50 rounded text-xs font-mono text-rose-300 hover:border-rose-500/30 hover:bg-rose-500/5 transition-all">
                     <span>.{cls}</span>
                     <Trash2 className="w-3 h-3 opacity-0 group-hover:opacity-100 text-rose-500 transition-opacity" />
                   </div>
                 ))}
               </div>
             )}
          </div>
        )}

        {/* Clean Code Tab */}
        {activeTab === 'clean' && (
          <div className="h-full flex flex-col">
             <div className="flex items-center justify-between mb-2">
               <h3 className="text-sm font-medium text-emerald-400">Optimized CSS</h3>
               <button 
                 onClick={handleCopyCode}
                 className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 text-xs rounded transition-all border border-emerald-600/30"
               >
                 {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                 {copied ? 'Copied!' : 'Copy CSS'}
               </button>
             </div>
             <div className="flex-1 relative group">
                <div className="absolute inset-0 bg-gradient-to-b from-emerald-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none rounded-lg" />
                <textarea 
                  readOnly 
                  value={results.cleanedCss}
                  className="w-full h-full bg-slate-950 border border-slate-800 rounded-lg p-4 font-mono text-xs text-slate-300 focus:outline-none resize-none custom-scrollbar"
                />
             </div>
          </div>
        )}

        {/* AI Tab */}
        {activeTab === 'ai' && (
          <div className="h-full flex flex-col">
            {loadingAi ? (
              <div className="flex-1 flex flex-col items-center justify-center space-y-4 text-slate-400">
                <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
                <p className="text-sm animate-pulse">Gemini is analyzing your stylesheet structure...</p>
              </div>
            ) : !aiReport ? (
              <div className="flex-1 flex flex-col items-center justify-center">
                 <p className="text-slate-400 mb-4">Failed to load report.</p>
                 <button onClick={handleRunAi} className="px-4 py-2 bg-purple-600 text-white rounded-md text-sm">Retry</button>
              </div>
            ) : (
              <div className="h-full overflow-y-auto space-y-6 pr-2 custom-scrollbar">
                <div className="bg-gradient-to-r from-purple-500/10 to-indigo-500/10 p-4 rounded-lg border border-purple-500/20">
                  <h4 className="text-purple-300 font-medium mb-2 flex items-center gap-2">
                    <Sparkles className="w-4 h-4" /> AI Summary
                  </h4>
                  <p className="text-slate-300 text-sm leading-relaxed">{aiReport.summary}</p>
                </div>

                <div className="space-y-3">
                  <h4 className="text-slate-300 font-medium text-sm">Key Insights</h4>
                  {aiReport.insights.map((insight, idx) => (
                    <div key={idx} className="bg-slate-800/40 border border-slate-700 rounded-lg p-4 hover:border-slate-600 transition-colors">
                      <div className="flex justify-between items-start mb-2">
                        <span className="font-mono text-rose-400 text-sm bg-rose-950/30 px-2 py-1 rounded">.{insight.className}</span>
                        <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded-full border ${
                          insight.impact === 'High' ? 'bg-red-500/10 border-red-500/20 text-red-400' : 
                          insight.impact === 'Medium' ? 'bg-orange-500/10 border-orange-500/20 text-orange-400' : 
                          'bg-blue-500/10 border-blue-500/20 text-blue-400'
                        }`}>
                          {insight.impact} Impact
                        </span>
                      </div>
                      <p className="text-slate-400 text-xs mb-2"><strong className="text-slate-500">Reason:</strong> {insight.reason}</p>
                      <div className="flex items-start gap-2 mt-2 pt-2 border-t border-slate-700/50">
                         <Zap className="w-3 h-3 text-yellow-500 mt-0.5" />
                         <p className="text-slate-300 text-xs italic">{insight.suggestion}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ResultsPanel;