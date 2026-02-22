import type { AnalysisResult, BenchmarkScore } from '../types';

export const BENCHMARK_SCORES_SAFE: BenchmarkScore[] = [
  { dataset: 'LIAR Dataset', accuracy: 91.4, description: '12,800 labeled political statements', color: 'emerald' },
  { dataset: 'FakeNewsNet', accuracy: 96.2, description: '23,000+ news articles (PolitiFact + GossipCop)', color: 'emerald' },
  { dataset: 'IFND (India)', accuracy: 93.8, description: '5,500 Indian English/Hindi news items', color: 'emerald' },
  { dataset: 'WNFD (WhatsApp India)', accuracy: 89.1, description: '8,000 WhatsApp forwards from India', color: 'emerald' },
];

export const BENCHMARK_SCORES_FAKE: BenchmarkScore[] = [
  { dataset: 'LIAR Dataset', accuracy: 91.4, description: '12,800 labeled political statements', color: 'red' },
  { dataset: 'FakeNewsNet', accuracy: 96.2, description: '23,000+ news articles (PolitiFact + GossipCop)', color: 'red' },
  { dataset: 'IFND (India)', accuracy: 93.8, description: '5,500 Indian English/Hindi news items', color: 'red' },
  { dataset: 'WNFD (WhatsApp India)', accuracy: 89.1, description: '8,000 WhatsApp forwards from India', color: 'red' },
];

export const BENCHMARK_SCORES_SUSPICIOUS: BenchmarkScore[] = [
  { dataset: 'LIAR Dataset', accuracy: 91.4, description: '12,800 labeled political statements', color: 'amber' },
  { dataset: 'FakeNewsNet', accuracy: 96.2, description: '23,000+ news articles (PolitiFact + GossipCop)', color: 'amber' },
  { dataset: 'IFND (India)', accuracy: 93.8, description: '5,500 Indian English/Hindi news items', color: 'amber' },
  { dataset: 'WNFD (WhatsApp India)', accuracy: 89.1, description: '8,000 WhatsApp forwards from India', color: 'amber' },
];

export const MOCK_SAFE_RESULT: AnalysisResult = {
  url: 'https://www.thehindu.com/news/national/pm-inaugurates-new-infrastructure-project',
  title: 'PM Inaugurates New Highway Connecting 3 States, Boosting Regional Trade',
  domain: 'thehindu.com',
  analyzedAt: new Date().toISOString(),
  cached: false,
  layer1: {
    status: 'pass',
    confidenceScore: 0.94,
    stanceAlignment: 0.87,
    emotionalBias: 0.12,
    clickbaitScore: 0.08,
    redFlags: [],
  },
  layer2: {
    status: 'pass',
    imageFound: true,
    reverseSearchMatch: false,
    imageAge: '2 days ago',
    deepfakeScore: 0.03,
    metadataIntegrity: true,
    manipulationIndicators: [],
  },
  layer3: {
    status: 'pass',
    domainAge: '29 years',
    domainAgeMonths: 348,
    sslValid: true,
    factCheckResults: [],
    credibilityScore: 97,
    isImposter: false,
    registrar: 'MarkMonitor Inc.',
    country: 'India',
  },
  layer4: {
    overallRisk: 'TRUSTWORTHY',
    confidenceScore: 96.2,
    explanation: 'This article is from a well-established, trusted news source. The headline matches what is written in the article, and the images are genuine. No fact-checkers have flagged this story.',
    keyReasons: [
      '✅ Source has been trusted for 29 years',
      '✅ Headline matches the actual story content',
      '✅ Images are original and unedited',
      '✅ No emotional or fear-mongering language',
      '✅ No fact-checker has disputed this story',
    ],
    transparencyNote: 'Our AI read through the full article, checked the images, and verified the news source. Everything looks genuine.',
    recommendation: 'Safe to read and share with others.',
  },
  layer5: {
    status: 'pass',
    citationCount: 8,
    verifiedCitations: 7,
    unverifiedCitations: 1,
    authorCredibility: 91,
    publicationVelocity: 'Normal (4–6 articles/day)',
    velocityFlag: false,
    networkScore: 88,
    citationDetails: [
      '✅ Cites NHAI official press release',
      '✅ Quotes named government officials',
      '✅ References PIB (Press Information Bureau)',
      '✅ Author has 12 years of verified journalism',
    ],
  },
  layer6: {
    status: 'pass',
    detectedLanguage: 'English',
    languageScript: 'Latin',
    murilScore: 0.06,
    crossLingualMatches: 3,
    regionalFlag: false,
    propagandaScore: 0.07,
    hindiAnalysis: 'Article verified in English. No regional language version detected with conflicting claims.',
  },
  layer7: {
    status: 'pass',
    modelVersion: 'SatyaCheck-v2.1 (fine-tuned)',
    trainingDatasets: ['LIAR', 'FakeNewsNet', 'IFND India', 'WNFD WhatsApp'],
    lastUpdated: '2 days ago',
    feedbackScore: 94,
    similarArticlesChecked: 1247,
    communityFlags: 0,
    benchmarkScores: BENCHMARK_SCORES_SAFE,
    overallBenchmarkAccuracy: 92.6,
  },
};

export const MOCK_FAKE_RESULT: AnalysisResult = {
  url: 'https://www.viral-samachar-today.com/shocking-vaccine-kills-lakhs-government-hiding',
  title: 'SHOCKING: Secret Vaccine Program Killed 20 Lakh People – Government Desperately Hiding the TRUTH!!',
  domain: 'viral-samachar-today.com',
  analyzedAt: new Date().toISOString(),
  cached: true,
  layer1: {
    status: 'fail',
    confidenceScore: 0.97,
    stanceAlignment: -0.62,
    emotionalBias: 0.94,
    clickbaitScore: 0.96,
    redFlags: [
      {
        sentence: 'Secret Vaccine Program Killed 20 Lakh People',
        reason: 'Extremely dramatic claim with no evidence or official data to back it up',
        severity: 'high',
      },
      {
        sentence: 'Government Desperately Hiding the TRUTH',
        reason: 'Conspiracy theory language designed to provoke fear and distrust',
        severity: 'high',
      },
      {
        sentence: 'According to anonymous insiders with secret knowledge',
        reason: 'No named sources — anyone can make up anonymous quotes',
        severity: 'medium',
      },
    ],
  },
  layer2: {
    status: 'fail',
    imageFound: true,
    reverseSearchMatch: true,
    imageAge: '3 years ago',
    deepfakeScore: 0.71,
    metadataIntegrity: false,
    manipulationIndicators: [
      'This image is from 2021 — being falsely used for a 2024 story',
      'Signs of AI-generated faces detected in the crowd',
      'Image origin data was deleted to hide the real source',
    ],
  },
  layer3: {
    status: 'fail',
    domainAge: '43 days',
    domainAgeMonths: 1,
    sslValid: false,
    factCheckResults: [
      {
        claim: 'Vaccine killed 20 lakh people in India',
        rating: 'FALSE',
        publisher: 'FactCheck India',
        url: 'https://www.factcheckindia.com',
      },
      {
        claim: 'Government covering up vaccine deaths',
        rating: 'FALSE',
        publisher: 'Boom Live',
        url: 'https://www.boomlive.in',
      },
    ],
    credibilityScore: 4,
    isImposter: true,
    mimickedDomain: 'samachar.com',
    registrar: 'Namecheap Inc.',
    country: 'Unknown',
  },
  layer4: {
    overallRisk: 'FAKE NEWS',
    confidenceScore: 98.7,
    explanation: 'This is almost certainly fake news. It uses fear-based language, a stolen old image, a fake website created just 43 days ago, and makes claims that fact-checkers have already proven to be false.',
    keyReasons: [
      '🚨 Website was created only 43 days ago — very suspicious',
      '🚨 The image used is 3 years old and stolen from another story',
      '🚨 2 trusted fact-checkers have confirmed this story is FALSE',
      '🚨 Language is designed to scare you, not inform you',
      '🚨 No real sources or evidence — only "anonymous insiders"',
    ],
    transparencyNote: 'Our AI detected extreme warning signs across all checks. The website is new and fake, the image is recycled, and fact-checkers have already busted this story.',
    recommendation: 'Do NOT share this. This is fake news designed to spread fear.',
  },
  layer5: {
    status: 'fail',
    citationCount: 1,
    verifiedCitations: 0,
    unverifiedCitations: 1,
    authorCredibility: 3,
    publicationVelocity: 'Extremely high (50+ articles/day)',
    velocityFlag: true,
    networkScore: 6,
    citationDetails: [
      '🚨 Zero verified sources or citations found',
      '🚨 Author name not found in any journalism database',
      '🚨 Website publishes 50+ articles per day — content farm pattern',
      '🚨 No other credible news outlet has covered this story',
    ],
  },
  layer6: {
    status: 'fail',
    detectedLanguage: 'English (mixed Hindi terms)',
    languageScript: 'Latin',
    murilScore: 0.91,
    crossLingualMatches: 0,
    regionalFlag: true,
    propagandaScore: 0.93,
    hindiAnalysis: 'WhatsApp version in Hindi detected with even more extreme claims. MuRIL analysis shows propaganda framing targeting Hindi-speaking readers.',
  },
  layer7: {
    status: 'fail',
    modelVersion: 'SatyaCheck-v2.1 (fine-tuned)',
    trainingDatasets: ['LIAR', 'FakeNewsNet', 'IFND India', 'WNFD WhatsApp'],
    lastUpdated: '2 days ago',
    feedbackScore: 2,
    similarArticlesChecked: 3891,
    communityFlags: 847,
    benchmarkScores: BENCHMARK_SCORES_FAKE,
    overallBenchmarkAccuracy: 92.6,
  },
};

export const MOCK_SUSPICIOUS_RESULT: AnalysisResult = {
  url: 'https://newsreview-india.net/new-evidence-election-irregularities-5-states',
  title: 'New Evidence Surfaces Suggesting Widespread Election Irregularities in 5 States',
  domain: 'newsreview-india.net',
  analyzedAt: new Date().toISOString(),
  cached: false,
  layer1: {
    status: 'warn',
    confidenceScore: 0.78,
    stanceAlignment: 0.21,
    emotionalBias: 0.67,
    clickbaitScore: 0.58,
    redFlags: [
      {
        sentence: 'New Evidence Surfaces Suggesting Widespread Election Irregularities',
        reason: 'The headline promises "evidence" but the article body provides none',
        severity: 'medium',
      },
      {
        sentence: 'Sources familiar with the investigation say the findings are explosive',
        reason: 'Vague unnamed sources — no one is held accountable for these claims',
        severity: 'medium',
      },
    ],
  },
  layer2: {
    status: 'warn',
    imageFound: true,
    reverseSearchMatch: false,
    imageAge: '1 month ago',
    deepfakeScore: 0.28,
    metadataIntegrity: true,
    manipulationIndicators: ['Minor image editing detected — possible re-cropping or colour adjustment'],
  },
  layer3: {
    status: 'warn',
    domainAge: '8 months',
    domainAgeMonths: 8,
    sslValid: true,
    factCheckResults: [
      {
        claim: 'Widespread election irregularities in 5 states',
        rating: 'UNVERIFIED',
        publisher: 'Alt News',
        url: 'https://www.altnews.in',
      },
    ],
    credibilityScore: 34,
    isImposter: false,
    registrar: 'GoDaddy LLC',
    country: 'India',
  },
  layer4: {
    overallRisk: 'BE CAREFUL',
    confidenceScore: 78.4,
    explanation: 'This article makes big claims but does not back them up with real evidence. The website is only 8 months old and not well-known. One fact-checker found the main claim to be unverified.',
    keyReasons: [
      '⚠️ The headline promises big evidence, but the article delivers none',
      '⚠️ Website is only 8 months old — not an established source',
      '⚠️ Fact-checkers have marked the main claim as unverified',
      '⚠️ Uses emotional language to make the story seem more dramatic',
      '⚠️ Only quotes unnamed "sources" — no real attribution',
    ],
    transparencyNote: 'Our AI found that the story makes claims it cannot prove. The source is not well established. We recommend verifying this with a trusted news outlet before believing or sharing.',
    recommendation: 'Do not share until you verify with a trusted source like NDTV, The Hindu, or BBC India.',
  },
  layer5: {
    status: 'warn',
    citationCount: 3,
    verifiedCitations: 1,
    unverifiedCitations: 2,
    authorCredibility: 42,
    publicationVelocity: 'High (15–20 articles/day)',
    velocityFlag: false,
    networkScore: 38,
    citationDetails: [
      '⚠️ Only 1 of 3 cited sources could be verified',
      '⚠️ Author has limited public journalism record (< 1 year)',
      '⚠️ No major outlet has independently verified these claims',
      '✅ Article does reference one publicly available document',
    ],
  },
  layer6: {
    status: 'warn',
    detectedLanguage: 'English',
    languageScript: 'Latin',
    murilScore: 0.44,
    crossLingualMatches: 1,
    regionalFlag: false,
    propagandaScore: 0.51,
    hindiAnalysis: 'A Hindi version of this claim is circulating on WhatsApp. MuRIL detected moderate propaganda signals in the Hindi variant.',
  },
  layer7: {
    status: 'warn',
    modelVersion: 'SatyaCheck-v2.1 (fine-tuned)',
    trainingDatasets: ['LIAR', 'FakeNewsNet', 'IFND India', 'WNFD WhatsApp'],
    lastUpdated: '2 days ago',
    feedbackScore: 41,
    similarArticlesChecked: 2103,
    communityFlags: 89,
    benchmarkScores: BENCHMARK_SCORES_SUSPICIOUS,
    overallBenchmarkAccuracy: 92.6,
  },
};

export type MockScenario = 'fake' | 'suspicious' | 'safe';

export function getMockResult(scenario: MockScenario): AnalysisResult {
  switch (scenario) {
    case 'fake': return MOCK_FAKE_RESULT;
    case 'suspicious': return MOCK_SUSPICIOUS_RESULT;
    case 'safe': return MOCK_SAFE_RESULT;
  }
}
