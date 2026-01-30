
export enum PetStatus {
  LOST = 'LOST',
  FOUND = 'FOUND',
  ADOPTION = 'ADOPTION',
  REUNITED = 'REUNITED',
  ADOPTED = 'ADOPTED'
}

export interface UserProfile {
  id: string;
  name: string;
  phone: string;
  email: string;
  avatarUrl?: string;
  createdAt: number;
}

export interface PetReport {
  id: string;
  creatorId: string; // ID of the user who created the report
  status: PetStatus;
  petType: string;
  breed: string;
  color: string;
  furPattern?: string;
  confidenceScore?: number;
  description: string;
  contactName: string;
  contactPhone: string;
  location: string; // Detailed spot
  cityLocation?: string; // Neighborhood/City level
  isOrganization?: boolean; // Flag for shelters/NGOs
  orgName?: string; // Shelter or NGO name
  lat?: number;
  lng?: number;
  imageUrl: string;
  aiFeatures?: string; 
  createdAt: number;
}

export interface MatchResult {
  petId: string;
  score: number;
  reason: string;
}

export type ViewState = 'HOME' | 'REPORT' | 'HISTORY' | 'SETTINGS' | 'PROFILE' | 'BUG_REPORT';
