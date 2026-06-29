import { Timestamp } from "firebase/firestore";

export type DisasterType = "flood" | "cyclone" | "earthquake" | "fire";

// ============================================================
// Collection: disasters
// ============================================================
export interface DisasterDocument {
  id: string;
  type: DisasterType;
  severity: "watch" | "warning" | "emergency";
  title: string;
  description: string;
  affectedAreas: string[];
  centerLatitude: number;
  centerLongitude: number;
  radiusKm: number;
  isActive: boolean;
  activatedBy: string;
  activatedAt: Timestamp;
  deactivatedAt: Timestamp | null;
  shelters: DisasterLocation[];
  reliefCamps?: DisasterLocation[];
  medicalCamps: DisasterLocation[];
  foodCamps: DisasterLocation[];
  dangerZones: DisasterZone[];
  safeZones: DisasterZone[];
  evacuationRoutes: EvacuationRoute[];
  updatedAt: Timestamp;
}

export interface DisasterLocation {
  id: string;
  name: string;
  type: "shelter" | "medical_camp" | "food_camp" | "relief_camp";
  latitude: number;
  longitude: number;
  address: string;
  capacity: number;
  currentOccupancy: number;
  contactPhone: string;
  isOperational: boolean;
  facilities: string[];
}

export interface DisasterZone {
  id: string;
  type: "danger" | "safe";
  label: string;
  coordinates: Array<{ lat: number; lng: number }>;
  reason: string;
}

export interface EvacuationRoute {
  id: string;
  name: string;
  waypoints: Array<{ lat: number; lng: number }>;
  destination: string;
  estimatedTime: string;
}

// ============================================================
// Collection: missingPersons
// ============================================================
export interface MissingPersonDocument {
  id: string;
  reportedBy: string;
  name: string;
  age: number;
  gender: "male" | "female" | "other";
  description: string;
  lastSeenLatitude: number;
  lastSeenLongitude: number;
  lastSeenAddress: string;
  lastSeenAt: Timestamp;
  clothingDescription: string;
  distinctiveFeatures: string;
  contactName: string;
  contactPhone: string;
  photoBase64: string | null;
  status: "active" | "found" | "closed";
  foundAt: Timestamp | null;
  aiGeneratedDescription: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ============================================================
// Collection: trustScores
// ============================================================
export interface TrustScoreDocument {
  heroId: string;
  overallScore: number;
  ratingScore: number;
  responseSpeedScore: number;
  completionRateScore: number;
  verificationScore: number;
  totalRequestsAccepted: number;
  totalRequestsCompleted: number;
  totalRatings: number;
  averageRating: number;
  averageResponseMinutes: number;
  badges: TrustBadge[];
  lastCalculatedAt: Timestamp;
}

export type TrustBadge =
  | "trusted_hero"
  | "top_hero"
  | "verified_hero"
  | "speedy_responder"
  | "high_completion"
  | "five_star";

// ============================================================
// Collection: heroVerifications
// ============================================================
export interface HeroVerificationDocument {
  id: string;
  heroId: string;
  verificationType: "government_id" | "ngo" | "medical_professional" | "community_verified";
  verificationStatus: "pending" | "approved" | "rejected";
  submittedAt: Timestamp;
  reviewedAt: Timestamp | null;
  reviewedBy: string | null;
  documentDescription: string;
  rejectionReason: string | null;
  isActive: boolean;
}

// ============================================================
// Collection: panicAlerts
// ============================================================
export interface PanicAlertDocument {
  id: string;
  heroId: string;
  heroName: string;
  requestId: string;
  latitude: number;
  longitude: number;
  address: string;
  status: "active" | "acknowledged" | "resolved";
  notifiedHeroes: string[];
  notifiedAdmins: string[];
  acknowledgedBy: string | null;
  acknowledgedAt: Timestamp | null;
  resolvedAt: Timestamp | null;
  createdAt: Timestamp;
}

// ============================================================
// Collection: heatmapEvents
// ============================================================
export interface HeatmapEventDocument {
  id: string;
  type: "sos" | "accident" | "crime" | "flood" | "fire";
  latitude: number;
  longitude: number;
  weight: number;
  date: Timestamp;
  relatedRequestId: string | null;
}

// ============================================================
// Extended RequestDocument
// ============================================================
export interface FirstAidInstructions {
  category: string;
  dos: string[];
  donts: string[];
  warningSigns: string[];
  whenToCallEmergency: string[];
  disclaimer: string;
  generatedAt: Timestamp;
}

export interface ResourceRecommendation {
  requiredSupplies: string[];
  requiredSkills: string[];
  estimatedResponders: number;
  urgencyRationale: string;
  generatedAt: Timestamp;
}

// Voice SOS types
export interface VoiceSOSResult {
  transcript: string;
  category: string;
  severity: "low" | "medium" | "high" | "critical";
  title: string;
  description: string;
  requiredResources: string[];
  extractedKeywords?: string[];
  isSOS: boolean;
  confidence: number;
}

// Safety Analysis types
export interface SafetyAnalysis {
  level: "low" | "medium" | "high";
  score: number;
  factors: SafetyFactor[];
  recommendation: string;
  shouldPairWithHero: boolean;
  generatedAt: string;
}

export interface SafetyFactor {
  factor: string;
  impact: "positive" | "negative";
  description: string;
}

// Disaster mode context type
export interface DisasterModeState {
  isActive: boolean;
  activeDisaster: DisasterDocument | null;
  isLoading: boolean;
}

// Offline state type
export interface OfflineState {
  isOnline: boolean;
  pendingWrites: number;
  lastSyncedAt: Date | null;
}

// Speech recognition state
export interface SpeechRecognitionState {
  isListening: boolean;
  transcript: string;
  interimTranscript: string;
  error: string | null;
  isSupported: boolean;
}

// Missing person form data
export interface MissingPersonFormData {
  name: string;
  age: number;
  gender: "male" | "female" | "other";
  description: string;
  lastSeenAddress: string;
  lastSeenLatitude: number;
  lastSeenLongitude: number;
  lastSeenAt: Date;
  clothingDescription: string;
  distinctiveFeatures: string;
  contactName: string;
  contactPhone: string;
  photoBase64: string | null;
}
