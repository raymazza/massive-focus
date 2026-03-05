export interface Demographics {
  age: number;
  gender: string;
  ethnicity: string;
  income: IncomeLevel;
  education: EducationLevel;
  occupation: string;
  location: string;
  locationType: LocationType;
  familyStatus: string;
  employmentStatus: EmploymentStatus;
}

export type IncomeLevel = 'under-30k' | '30k-75k' | '75k-150k' | '150k-plus';
export type EducationLevel = 'high-school' | 'some-college' | 'bachelors' | 'masters' | 'doctorate';
export type LocationType = 'urban' | 'suburban' | 'rural';
export type EmploymentStatus = 'full-time' | 'part-time' | 'self-employed' | 'unemployed' | 'retired' | 'student' | 'homemaker';

export interface OceanPersonality {
  openness: number;          // 1-10
  conscientiousness: number; // 1-10
  extraversion: number;      // 1-10
  agreeableness: number;     // 1-10
  neuroticism: number;       // 1-10
}

export type OceanTrait = keyof OceanPersonality;

export interface Psychographics {
  coreValues: string[];
  lifestyle: string;
  interests: string[];
  mediaConsumption: string[];
}

export type BrandLoyalty = 'loyal' | 'switcher' | 'deal-hunter';
export type TechAdoption = 'innovator' | 'early-adopter' | 'early-majority' | 'late-majority' | 'laggard';
export type CategoryExperience = 'novice' | 'moderate' | 'experienced' | 'expert';
export type DecisionRole = 'primary' | 'influencer' | 'purchaser' | 'end-user';

export interface BehavioralProfile {
  brandLoyalty: BrandLoyalty;
  techAdoption: TechAdoption;
  purchaseBehavior: string;
  categoryExperience: CategoryExperience;
  decisionRole: DecisionRole;
}

export interface ConversationalStyle {
  verbosity: number;              // 1-10 (terse ↔ verbose)
  assertiveness: number;          // 1-10 (passive ↔ dominant)
  analyticalVsEmotional: number;  // 1-10 (emotional ↔ analytical)
  conformity: number;             // 1-10 (independent ↔ follower)
  skepticism: number;             // 1-10 (trusting ↔ contrarian)
}

export interface Persona {
  id: string;
  name: string;
  avatarSeed: string;
  demographics: Demographics;
  personality: OceanPersonality;
  psychographics: Psychographics;
  behavioral: BehavioralProfile;
  conversationalStyle: ConversationalStyle;
  background: string;
  isPreset: boolean;
  createdAt: string;
}
