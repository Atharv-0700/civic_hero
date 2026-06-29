import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { DisasterDocument } from "../../types/advanced.types";
import { DisasterDashboard } from "./DisasterDashboard";

interface DisasterBannerProps {
  disaster: DisasterDocument;
}

export const DisasterBanner: React.FC<DisasterBannerProps> = ({ disaster }) => {
  const [dashboardOpen, setDashboardOpen] = useState(false);

  return (
    <>
      <div 
        className="fixed top-16 left-0 right-0 z-40 bg-gradient-to-r from-red-600 via-orange-600 to-red-600 animate-gradient-x shadow-lg border-b border-red-700 cursor-pointer"
        onClick={() => setDashboardOpen(true)}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-12 flex items-center justify-between">
          <div className="flex items-center space-x-3 text-white">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
            >
              <AlertTriangle className="h-5 w-5" />
            </motion.div>
            <span className="font-bold text-sm tracking-wide" role="alert" aria-live="assertive">
              ⚠️ DISASTER MODE ACTIVE — {disaster.type.toUpperCase()}: {disaster.title}
            </span>
          </div>
          
          <button 
            className="hidden sm:flex items-center text-xs font-bold text-white bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-full transition-colors border border-white/40"
          >
            View Details <ArrowRight className="ml-1 h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {dashboardOpen && (
          <DisasterDashboard 
            disaster={disaster} 
            onClose={() => setDashboardOpen(false)} 
          />
        )}
      </AnimatePresence>
      
      {/* Spacer to prevent content from hiding behind fixed banner */}
      <div className="h-12 w-full shrink-0" />
    </>
  );
};
