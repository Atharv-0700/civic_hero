import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { WifiOff, RefreshCw } from "lucide-react";
import { useOfflineSync } from "../../hooks/useOfflineSync";

export const OfflineBanner: React.FC = () => {
  const { isOffline, pendingSyncs, syncPendingRequests } = useOfflineSync();

  return (
    <AnimatePresence>
      {isOffline && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="bg-slate-800 text-white px-4 py-2 flex items-center justify-between text-xs font-bold"
        >
          <div className="flex items-center gap-2">
            <WifiOff className="h-4 w-4 text-slate-400" />
            <span>You are currently offline.</span>
            {pendingSyncs.length > 0 && (
              <span className="bg-slate-700 px-2 py-0.5 rounded text-amber-400 border border-slate-600">
                {pendingSyncs.length} items waiting to sync
              </span>
            )}
          </div>
          
          <button
            onClick={() => syncPendingRequests()}
            className="flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors"
          >
            <RefreshCw className="h-3 w-3" /> Retry Sync
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
