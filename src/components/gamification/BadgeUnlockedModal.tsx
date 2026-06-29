import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Trophy, Star, Shield, X, Award } from "lucide-react";
import { Badge } from "../../hooks/useGamification";
import confetti from "canvas-confetti";

interface BadgeUnlockedModalProps {
  badge: Badge | null;
  onClose: () => void;
}

export const BadgeUnlockedModal: React.FC<BadgeUnlockedModalProps> = ({ badge, onClose }) => {
  useEffect(() => {
    if (badge) {
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#8b5cf6', '#f59e0b', '#3b82f6', '#10b981']
      });
    }
  }, [badge]);

  if (!badge) return null;

  // Map icon string to Lucide component
  const getIcon = (name: string) => {
    switch (name) {
      case "Star": return <Star className="h-16 w-16 text-yellow-400 fill-yellow-400" />;
      case "Shield": return <Shield className="h-16 w-16 text-slate-400 fill-slate-200" />;
      case "Trophy": return <Trophy className="h-16 w-16 text-yellow-500 fill-yellow-200" />;
      default: return <Award className="h-16 w-16 text-indigo-500 fill-indigo-200" />;
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.8, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.8, y: 20 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="bg-white rounded-3xl p-8 max-w-sm w-full text-center relative shadow-2xl border-2 border-indigo-100"
        >
          <button 
            onClick={onClose}
            className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 bg-slate-50 p-1.5 rounded-full transition-colors"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="mb-6 flex justify-center">
            <motion.div 
              initial={{ rotate: -180, scale: 0 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ type: "spring", damping: 12, stiffness: 200, delay: 0.1 }}
              className="h-32 w-32 bg-indigo-50 rounded-full flex items-center justify-center shadow-inner relative"
            >
              <div className="absolute inset-0 bg-indigo-500/10 rounded-full animate-ping" />
              {getIcon(badge.icon)}
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest mb-2 block">
              Badge Unlocked
            </span>
            <h2 className="text-2xl font-black text-slate-900 font-display mb-2">{badge.name}</h2>
            <p className="text-sm text-slate-500 leading-relaxed mb-6">
              {badge.description}
            </p>
          </motion.div>

          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            onClick={onClose}
            className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-200 transition-all active:scale-95"
          >
            Awesome!
          </motion.button>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
