export interface AnalysisResult {
  totalCssClasses: number;
  unusedClasses: string[];
  usedClasses: string[];
  unusedPercentage: number;
  cleanedCss: string;
}

export interface OptimizationInsight {
  className: string;
  reason: string;
  suggestion: string;
  impact: 'High' | 'Medium' | 'Low';
}

export interface AiReport {
  summary: string;
  insights: OptimizationInsight[];
}

export type TabView = 'input' | 'results' | 'overview' | 'list' | 'ai' | 'clean';