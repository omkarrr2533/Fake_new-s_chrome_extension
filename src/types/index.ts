export type RiskLevel = 'TRUSTWORTHY' | 'BE CAREFUL' | 'MISLEADING' | 'FAKE NEWS';

export interface BenchmarkScore {
  dataset: string;
  accuracy: number;
  description: string;
  color: string;
}

export interface Layer5Result {
  status: 'pass' | 'warn' | 'fail';
  citationCount: number;
  verifiedCitations: number;
  unverifiedCitations: number;
  authorCredibility: number;
  publicationVelocity: string;
  velocityFlag: boolean;
  networkScore: number;
  citationDetails: string[];
}

export interface Layer6Result {
  status: 'pass' | 'warn' | 'fail';
  detectedLanguage: string;
  languageScript: string;
  translatedText?: string;
  murilScore: number;
  crossLingualMatches: number;
  regionalFlag: boolean;
  propagandaScore: number;
  hindiAnalysis?: string;
}

export interface Layer7Result {
  status: 'pass' | 'warn' | 'fail';
  modelVersion: string;
  trainingDatasets: string[];
  lastUpdated: string;
  feedbackScore: number;
  similarArticlesChecked: number;
  communityFlags: number;
  benchmarkScores: BenchmarkScore[];
  overallBenchmarkAccuracy: number;
}

export interface RedFlag {
  sentence: string;
  reason: string;
  severity: 'low' | 'medium' | 'high';
}

export interface Layer1Result {
  status: 'pass' | 'warn' | 'fail';
  confidenceScore: number;
  stanceAlignment: number;
  emotionalBias: number;
  clickbaitScore: number;
  redFlags: RedFlag[];
}

export interface Layer2Result {
  status: 'pass' | 'warn' | 'fail';
  imageFound: boolean;
  reverseSearchMatch: boolean;
  imageAge: string;
  deepfakeScore: number;
  metadataIntegrity: boolean;
  manipulationIndicators: string[];
}

export interface Layer3Result {
  status: 'pass' | 'warn' | 'fail';
  domainAge: string;
  domainAgeMonths: number;
  sslValid: boolean;
  factCheckResults: FactCheckResult[];
  credibilityScore: number;
  isImposter: boolean;
  mimickedDomain?: string;
  registrar: string;
  country: string;
}

export interface FactCheckResult {
  claim: string;
  rating: string;
  publisher: string;
  url: string;
}

export interface Layer4Result {
  overallRisk: RiskLevel;
  confidenceScore: number;
  explanation: string;
  keyReasons: string[];
  transparencyNote: string;
  recommendation: string;
}

export interface AnalysisResult {
  url: string;
  title: string;
  domain: string;
  analyzedAt: string;
  cached: boolean;
  layer1: Layer1Result;
  layer2: Layer2Result;
  layer3: Layer3Result;
  layer4: Layer4Result;
  layer5: Layer5Result;
  layer6: Layer6Result;
  layer7: Layer7Result;
}

export interface ScanProgress {
  layer: number;
  label: string;
  icon: string;
  progress: number;
  done: boolean;
}
