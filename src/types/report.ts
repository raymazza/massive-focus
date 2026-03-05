import type { Sentiment } from './session';

export type ThemeIntensity = 'strong' | 'moderate' | 'mild';
export type ThemePrevalence = 'unanimous' | 'majority' | 'split' | 'minority';
export type ConsensusLevel = 'consensus' | 'majority' | 'split' | 'no-consensus';

export interface SupportingQuote {
  participantName: string;
  quote: string;
  sentiment: Sentiment;
}

export interface Theme {
  id: string;
  title: string;
  description: string;
  supportingQuotes: SupportingQuote[];
  frequency: number;
  extensiveness: number;
  intensity: ThemeIntensity;
  prevalence: ThemePrevalence;
}

export interface SegmentComparison {
  segmentName: string;
  dimension: string;
  findings: string;
}

export interface ConsensusPosition {
  position: string;
  supporters: string[];
}

export interface ConsensusItem {
  topic: string;
  consensusLevel: ConsensusLevel;
  positions: ConsensusPosition[];
}

export interface SentimentByParticipant {
  participantName: string;
  sentiment: Sentiment;
  score: number; // -1 to 1
}

export interface SentimentBreakdown {
  overall: Sentiment;
  positivePercent: number;
  negativePercent: number;
  neutralPercent: number;
  byParticipant: SentimentByParticipant[];
}

export interface Report {
  id: string;
  sessionId: string;
  executiveSummary: string;
  methodology: string;
  participantProfile: string;
  themes: Theme[];
  segmentComparisons: SegmentComparison[];
  consensusDivergenceMap: ConsensusItem[];
  sentimentAnalysis: SentimentBreakdown;
  recommendations: string[];
  generatedAt: string;
  modelUsed: string;
}
