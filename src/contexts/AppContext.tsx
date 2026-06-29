import React, { createContext, useContext, useState, useEffect } from "react";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  User as FirebaseUser
} from "firebase/auth";
import {
  doc,
  getDoc,
  getDocFromCache,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
  increment,
  runTransaction
} from "firebase/firestore";
import { auth, db, isFirebaseConfigValid, firebaseMissingKeysList } from "../lib/firebase/config";
import {
  UserDocument,
  RequestDocument,
  ChatDocument,
  MessageDocument,
  NotificationDocument,
  ReviewDocument,
  RequestCategory
} from "../types";

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

// Check if running in development mode for detailed logging
const isDev = (import.meta as any).env.DEV || (import.meta as any).env.MODE === "development";

// General-purpose exponential backoff retry wrapper for Firestore operations
const executeWithRetry = async <T,>(
  fn: () => Promise<T>,
  operationName: string,
  maxRetries = 3,
  delayMs = 1000
): Promise<T> => {
  let attempt = 0;
  while (attempt < maxRetries) {
    try {
      if (isDev) {
        console.log(`[Firestore Exec] ${operationName} - Attempt ${attempt + 1}/${maxRetries}`);
      }
      return await fn();
    } catch (error: any) {
      attempt++;
      console.warn(`[Firestore Retry] ${operationName} - Attempt ${attempt} failed:`, error);
      
      const isNetworkError =
        error.message?.toLowerCase().includes("offline") ||
        error.message?.toLowerCase().includes("network") ||
        error.code === "unavailable" ||
        error.code === "deadline-exceeded" ||
        !navigator.onLine;

      if (!isNetworkError || attempt >= maxRetries) {
        // Throw if it is a security rule error, syntax error, or we reached max retries
        throw error;
      }
      
      const sleepTime = delayMs * Math.pow(2, attempt - 1);
      if (isDev) {
        console.log(`[Firestore Exec] Network issue detected. Retrying ${operationName} in ${sleepTime}ms...`);
      }
      await new Promise((resolve) => setTimeout(resolve, sleepTime));
    }
  }
  throw new Error(`[Firestore Retry] ${operationName} failed after ${maxRetries} retries.`);
};

// Map raw Firestore error code and messages to user-friendly strings
const formatFirestoreError = (error: any): string => {
  if (!error) return "An unknown error occurred.";
  const msg = error.message || String(error);
  const code = error.code;

  if (msg.includes("offline") || code === "unavailable" || !navigator.onLine) {
    return "You are offline. Please check your internet connection. Some actions will sync when back online.";
  }
  if (code === "permission-denied" || msg.includes("permission-denied") || msg.includes("insufficient permissions")) {
    return "Access Denied: You do not have permission to perform this action.";
  }
  if (msg.includes("Network request failed") || msg.includes("network-request-failed")) {
    return "Network request failed. Please check your internet connection.";
  }
  return msg;
};

// Safe document getter that retries on failure and attempts to read from cache if offline
const getDocWithRetry = async (docRef: any): Promise<any> => {
  return executeWithRetry(async () => {
    try {
      return await getDoc(docRef);
    } catch (err: any) {
      const isOfflineError = err.message?.includes("offline") || err.code === "unavailable" || !navigator.onLine;
      if (isOfflineError) {
        try {
          if (isDev) {
            console.log(`[Firestore Cache] Offline detected for ${docRef.path}. Fetching from local cache...`);
          }
          const cacheSnap = await getDocFromCache(docRef);
          if (cacheSnap.exists()) {
            if (isDev) {
              console.log(`[Firestore Cache] Successfully retrieved ${docRef.path} from offline cache.`);
            }
            return cacheSnap;
          }
        } catch (cacheErr) {
          console.warn("[Firestore Cache] Failed to fetch document from offline cache:", cacheErr);
        }
      }
      throw err;
    }
  }, `getDoc(${docRef.path})`);
};

// Toast interface
interface Toast {
  id: string;
  message: string;
  type: "success" | "error" | "info" | "warning";
}

interface AppContextType {
  // Auth State
  currentUser: FirebaseUser | null;
  userDoc: UserDocument | null;
  role: "citizen" | "hero" | "admin" | null;
  authLoading: boolean;
  isAuthenticated: boolean;
  profileComplete: boolean;
  onboardingStep: "role" | "profile" | "location" | "complete";
  
  // Backward compatibility alias keys (prevents crashing on older code references)
  user: FirebaseUser | null;
  loading: boolean;
  isOnline: boolean;

  // Auth Functions
  login: (email: string, password: string, rememberMe: boolean) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  signup: (email: string, password: string, name: string, phone: string, role: "citizen" | "hero" | "admin") => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<UserDocument>) => Promise<void>;
  refreshUserDoc: () => Promise<void>;
  completeOnboardingStep: (step: "role" | "profile" | "location" | "complete", data?: Partial<UserDocument>) => Promise<void>;

  // Help Requests State
  requests: RequestDocument[];
  requestsLoading: boolean;
  
  // Help Requests Functions
  createRequest: (
    title: string,
    description: string,
    category: RequestCategory,
    urgency: "low" | "medium" | "high" | "critical",
    address: string,
    latitude: number,
    longitude: number,
    imageURL: string | null,
    aiAnalysis: any
  ) => Promise<string>;
  acceptRequest: (requestId: string) => Promise<void>;
  updateRequestStatus: (requestId: string, status: "in_progress" | "completed" | "cancelled") => Promise<void>;
  deleteRequest: (requestId: string) => Promise<void>;

  // Chat State
  chats: ChatDocument[];
  activeMessages: MessageDocument[];
  activeChatId: string | null;
  setActiveChatId: (chatId: string | null) => void;

  // Chat Functions
  sendMessage: (requestId: string, receiverId: string, text: string, imageURL: string | null) => Promise<void>;
  markMessagesAsRead: (chatId: string) => Promise<void>;

  // Reviews Functions
  addReview: (requestId: string, rating: number, comment: string) => Promise<void>;
  getHeroReviews: (heroId: string) => Promise<ReviewDocument[]>;

  // Notifications State
  notifications: NotificationDocument[];
  unreadNotificationsCount: number;

  // Notifications Functions
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;

  // Toasts
  toasts: Toast[];
  showToast: (message: string, type?: "success" | "error" | "info" | "warning") => void;
  removeToast: (id: string) => void;

  // Geolocation
  userLocation: { latitude: number; longitude: number } | null;
  detectUserLocation: () => Promise<{ latitude: number; longitude: number }>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Auth State
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [userDoc, setUserDoc] = useState<UserDocument | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Network Connectivity State
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== "undefined" ? navigator.onLine : true);

  // Warning bypass state for developer credentials warning
  const [bypassWarning, setBypassWarning] = useState(() => {
    return typeof window !== "undefined" && localStorage.getItem("bypass-firebase-warning") === "true";
  });

  // Requests State
  const [requests, setRequests] = useState<RequestDocument[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(true);

  // Chat State
  const [chats, setChats] = useState<ChatDocument[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [activeMessages, setActiveMessages] = useState<MessageDocument[]>([]);

  // Notifications State
  const [notifications, setNotifications] = useState<NotificationDocument[]>([]);

  // Toasts State
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Geolocation Default
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);

  const showToast = (message: string, type: "success" | "error" | "info" | "warning" = "info") => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => removeToast(id), 5000);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Connectivity Monitor Loop
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleOnline = () => {
      setIsOnline(true);
      console.log("[Network Status] Internet connection restored. Syncing Firestore...");
      showToast("Internet connection restored! Syncing database.", "success");
    };

    const handleOffline = () => {
      setIsOnline(false);
      console.warn("[Network Status] Connection offline. Running with cached states.");
      showToast("You are working offline. Profile & requests will sync once connected.", "warning");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Detect GPS coordinates
  const detectUserLocation = (): Promise<{ latitude: number; longitude: number }> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        showToast("Geolocation is not supported by your browser.", "error");
        reject(new Error("Geolocation unsupported"));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const loc = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          };
          setUserLocation(loc);
          resolve(loc);
        },
        (error) => {
          console.error("Geolocation error:", error);
          const defaultLoc = { latitude: 28.6139, longitude: 77.2090 }; // New Delhi default
          setUserLocation(defaultLoc);
          showToast("Using default location (New Delhi). Enable location permissions for full precision.", "warning");
          resolve(defaultLoc);
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    });
  };

  // Auth Observer & Double-Guarded User Doc Sync
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      setAuthLoading(true);
      if (isDev) {
        console.log("[Auth State Change] User updated:", firebaseUser?.email || "No authenticated session");
      }
      
      if (firebaseUser) {
        setCurrentUser(firebaseUser);
        
        try {
          // Sync user document from Firestore
          const userRef = doc(db, "users", firebaseUser.uid);
          const userSnap = await getDocWithRetry(userRef);

          if (userSnap.exists()) {
            setUserDoc(userSnap.data() as UserDocument);
            if (isDev) {
              console.log("[Auth Sync] Retrieved existing user document from database.");
            }
          } else {
            if (isDev) {
              console.log("[Auth Sync] Creating skeleton document for user:", firebaseUser.uid);
            }
            // Create initial skeleton if not present immediately after first signup/oauth login
            const initDoc: UserDocument = {
              uid: firebaseUser.uid,
              name: firebaseUser.displayName || "Civic Hero",
              email: firebaseUser.email || "",
              phone: "",
              photoURL: firebaseUser.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${firebaseUser.uid}`,
              role: "citizen",
              bio: "Excited to support my community!",
              skills: [],
              heroPoints: 0,
              trustScore: 5.0,
              isVerified: false,
              isAvailable: true,
              latitude: 28.6139,
              longitude: 77.2090,
              address: "New Delhi, Delhi, India",
              emergencyContact: null,
              onboardingStep: "role",
              profileComplete: false,
              createdAt: serverTimestamp(),
              lastLogin: serverTimestamp()
            };

            try {
              await executeWithRetry(async () => {
                await setDoc(userRef, initDoc);
              }, "createInitUserDoc");
            } catch (writeErr) {
              console.error("[Auth Sync] Failed to create database skeleton user:", writeErr);
            }
            setUserDoc(initDoc);
          }
        } catch (error) {
          console.error("[Auth Sync] Failed to sync user document from Firestore:", error);
          const isOfflineError = error instanceof Error && error.message.includes("offline");
          if (isOfflineError) {
            showToast("Offline mode. Loading local offline profile profile.", "warning");
          }
          
          // Build safe local fallback to prevent a stalled or blank screen
          const fallbackDoc: UserDocument = {
            uid: firebaseUser.uid,
            name: firebaseUser.displayName || "Civic Hero (Offline)",
            email: firebaseUser.email || "",
            phone: "",
            photoURL: firebaseUser.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${firebaseUser.uid}`,
            role: "citizen",
            bio: "Excited to support my community! (Offline fallback)",
            skills: [],
            heroPoints: 0,
            trustScore: 5.0,
            isVerified: false,
            isAvailable: true,
            latitude: 28.6139,
            longitude: 77.2090,
            address: "New Delhi, Delhi, India",
            emergencyContact: null,
            onboardingStep: "role",
            profileComplete: false,
            createdAt: null as any,
            lastLogin: null as any
          };
          setUserDoc(fallbackDoc);
        }
      } else {
        setCurrentUser(null);
        setUserDoc(null);
      }
      setAuthLoading(false);
    });

    return () => unsubscribeAuth();
  }, []);

  // Listen to userDoc updates specifically
  useEffect(() => {
    if (!currentUser) return;
    const userRef = doc(db, "users", currentUser.uid);
    const unsubscribeUserDoc = onSnapshot(userRef, (docSnap) => {
      if (docSnap.exists()) {
        setUserDoc(docSnap.data() as UserDocument);
      }
    }, (err) => {
      if (err.code === "permission-denied" || (err.message && err.message.includes("permission-denied"))) {
        console.warn("[Firestore Snapshot] User document listener disconnected (permission denied / signed out).");
      } else {
        console.error("[Firestore Snapshot] User document listener error:", err);
      }
    });
    return () => unsubscribeUserDoc();
  }, [currentUser]);

  // Listen to Help Requests (realtime)
  useEffect(() => {
    if (!currentUser) {
      setRequests([]);
      setRequestsLoading(false);
      return;
    }

    setRequestsLoading(true);
    const reqQuery = query(collection(db, "requests"), orderBy("createdAt", "desc"));
    const unsubscribeRequests = onSnapshot(reqQuery, (snapshot) => {
      const list: RequestDocument[] = [];
      snapshot.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() } as RequestDocument);
      });
      setRequests(list);
      setRequestsLoading(false);
    }, (error) => {
      if (error.code === "permission-denied" || (error.message && error.message.includes("permission-denied"))) {
        console.warn("[Firestore Snapshot] Requests listener disconnected (permission denied / signed out).");
      } else {
        console.error("[Firestore Snapshot] Requests listener error:", error);
      }
      setRequestsLoading(false);
    });

    return () => unsubscribeRequests();
  }, [currentUser]);

  // Listen to Chats
  useEffect(() => {
    if (!currentUser) {
      setChats([]);
      return;
    }

    const chatsQuery = query(
      collection(db, "chats"),
      where("participants", "array-contains", currentUser.uid),
      orderBy("lastMessageAt", "desc")
    );

    const unsubscribeChats = onSnapshot(chatsQuery, (snapshot) => {
      const list: ChatDocument[] = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() } as ChatDocument);
      });
      setChats(list);
    }, (err) => {
      if (err.code === "permission-denied" || (err.message && err.message.includes("permission-denied"))) {
        console.warn("[Firestore Snapshot] Chats listener disconnected (permission denied / signed out).");
      } else {
        console.error("[Firestore Snapshot] Chats listener error:", err);
      }
    });

    return () => unsubscribeChats();
  }, [currentUser]);

  // Listen to Active Chat Messages
  useEffect(() => {
    if (!activeChatId || !currentUser) {
      setActiveMessages([]);
      return;
    }

    const messagesQuery = query(
      collection(db, "chats", activeChatId, "messages"),
      orderBy("timestamp", "asc")
    );

    const unsubscribeMessages = onSnapshot(messagesQuery, (snapshot) => {
      const list: MessageDocument[] = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() } as MessageDocument);
      });
      setActiveMessages(list);

      // Auto mark as read
      markMessagesAsRead(activeChatId);
    }, (err) => {
      if (err.code === "permission-denied" || (err.message && err.message.includes("permission-denied"))) {
        console.warn("[Firestore Snapshot] Messages listener disconnected (permission denied / signed out).");
      } else {
        console.error("[Firestore Snapshot] Messages listener error:", err);
      }
    });

    return () => unsubscribeMessages();
  }, [activeChatId, currentUser]);

  // Listen to Notifications
  useEffect(() => {
    if (!currentUser) {
      setNotifications([]);
      return;
    }

    const notifQuery = query(
      collection(db, "notifications"),
      where("userId", "==", currentUser.uid),
      orderBy("createdAt", "desc")
    );

    const unsubscribeNotifs = onSnapshot(notifQuery, (snapshot) => {
      const list: NotificationDocument[] = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() } as NotificationDocument);
      });
      setNotifications(list);
    }, (err) => {
      if (err.code === "permission-denied" || (err.message && err.message.includes("permission-denied"))) {
        console.warn("[Firestore Snapshot] Notifications listener disconnected (permission denied / signed out).");
      } else {
        console.error("[Firestore Snapshot] Notifications listener error:", err);
      }
    });

    return () => unsubscribeNotifs();
  }, [currentUser]);

  // Auth Functions
  const login = async (email: string, password: string, rememberMe: boolean) => {
    await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
    await signInWithEmailAndPassword(auth, email, password);
    showToast("Logged in successfully!", "success");
  };

  const loginWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
    showToast("Successfully logged in with Google!", "success");
  };

  const signup = async (email: string, password: string, name: string, phone: string, role: "citizen" | "hero" | "admin") => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    const userRef = doc(db, "users", user.uid);
    const initDoc: UserDocument = {
      uid: user.uid,
      name,
      email,
      phone,
      photoURL: `https://api.dicebear.com/7.x/bottts/svg?seed=${user.uid}`,
      role,
      bio: role === "hero" ? "Ready to save lives and support my neighborhood!" : "Looking for community help and safety.",
      skills: [],
      heroPoints: 0,
      trustScore: 5.0,
      isVerified: false,
      isAvailable: true,
      latitude: 28.6139,
      longitude: 77.2090,
      address: "New Delhi, Delhi, India",
      emergencyContact: null,
      onboardingStep: "role",
      profileComplete: false,
      createdAt: serverTimestamp(),
      lastLogin: serverTimestamp()
    };

    try {
      await executeWithRetry(async () => {
        await setDoc(userRef, initDoc);
      }, "createUserDocOnSignup");
    } catch (writeErr) {
      console.error("[Signup] Failed to write user doc on signup:", writeErr);
    }
    
    setUserDoc(initDoc);
    showToast("Account created successfully!", "success");
  };

  const logout = async () => {
    await signOut(auth);
    setActiveChatId(null);
    showToast("Logged out successfully.");
  };

  const updateProfile = async (data: Partial<UserDocument>) => {
    if (!currentUser) throw new Error("No active auth user");
    try {
      const userRef = doc(db, "users", currentUser.uid);
      await executeWithRetry(async () => {
        await updateDoc(userRef, { ...data, updatedAt: serverTimestamp() });
      }, "updateProfile");
      showToast("Profile updated successfully!", "success");
    } catch (err) {
      const friendlyMsg = formatFirestoreError(err);
      showToast(friendlyMsg, "error");
      console.error("[Firestore updateProfile Failed]", err);
    }
  };

  const refreshUserDoc = async () => {
    if (!currentUser) return;
    try {
      const userRef = doc(db, "users", currentUser.uid);
      const userSnap = await getDocWithRetry(userRef);
      if (userSnap.exists()) {
        setUserDoc(userSnap.data() as UserDocument);
      }
    } catch (error) {
      console.error("Failed to refresh user document:", error);
      if (error instanceof Error && error.message.includes("offline")) {
        showToast("Cannot sync latest profile changes (running offline).", "warning");
      } else {
        const friendly = formatFirestoreError(error);
        showToast(friendly, "error");
      }
    }
  };

  const completeOnboardingStep = async (step: "role" | "profile" | "location" | "complete", data?: Partial<UserDocument>) => {
    if (!currentUser) return;
    try {
      const userRef = doc(db, "users", currentUser.uid);
      const updates: any = { onboardingStep: step };
      if (step === "complete") {
        updates.profileComplete = true;
      }
      if (data) {
        Object.assign(updates, data);
      }
      await executeWithRetry(async () => {
        await updateDoc(userRef, updates);
      }, "completeOnboardingStep");
    } catch (err) {
      const friendlyMsg = formatFirestoreError(err);
      showToast(friendlyMsg, "error");
      console.error("[Firestore completeOnboardingStep Failed]", err);
    }
  };

  // Requests API
  const createRequest = async (
    title: string,
    description: string,
    category: RequestCategory,
    urgency: "low" | "medium" | "high" | "critical",
    address: string,
    latitude: number,
    longitude: number,
    imageURL: string | null,
    aiAnalysis: any
  ): Promise<string> => {
    if (!currentUser || !userDoc) throw new Error("Authentication required");

    const reqId = Math.random().toString(36).substr(2, 12);
    const reqRef = doc(db, "requests", reqId);

    const newRequest: RequestDocument = {
      id: reqId,
      createdBy: currentUser.uid,
      createdByName: userDoc.name,
      createdByPhoto: userDoc.photoURL,
      title,
      description,
      category,
      urgency,
      status: "pending",
      latitude,
      longitude,
      address,
      imageURL,
      assignedHero: null,
      aiAnalysis,
      viewCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      completedAt: null
    };

    try {
      await executeWithRetry(async () => {
        await setDoc(reqRef, newRequest);
      }, "createRequestDoc");
      
      showToast("Help request published successfully!", "success");

      // Add notification for Heroes nearby if critical
      if (urgency === "critical") {
        showToast("ALERT: Critical emergency distress request published nearby!", "warning");
      }
    } catch (err) {
      const friendlyMsg = formatFirestoreError(err);
      showToast(friendlyMsg, "error");
      console.error("[Firestore createRequest Failed]", err);
    }

    return reqId;
  };

  const acceptRequest = async (requestId: string) => {
    if (!currentUser || !userDoc) throw new Error("Authentication required");
    if (userDoc.role !== "hero") throw new Error("Only community heroes can accept requests");

    try {
      const reqRef = doc(db, "requests", requestId);

      await executeWithRetry(async () => {
        await runTransaction(db, async (transaction) => {
          const reqSnap = await transaction.get(reqRef);
          if (!reqSnap.exists()) throw new Error("Request does not exist");
          const reqData = reqSnap.data() as RequestDocument;

          if (reqData.status !== "pending") {
            throw new Error("This request is already accepted by another hero.");
          }

          // Update request status
          transaction.update(reqRef, {
            status: "accepted",
            assignedHero: currentUser.uid,
            assignedHeroName: userDoc.name,
            assignedHeroPhoto: userDoc.photoURL,
            updatedAt: serverTimestamp()
          });

          // Create a chat session automatically
          const smallerUid = currentUser.uid < reqData.createdBy ? currentUser.uid : reqData.createdBy;
          const largerUid = currentUser.uid > reqData.createdBy ? currentUser.uid : reqData.createdBy;
          const chatId = `${smallerUid}_${largerUid}_${requestId}`;

          const chatRef = doc(db, "chats", chatId);
          const chatDoc: ChatDocument = {
            id: chatId,
            requestId: requestId,
            requestTitle: reqData.title,
            participants: [reqData.createdBy, currentUser.uid],
            lastMessage: `${userDoc.name} accepted your request. Open to chat!`,
            lastMessageAt: serverTimestamp(),
            unreadCount: {
              [reqData.createdBy]: 1,
              [currentUser.uid]: 0
            }
          };
          transaction.set(chatRef, chatDoc);

          // Create welcome message
          const welcomeMsgId = Math.random().toString(36).substr(2, 12);
          const msgRef = doc(db, "chats", chatId, "messages", welcomeMsgId);
          transaction.set(msgRef, {
            id: welcomeMsgId,
            chatId,
            senderId: currentUser.uid,
            receiverId: reqData.createdBy,
            message: `Hello! I have accepted your help request: "${reqData.title}". How can I help you today?`,
            imageURL: null,
            isRead: false,
            timestamp: serverTimestamp()
          });

          // Notify citizen
          const notifId = Math.random().toString(36).substr(2, 12);
          const notifRef = doc(db, "notifications", notifId);
          transaction.set(notifRef, {
            id: notifId,
            userId: reqData.createdBy,
            type: "request_accepted",
            title: "Hero En Route!",
            body: `${userDoc.name} has accepted your request: "${reqData.title}" and is chatting now!`,
            isRead: false,
            relatedId: requestId,
            createdAt: serverTimestamp()
          });
        });
      }, "acceptRequestTransaction");

      showToast("You have accepted this request! Open chat to coordinate.", "success");
    } catch (err) {
      const friendlyMsg = formatFirestoreError(err);
      showToast(friendlyMsg, "error");
      console.error("[Firestore acceptRequest Failed]", err);
    }
  };

  const updateRequestStatus = async (requestId: string, status: "in_progress" | "completed" | "cancelled") => {
    if (!currentUser || !userDoc) throw new Error("Authentication required");

    try {
      const reqRef = doc(db, "requests", requestId);
      const reqSnap = await getDocWithRetry(reqRef);
      if (!reqSnap.exists()) throw new Error("Request not found");
      const reqData = reqSnap.data() as RequestDocument;

      const updates: any = {
        status,
        updatedAt: serverTimestamp()
      };

      if (status === "completed") {
        updates.completedAt = serverTimestamp();
      }

      await executeWithRetry(async () => {
        await updateDoc(reqRef, updates);
      }, "updateRequestStatus");

      // If completed, award Hero points!
      if (status === "completed" && reqData.assignedHero) {
        const heroRef = doc(db, "users", reqData.assignedHero);
        let pointsAwarded = 50; // default
        if (reqData.urgency === "high") pointsAwarded = 75;
        if (reqData.urgency === "critical") pointsAwarded = 150;

        await executeWithRetry(async () => {
          await runTransaction(db, async (transaction) => {
            const heroSnap = await transaction.get(heroRef);
            if (heroSnap.exists()) {
              const currentPoints = heroSnap.data().heroPoints || 0;
              transaction.update(heroRef, {
                heroPoints: currentPoints + pointsAwarded
              });
            }
          });
        }, "awardHeroPointsTransaction");

        // Notify Citizen to review the Hero
        const notifId = Math.random().toString(36).substr(2, 12);
        const notifRef = doc(db, "notifications", notifId);
        await executeWithRetry(async () => {
          await setDoc(notifRef, {
            id: notifId,
            userId: reqData.createdBy,
            type: "request_completed",
            title: "Request Completed",
            body: `Your request was marked completed by the Hero. Please leave them a rating and review!`,
            isRead: false,
            relatedId: requestId,
            createdAt: serverTimestamp()
          });
        }, "createCompletionNotification");

        showToast(`Task marked as Completed! ${pointsAwarded} Hero Points awarded!`, "success");
      } else {
        showToast(`Request updated to ${status}.`, "success");
      }
    } catch (err) {
      const friendlyMsg = formatFirestoreError(err);
      showToast(friendlyMsg, "error");
      console.error("[Firestore updateRequestStatus Failed]", err);
    }
  };

  const deleteRequest = async (requestId: string) => {
    try {
      const reqRef = doc(db, "requests", requestId);
      await executeWithRetry(async () => {
        await updateDoc(reqRef, {
          status: "cancelled",
          updatedAt: serverTimestamp()
        });
      }, "deleteRequestDoc");
      showToast("Help request was cancelled.");
    } catch (err) {
      const friendlyMsg = formatFirestoreError(err);
      showToast(friendlyMsg, "error");
      console.error("[Firestore deleteRequest Failed]", err);
    }
  };

  // Chat API
  const sendMessage = async (requestId: string, receiverId: string, text: string, imageURL: string | null) => {
    if (!currentUser || !userDoc) throw new Error("Authentication required");

    const smallerUid = currentUser.uid < receiverId ? currentUser.uid : receiverId;
    const largerUid = currentUser.uid > receiverId ? currentUser.uid : receiverId;
    const chatId = `${smallerUid}_${largerUid}_${requestId}`;

    const messageId = Math.random().toString(36).substr(2, 12);
    const msgRef = doc(db, "chats", chatId, "messages", messageId);
    const chatRef = doc(db, "chats", chatId);

    const messageObj: MessageDocument = {
      id: messageId,
      chatId,
      senderId: currentUser.uid,
      receiverId,
      message: text,
      imageURL,
      isRead: false,
      timestamp: serverTimestamp()
    };

    try {
      await executeWithRetry(async () => {
        await setDoc(msgRef, messageObj);
      }, "sendMessageDoc");

      // Update parent chat document info
      await executeWithRetry(async () => {
        await updateDoc(chatRef, {
          lastMessage: text || "Sent an image",
          lastMessageAt: serverTimestamp(),
          [`unreadCount.${receiverId}`]: increment(1)
        });
      }, "updateChatParentDoc");

      // Notify the user in real time
      const notifId = Math.random().toString(36).substr(2, 12);
      const notifRef = doc(db, "notifications", notifId);
      
      try {
        await executeWithRetry(async () => {
          await setDoc(notifRef, {
            id: notifId,
            userId: receiverId,
            type: "new_message",
            title: `Message from ${userDoc.name}`,
            body: text.length > 60 ? `${text.substr(0, 60)}...` : text || "Sent an image",
            isRead: false,
            relatedId: chatId,
            createdAt: serverTimestamp()
          });
        }, "createMessageNotification");
      } catch (notifErr) {
        console.warn("Failed to create message notification doc:", notifErr);
      }
    } catch (err) {
      const friendlyMsg = formatFirestoreError(err);
      showToast(friendlyMsg, "error");
      console.error("[Firestore sendMessage Failed]", err);
    }
  };

  const markMessagesAsRead = async (chatId: string) => {
    if (!currentUser) return;
    try {
      const chatRef = doc(db, "chats", chatId);
      await executeWithRetry(async () => {
        await updateDoc(chatRef, {
          [`unreadCount.${currentUser.uid}`]: 0
        });
      }, "markMessagesAsRead");
    } catch (err) {
      console.warn("Could not mark messages as read in database (running offline).", err);
    }
  };

  // Reviews API
  const addReview = async (requestId: string, rating: number, comment: string) => {
    if (!currentUser || !userDoc) throw new Error("Authentication required");

    try {
      const reqRef = doc(db, "requests", requestId);
      const reqSnap = await getDocWithRetry(reqRef);
      if (!reqSnap.exists()) throw new Error("Request not found");
      const reqData = reqSnap.data() as RequestDocument;

      if (!reqData.assignedHero) throw new Error("No hero assigned to this request");

      const reviewId = Math.random().toString(36).substr(2, 12);
      const reviewRef = doc(db, "reviews", reviewId);

      const reviewDoc: ReviewDocument = {
        id: reviewId,
        requestId,
        reviewerId: currentUser.uid,
        reviewerName: userDoc.name,
        heroId: reqData.assignedHero,
        rating,
        comment,
        createdAt: serverTimestamp()
      };

      await executeWithRetry(async () => {
        await setDoc(reviewRef, reviewDoc);
      }, "addReviewDoc");

      // Recalculate Hero's trust score and add points
      const heroRef = doc(db, "users", reqData.assignedHero);
      const heroSnap = await getDocWithRetry(heroRef);

      if (heroSnap.exists()) {
        const heroData = heroSnap.data() as UserDocument;
        const oldPoints = heroData.heroPoints || 0;
        const oldScore = heroData.trustScore || 5.0;

        // Award review points
        const pointsBonus = rating === 5 ? 25 : rating >= 4 ? 10 : 0;

        const newScore = Number(((oldScore * 4 + rating) / 5).toFixed(1)); // weighted moving average

        await executeWithRetry(async () => {
          await updateDoc(heroRef, {
            trustScore: newScore,
            heroPoints: oldPoints + pointsBonus
          });
        }, "updateHeroStats");
      }

      showToast("Feedback submitted successfully. Thank you for thanking our Hero!", "success");
    } catch (err) {
      const friendlyMsg = formatFirestoreError(err);
      showToast(friendlyMsg, "error");
      console.error("[Firestore addReview Failed]", err);
    }
  };

  const getHeroReviews = async (heroId: string): Promise<ReviewDocument[]> => {
    return [];
  };

  // Notifications API
  const markNotificationRead = async (notificationId: string) => {
    try {
      const notifRef = doc(db, "notifications", notificationId);
      await executeWithRetry(async () => {
        await updateDoc(notifRef, { isRead: true });
      }, "markNotificationRead");
    } catch (err) {
      console.warn("Could not mark notification as read (offline).", err);
    }
  };

  const markAllNotificationsRead = async () => {
    if (!currentUser) return;
    try {
      notifications.forEach(async (n) => {
        if (!n.isRead) {
          const notifRef = doc(db, "notifications", n.id);
          await updateDoc(notifRef, { isRead: true });
        }
      });
      showToast("All notifications marked as read.", "success");
    } catch (err) {
      console.warn("Could not mark all notifications as read (offline).", err);
    }
  };

  const unreadNotificationsCount = notifications.filter((n) => !n.isRead).length;

  const handleBypass = () => {
    if (typeof window !== "undefined") {
      localStorage.setItem("bypass-firebase-warning", "true");
      setBypassWarning(true);
    }
  };

  // Environment credentials error warning overlay screen
  if (!isFirebaseConfigValid && !bypassWarning) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white p-6 font-sans">
        <div className="max-w-xl w-full bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl p-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-amber-500 via-orange-500 to-red-500" />
          
          <div className="flex items-center gap-4 mb-6">
            <div className="w-12 h-12 bg-amber-500/10 border border-amber-500/20 text-amber-500 rounded-xl flex items-center justify-center text-2xl">
              ⚠️
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-100">Firebase Configuration Pending</h2>
              <p className="text-sm text-slate-400">Environment keys are not fully customized yet</p>
            </div>
          </div>

          <p className="text-slate-300 text-sm leading-relaxed mb-6">
            Civic Hero detected that some custom Firebase environment variables are missing. To connect this applet preview to your personal Firebase project, define these keys in your local <code className="bg-slate-950 px-1.5 py-0.5 rounded text-rose-400 font-mono text-xs">.env</code> file:
          </p>

          <div className="bg-slate-900 border border-slate-700 rounded-xl p-4 mb-6">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Missing Variables:</h3>
            <ul className="space-y-1.5">
              {firebaseMissingKeysList.map((key) => (
                <li key={key} className="flex items-center gap-2 text-xs font-mono text-rose-300">
                  <span className="w-1.5 h-1.5 bg-rose-500 rounded-full" />
                  {key}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-3">
            <div className="text-xs text-slate-400 text-center bg-slate-850 py-2.5 px-4 rounded-lg">
              💡 <span className="font-medium text-slate-300">Sandbox Preview Ready:</span> Since you are running in AI Studio, you can continue instantly using our pre-provisioned sandbox database!
            </div>
            
            <button
              id="bypass-warning-btn"
              onClick={handleBypass}
              className="w-full bg-amber-500 hover:bg-amber-600 active:scale-[0.98] transition-all text-slate-950 py-3 rounded-xl font-semibold text-sm shadow-lg shadow-amber-500/10 cursor-pointer"
            >
              Continue with Sandbox Database (Pre-configured)
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <AppContext.Provider
      value={{
        // Auth state
        currentUser,
        userDoc,
        role: userDoc?.role || null,
        authLoading,
        isAuthenticated: !!currentUser,
        profileComplete: userDoc?.profileComplete || false,
        onboardingStep: userDoc?.onboardingStep || "role",
        
        // Backward compatibility alias variables
        user: currentUser,
        loading: authLoading,
        isOnline,

        login,
        loginWithGoogle,
        signup,
        logout,
        updateProfile,
        refreshUserDoc,
        completeOnboardingStep,

        // Requests
        requests,
        requestsLoading,
        createRequest,
        acceptRequest,
        updateRequestStatus,
        deleteRequest,

        // Chats
        chats,
        activeMessages,
        activeChatId,
        setActiveChatId,
        sendMessage,
        markMessagesAsRead,

        // Reviews
        addReview,
        getHeroReviews,

        // Notifications
        notifications,
        unreadNotificationsCount,
        markNotificationRead,
        markAllNotificationsRead,

        // Toasts
        toasts,
        showToast,
        removeToast,

        // Geolocation
        userLocation,
        detectUserLocation
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
};
