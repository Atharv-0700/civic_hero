export interface UserDocument {
  uid: string;
  name: string;
  email: string;
  phone: string;
  photoURL: string;
  role: "citizen" | "hero" | "admin";
  bio: string;
  skills: string[];                  // Hero only
  heroPoints: number;                // Default: 0
  trustScore: number;
  isVerified: boolean;
  verificationType?: "government_id" | "ngo" | "medical_professional" | "community_verified";
  verificationStatus?: "unverified" | "pending" | "verified" | "rejected";
  badges?: string[];
  isAvailable: boolean;              // Hero toggle
  latitude: number;
  longitude: number;
  address: string;
  emergencyContact: {
    name: string;
    phone: string;
  } | null;
  onboardingStep: "role" | "profile" | "location" | "complete";
  profileComplete: boolean;
  createdAt: any; // Timestamp
  lastLogin: any; // Timestamp
}

export type RequestCategory =
  | "blood_donation"
  | "medicine"
  | "elderly_care"
  | "emergency"
  | "student_support"
  | "civic_issue"
  | "lost_found"
  | "volunteering"
  | "disaster_relief"
  | "other";

export interface RequestDocument {
  id: string;
  createdBy: string;                 // uid of Citizen
  createdByName?: string;
  createdByPhoto?: string;
  title: string;
  description: string;
  category: RequestCategory;
  urgency: "low" | "medium" | "high" | "critical";
  status: "pending" | "accepted" | "in_progress" | "completed" | "cancelled";
  latitude: number;
  longitude: number;
  address: string;
  imageURL: string | null;
  assignedHero: string | null;       // uid of Hero
  assignedHeroName?: string;
  assignedHeroPhoto?: string;
  aiAnalysis: {
    category: string;
    urgencyScore: number;
    summary: string;
    suggestedHelperType: string;
    isSOS: boolean;
    tags?: string[];
    estimatedTime?: string;
  } | null;
  viewCount: number;
  createdAt: any; // Timestamp
  updatedAt: any; // Timestamp
  completedAt: any | null; // Timestamp
}

export interface HelpRequestData {
  title: string;
  description: string;
  category: RequestCategory;
  urgency: "low" | "medium" | "high" | "critical";
  address: string;
  latitude: number;
  longitude: number;
  imageURL: string | null;
  aiAnalysis: RequestDocument["aiAnalysis"];
  createdBy?: string;
  createdByName?: string;
}

export interface MessageDocument {
  id: string;
  chatId: string;
  senderId: string;
  receiverId: string;
  message: string;
  imageURL: string | null;
  isRead: boolean;
  timestamp: any; // Timestamp
}

export interface ChatDocument {
  id: string;
  requestId: string;
  requestTitle?: string;
  participants: string[];            // [citizenUid, heroUid]
  lastMessage: string;
  lastMessageAt: any; // Timestamp
  unreadCount: { [uid: string]: number };
}

export interface ReviewDocument {
  id: string;
  requestId: string;
  reviewerId: string;
  reviewerName: string;
  heroId: string;
  rating: number; // 1 to 5
  comment: string;
  createdAt: any; // Timestamp
}

export interface NotificationDocument {
  id: string;
  userId: string;
  type:
    | "request_accepted"
    | "request_completed"
    | "new_message"
    | "hero_nearby"
    | "sos_alert"
    | "panic_alert"
    | "disaster_alert"
    | "missing_person_alert";
  title: string;
  body: string;
  isRead: boolean;
  relatedId: string | null;          // requestId or chatId
  createdAt: any; // Timestamp
}
