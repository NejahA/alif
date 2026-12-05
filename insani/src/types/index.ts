export type CampaignCategory = 
  | 'emergency' 
  | 'food_security' 
  | 'education' 
  | 'healthcare' 
  | 'clean_water' 
  | 'shelter';

export interface Campaign {
  id: string;
  title: string;
  arabicTitle?: string;
  category: CampaignCategory;
  description: string;
  story: string;
  targetAmount: number;
  raisedAmount: number;
  donorsCount: number;
  urgency: 'high' | 'medium' | 'critical';
  location: string;
  beneficiariesCount: number;
  verified: boolean;
  image: string;
}

export interface VolunteerOpportunity {
  id: string;
  title: string;
  organization: string;
  location: string;
  type: 'remote' | 'on-site' | 'hybrid';
  hoursPerWeek: number;
  spotsNeeded: number;
  spotsFilled: number;
  category: string;
  description: string;
}

export interface HabitItem {
  id: string;
  name: string;
  category: 'mindfulness' | 'kindness' | 'health' | 'growth';
  frequency: string;
  completed: boolean;
  streak: number;
}

export interface KindnessPost {
  id: string;
  author: string;
  avatarBg: string;
  type: 'request' | 'offer' | 'story';
  category: 'food' | 'mental_support' | 'elderly' | 'tutoring' | 'general';
  title: string;
  content: string;
  location: string;
  timeAgo: string;
  responsesCount: number;
  likesCount: number;
  resolved?: boolean;
}

export interface EmpathyMessage {
  id: string;
  author: string;
  message: string;
  tag: string;
  hearts: number;
  createdAt: string;
}
