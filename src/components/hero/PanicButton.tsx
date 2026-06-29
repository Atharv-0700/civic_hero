import React, { useState, useEffect } from "react";
import { AlertTriangle, CheckCircle, MapPin } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { usePanicAlert } from "../../hooks/usePanicAlert";
import { useApp } from "../../contexts/AppContext";

interface PanicButtonProps {
  requestId: string;
}

export const PanicButton: React.FC<PanicButtonProps> = ({ requestId }) => {
  const { userDoc, userLocation } = useApp();
  const { triggerPanic, resolvePanic } = usePanicAlert();
  
  const [isPressing, setIsPressing] = useState(false);
  const [pressProgress, setPressProgress] = useState(0);
  const [alertState, setAlertState] = useState<"idle" | "activating" | "active">("idle");
  const [alertId, setAlertId] = useState<string | null>(null);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPressing && alertState === "idle") {
      interval = setInterval(() => {
        setPressProgress((prev) => {
          if (prev >= 100) {
            clearInterval(interval);
            activatePanic();
            return 100;
          }
          return prev + (100 / 30); // 3 seconds = 30 * 100ms
        });
      }, 100);
    } else if (!isPressing && alertState === "idle") {
      setPressProgress(0);
    }
    return () => clearInterval(interval);
  }, [isPressing, alertState]);

  const activatePanic = async () => {
    if (!userDoc) return;
    setAlertState("activating");
    setIsPressing(false);
    
    try {
      const id = await triggerPanic(requestId, userDoc.uid, userDoc.name);
      setAlertId(id);
      setAlertState("active");
    } catch (e) {
      console.error(e);
      setAlertState("idle");
      setPressProgress(0);
    }
  };

  const handleMarkSafe = async () => {
    if (alertId) {
      await resolvePanic(alertId);
    }
    setAlertState("idle");
    setAlertId(null);
    setPressProgress(0);
  };

  if (!userDoc || userDoc.role !== "hero") return null;

  return (
    <div className="fixed bottom-20 right-4 z-50 flex flex-col items-end">
      
      <AnimatePresence>
        {alertState === "active" && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="bg-white rounded-2xl shadow-2xl p-5 mb-4 w-72 border border-red-100"
          >
            <div className="flex items-center gap-2 text-red-600 mb-2">
              <AlertTriangle className="h-5 w-5 animate-pulse" />
              <h3 className="font-bold">Panic Alert Sent</h3>
            </div>
            <p className="text-xs text-slate-600 mb-3 leading-relaxed">
              Nearby heroes and admins have been notified. Your location is being shared in real-time.
            </p>
            
            <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 mb-4 flex items-center gap-2">
              <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
              <span className="text-[10px] font-mono text-slate-500 truncate">
                {userLocation ? `${userLocation.latitude.toFixed(5)}, ${userLocation.longitude.toFixed(5)}` : 'Locating...'}
              </span>
            </div>

            <button
              onClick={handleMarkSafe}
              className="w-full py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-colors"
            >
              Mark as Safe
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onMouseDown={() => setIsPressing(true)}
        onMouseUp={() => setIsPressing(false)}
        onMouseLeave={() => setIsPressing(false)}
        onTouchStart={() => setIsPressing(true)}
        onTouchEnd={() => setIsPressing(false)}
        className={`relative h-14 w-14 rounded-full shadow-lg flex items-center justify-center transition-transform hover:scale-105 active:scale-95 ${
          alertState === "idle" ? "bg-red-600 text-white" :
          alertState === "activating" ? "bg-red-800 text-white" :
          "bg-green-500 text-white"
        }`}
        title={alertState === "idle" ? "Hold 3 seconds for Panic Alert" : ""}
      >
        {/* Pulse effect */}
        {alertState === "idle" && (
          <div className="absolute inset-0 rounded-full animate-ping bg-red-400 opacity-30" />
        )}

        {/* Progress ring */}
        {alertState === "idle" && pressProgress > 0 && (
          <svg className="absolute inset-0 h-14 w-14 transform -rotate-90">
            <circle
              cx="28"
              cy="28"
              r="26"
              fill="transparent"
              stroke="rgba(255,255,255,0.2)"
              strokeWidth="4"
            />
            <circle
              cx="28"
              cy="28"
              r="26"
              fill="transparent"
              stroke="white"
              strokeWidth="4"
              strokeDasharray={2 * Math.PI * 26}
              strokeDashoffset={2 * Math.PI * 26 * (1 - pressProgress / 100)}
              className="transition-all duration-100 ease-linear"
            />
          </svg>
        )}

        {alertState === "idle" && <AlertTriangle className="h-6 w-6 relative z-10" />}
        {alertState === "activating" && (
          <div className="h-6 w-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
        )}
        {alertState === "active" && <CheckCircle className="h-6 w-6 relative z-10" />}
      </button>

      {/* Helper tooltip */}
      <AnimatePresence>
        {alertState === "idle" && pressProgress > 0 && pressProgress < 100 && (
          <motion.div
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            className="absolute right-16 top-1/2 -translate-y-1/2 bg-slate-900 text-white text-[10px] font-bold px-3 py-1.5 rounded-lg whitespace-nowrap"
          >
            Hold {((100 - pressProgress) * 30 / 1000).toFixed(1)}s to activate
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};
