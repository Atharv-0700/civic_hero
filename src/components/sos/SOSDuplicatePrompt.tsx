import React from "react";
import { AlertTriangle, Users, Plus, ArrowRight } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface SOSDuplicatePromptProps {
  existingRequest: any;
  similarityScore: number;
  onJoinExisting: (requestId: string) => void;
  onCreateNew: () => void;
  onDismiss: () => void;
}

export const SOSDuplicatePrompt: React.FC<SOSDuplicatePromptProps> = ({
  existingRequest,
  similarityScore,
  onJoinExisting,
  onCreateNew,
  onDismiss
}) => {
  const [selectedOption, setSelectedOption] = React.useState<"join" | "new" | null>(null);

  const formatDistance = (meters: number) => {
    return meters < 1000 ? `${Math.round(meters)}m` : `${(meters / 1000).toFixed(1)}km`;
  };
  
  const distanceMeters = existingRequest.distanceMeters || 50;
  const similarityPct = Math.round(similarityScore <= 1 ? similarityScore * 100 : similarityScore);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-amber-200"
        >
          {/* Header */}
          <div className="bg-amber-50 p-6 border-b border-amber-100 flex items-start space-x-4">
            <div className="p-3 bg-amber-100 rounded-full text-amber-600 shrink-0">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Similar Emergency Detected</h2>
              <p className="text-sm text-slate-600 mt-1">
                We found a highly similar request reported just recently nearby.
              </p>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {/* Existing Request Card preview */}
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-amber-400"></div>
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-semibold text-slate-800 line-clamp-1">{existingRequest.title}</h3>
                <span className="text-xs font-medium bg-amber-100 text-amber-700 px-2 py-1 rounded-full uppercase">
                  {formatDistance(distanceMeters)}
                </span>
              </div>
              <p className="text-sm text-slate-600 line-clamp-2 mb-3">
                {existingRequest.description}
              </p>
              
              {/* Similarity Bar */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-medium">
                  <span className="text-slate-500">Similarity Match</span>
                  <span className="text-amber-600">{similarityPct}%</span>
                </div>
                <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${similarityPct}%` }}
                    className="h-full bg-amber-500 rounded-full"
                  />
                </div>
              </div>
            </div>

            {/* Options */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setSelectedOption("join")}
                className={`flex flex-col items-center text-center p-4 rounded-xl border-2 transition-all ${
                  selectedOption === "join" 
                    ? "border-green-500 bg-green-50 ring-4 ring-green-500/10" 
                    : "border-slate-200 hover:border-green-300 hover:bg-slate-50"
                }`}
              >
                <div className={`p-3 rounded-full mb-3 ${selectedOption === "join" ? "bg-green-100 text-green-600" : "bg-slate-100 text-slate-500"}`}>
                  <Users className="h-6 w-6" />
                </div>
                <h4 className="font-bold text-slate-800 text-sm mb-1">Join Existing Request</h4>
                <p className="text-xs text-slate-500">Add yourself to this emergency. Heroes are already responding.</p>
              </button>

              <button
                type="button"
                onClick={() => setSelectedOption("new")}
                className={`flex flex-col items-center text-center p-4 rounded-xl border-2 transition-all ${
                  selectedOption === "new" 
                    ? "border-blue-500 bg-blue-50 ring-4 ring-blue-500/10" 
                    : "border-slate-200 hover:border-blue-300 hover:bg-slate-50"
                }`}
              >
                <div className={`p-3 rounded-full mb-3 ${selectedOption === "new" ? "bg-blue-100 text-blue-600" : "bg-slate-100 text-slate-500"}`}>
                  <Plus className="h-6 w-6" />
                </div>
                <h4 className="font-bold text-slate-800 text-sm mb-1">Create Separate</h4>
                <p className="text-xs text-slate-500">This is a different emergency. Create a new request.</p>
              </button>
            </div>
          </div>

          <div className="bg-slate-50 p-4 border-t border-slate-100 flex justify-end space-x-3">
            <button
              onClick={onDismiss}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
            >
              Cancel
            </button>
            <button
              disabled={!selectedOption}
              onClick={() => {
                if (selectedOption === "join") onJoinExisting(existingRequest.id);
                if (selectedOption === "new") onCreateNew();
              }}
              className={`flex items-center px-6 py-2 rounded-lg text-sm font-medium transition-all ${
                selectedOption
                  ? "bg-slate-900 text-white shadow-lg hover:bg-slate-800 hover:-translate-y-0.5"
                  : "bg-slate-200 text-slate-400 cursor-not-allowed"
              }`}
            >
              Continue <ArrowRight className="ml-2 h-4 w-4" />
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
