import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getFirestore, Firestore, enableIndexedDbPersistence } from "firebase/firestore";

const env = (import.meta as any).env || {};

const requiredKeys = [
  "VITE_FIREBASE_API_KEY",
  "VITE_FIREBASE_AUTH_DOMAIN",
  "VITE_FIREBASE_PROJECT_ID",
  "VITE_FIREBASE_STORAGE_BUCKET",
  "VITE_FIREBASE_MESSAGING_SENDER_ID",
  "VITE_FIREBASE_APP_ID"
];

const missingKeys = requiredKeys.filter(key => !env[key]);

export const isFirebaseConfigValid = missingKeys.length === 0;
export const firebaseMissingKeysList = missingKeys;

// We provide default sandbox keys if no env keys are present, but flag isFirebaseConfigValid
const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || "AIzaSyAUQWlfwBDhJ7Qf3Dn48dhocR8NWceNM3Y",
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || "gen-lang-client-0140734951.firebaseapp.com",
  projectId: env.VITE_FIREBASE_PROJECT_ID || "gen-lang-client-0140734951",
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || "gen-lang-client-0140734951.firebasestorage.app",
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || "553020586026",
  appId: env.VITE_FIREBASE_APP_ID || "1:553020586026:web:672548c97c220debb36b53"
};

let app: FirebaseApp;
let auth: Auth;
let db: Firestore;

console.log("[Firebase Init] Config validation status:", {
  isFirebaseConfigValid,
  missingKeysCount: missingKeys.length,
  missingKeys,
  databaseId: env.VITE_FIREBASE_DATABASE_ID || "ai-studio-0230ebf2-fd3a-4328-a8c8-0984738b62c3"
});

try {
  // Singleton pattern for App initialization
  if (getApps().length === 0) {
    app = initializeApp(firebaseConfig);
    console.log("[Firebase Init] Firebase app initialized successfully.");
  } else {
    app = getApp();
    console.log("[Firebase Init] Existing Firebase app singleton retrieved.");
  }

  auth = getAuth(app);

  let databaseId = env.VITE_FIREBASE_DATABASE_ID || "ai-studio-0230ebf2-fd3a-4328-a8c8-0984738b62c3";
  
  // Guard against malformed URLs or Realtime Database URLs being passed as the Firestore database ID segment.
  if (
    !databaseId || 
    databaseId.includes("://") || 
    databaseId.includes("/") || 
    databaseId.includes(".") || 
    databaseId.includes("firebaseio.com")
  ) {
    console.warn(`[Firebase Init] Malformed or URL-like database ID detected: "${databaseId}". Reverting to the custom applet database ID.`);
    databaseId = "ai-studio-0230ebf2-fd3a-4328-a8c8-0984738b62c3";
  }

  if (databaseId === "default") {
    db = getFirestore(app);
  } else {
    db = getFirestore(app, databaseId);
  }

  // Safe offline persistence initialization: only call enableIndexedDbPersistence if IndexedDB transactions are fully functional
  if (typeof window !== "undefined") {
    const checkIndexedDBFunctional = (): Promise<boolean> => {
      return new Promise((resolve) => {
        if (!window.indexedDB) {
          resolve(false);
          return;
        }
        try {
          const dbName = "test_idb_active_" + Math.random().toString(36).substring(7);
          const request = window.indexedDB.open(dbName, 1);
          
          request.onupgradeneeded = (e: any) => {
            try {
              const database = e.target.result;
              database.createObjectStore("test_store");
            } catch {
              resolve(false);
            }
          };

          request.onerror = () => {
            resolve(false);
          };

          request.onsuccess = (e: any) => {
            let database: any = null;
            try {
              database = e.target.result;
              const transaction = database.transaction("test_store", "readwrite");
              const store = transaction.objectStore("test_store");
              const putRequest = store.put("value", "key");
              
              putRequest.onsuccess = () => {
                database.close();
                window.indexedDB.deleteDatabase(dbName);
                resolve(true);
              };
              
              putRequest.onerror = () => {
                database.close();
                window.indexedDB.deleteDatabase(dbName);
                resolve(false);
              };
            } catch {
              try { if (database) database.close(); } catch {}
              window.indexedDB.deleteDatabase(dbName);
              resolve(false);
            }
          };
        } catch {
          resolve(false);
        }
      });
    };

    checkIndexedDBFunctional().then((functional) => {
      if (!functional) {
        console.warn("[Firebase Init] IndexedDB is locked, restricted, or failing in this browser/iframe context. Disabling Firestore persistence fallback to prevent transaction crashes.");
        return;
      }

      enableIndexedDbPersistence(db)
        .then(() => {
          console.log("[Firebase Init] Offline persistence enabled successfully.");
        })
        .catch((err) => {
          if (err.code === "failed-precondition") {
            console.warn("[Firebase Init] Offline persistence failed: Multiple tabs open.");
          } else if (err.code === "unimplemented") {
            console.warn("[Firebase Init] Offline persistence not supported by this browser.");
          } else {
            console.error("[Firebase Init] Offline persistence error:", err);
          }
        });
    });
  }

} catch (error) {
  console.error("[Firebase Init] Fatal error during singleton initialization:", error);
  // Fallbacks to avoid complete boot crash of bundle
  app = getApps()[0] || ({} as any);
  auth = {} as any;
  db = {} as any;
}

export { app, auth, db };
export default app;
