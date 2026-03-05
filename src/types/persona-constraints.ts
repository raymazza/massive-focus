import type { OceanTrait } from './persona';

export interface PersonaConstraints {
  ageRange?: { min: number; max: number };
  genders?: string[];
  locations?: string[];
  occupations?: string[];
  incomeRange?: { min: number; max: number };
  education?: string[];
  familyStatus?: string[];
  interests?: string[];
  customRequirements?: string;
  personalityConstraints?: Partial<Record<OceanTrait, { min: number; max: number }>>;
}

export interface QuickStartTemplate {
  id: string;
  name: string;
  description: string;
  constraints: PersonaConstraints;
  suggestedCount: number;
}

export const QUICK_START_TEMPLATES: QuickStartTemplate[] = [
  {
    id: 'general-consumer',
    name: 'General Consumer Panel',
    description: 'A diverse cross-section of everyday consumers across ages, incomes, and backgrounds.',
    constraints: {
      ageRange: { min: 22, max: 65 },
    },
    suggestedCount: 8,
  },
  {
    id: 'tech-early-adopters',
    name: 'Tech Early Adopters',
    description: 'Tech-savvy individuals who love trying new products and services.',
    constraints: {
      ageRange: { min: 20, max: 45 },
      interests: ['technology', 'gadgets', 'early access'],
      customRequirements: 'Should be comfortable with new technology and willing to try new products before they become mainstream.',
    },
    suggestedCount: 6,
  },
  {
    id: 'parents-30-45',
    name: 'Parents 30-45',
    description: 'Parents with school-age children balancing family and career.',
    constraints: {
      ageRange: { min: 30, max: 45 },
      familyStatus: ['married with children', 'single parent'],
      customRequirements: 'All participants should have at least one child under 18 living at home.',
    },
    suggestedCount: 8,
  },
  {
    id: 'budget-shoppers',
    name: 'Budget-Conscious Shoppers',
    description: 'Price-sensitive consumers who actively seek deals and value.',
    constraints: {
      incomeRange: { min: 20000, max: 75000 },
      interests: ['couponing', 'deals', 'value shopping'],
      customRequirements: 'Should be actively price-conscious in their purchasing decisions.',
    },
    suggestedCount: 8,
  },
  {
    id: 'gen-z',
    name: 'Gen Z Consumers',
    description: 'Young adults 18-28 with digital-native perspectives.',
    constraints: {
      ageRange: { min: 18, max: 28 },
      customRequirements: 'Digital natives, heavy social media users, value authenticity and social causes.',
    },
    suggestedCount: 8,
  },
  {
    id: 'senior-consumers',
    name: 'Senior Consumers (55+)',
    description: 'Older adults with established preferences and different needs.',
    constraints: {
      ageRange: { min: 55, max: 80 },
      customRequirements: 'Mix of retired and still-working individuals. Varying levels of tech comfort.',
    },
    suggestedCount: 6,
  },
  {
    id: 'small-business-owners',
    name: 'Small Business Owners',
    description: 'Entrepreneurs and small business operators making purchasing decisions for their companies.',
    constraints: {
      occupations: ['small business owner', 'entrepreneur', 'freelancer', 'independent contractor'],
      customRequirements: 'Currently running or recently ran a small business. Experienced with B2B purchasing.',
    },
    suggestedCount: 6,
  },
  {
    id: 'health-wellness',
    name: 'Health & Wellness Enthusiasts',
    description: 'People actively invested in health, fitness, and wellness products.',
    constraints: {
      interests: ['fitness', 'nutrition', 'wellness', 'healthy living'],
      customRequirements: 'Actively engaged in health and wellness routines. Knowledgeable about health products.',
    },
    suggestedCount: 8,
  },
];
