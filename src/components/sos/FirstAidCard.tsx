import React, { useState, useEffect } from "react";
import { ChevronDown, ChevronUp, AlertCircle, Phone, Check, X, Stethoscope } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { generateFirstAid } from "../../services/aiFirstAidService";
import { FirstAidInstructions } from "../../types/advanced.types";

interface FirstAidCardProps {
  requestId: string;
  title: string;
  description: string;
  category: string;
  urgency: string;
  className?: string;
}

export const FirstAidCard: React.FC<FirstAidCardProps> = ({
  requestId,
  title,
  description,
  category,
  urgency,
  className = ""
}) => {
  const [data, setData] = useState<FirstAidInstructions | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const fetchFirstAid = async () => {
      setIsLoading(true);
      const result = await generateFirstAid(requestId, title, description, category, urgency);
      if (isMounted) {
        if (result) {
          setData(result);
          if (urgency === "critical") setExpanded(true); // Auto-expand for critical
        } else {
          setError(true);
        }
        setIsLoading(false);
      }
    };
    fetchFirstAid();
    return () => { isMounted = false; };
  }, [requestId, title, description, category, urgency]);

  if (error) {
    return (
      <div className={`p-4 bg-red-50 rounded-xl border border-red-200 flex items-start space-x-3 ${className}`}>
        <AlertCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-red-800 text-sm">Unable to generate first aid guide.</p>
          <p className="text-red-700 text-xs mt-1">Please call 108 or 112 immediately for medical assistance.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-xl shadow-md border-l-4 border-red-500 overflow-hidden ${className}`}>
      {/* Header */}
      <div 
        className="p-4 flex items-center justify-between cursor-pointer hover:bg-slate-50 transition-colors"
        onClick={() => !isLoading && setExpanded(!expanded)}
      >
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-red-100 rounded-lg">
            <Stethoscope className="h-5 w-5 text-red-600" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              AI First Aid Guide
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-700">Powered by Gemini</span>
            </h3>
            {isLoading && <p className="text-xs text-slate-500 mt-1">Generating guidelines...</p>}
            {!isLoading && data && !expanded && (
              <p className="text-xs text-slate-500 mt-1 line-clamp-1">{data.dos[0]}</p>
            )}
          </div>
        </div>
        {!isLoading && (
          <button className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100">
            {expanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
          </button>
        )}
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="px-4 pb-4 space-y-3">
          <div className="h-4 bg-slate-100 rounded animate-pulse w-3/4"></div>
          <div className="h-4 bg-slate-100 rounded animate-pulse w-1/2"></div>
        </div>
      )}

      {/* Content */}
      <AnimatePresence>
        {!isLoading && data && expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-4">
              
              {/* DOs */}
              {data.dos.length > 0 && (
                <div className="bg-green-50 p-3 rounded-lg border border-green-100">
                  <h4 className="text-xs font-bold text-green-800 uppercase mb-2 flex items-center">
                    <Check className="h-4 w-4 mr-1" /> Do This Immediately
                  </h4>
                  <ul className="space-y-2">
                    {data.dos.map((item, idx) => (
                      <li key={idx} className="flex text-sm text-green-900">
                        <span className="font-bold mr-2">{idx + 1}.</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* DONTs */}
              {data.donts.length > 0 && (
                <div className="bg-red-50 p-3 rounded-lg border border-red-100">
                  <h4 className="text-xs font-bold text-red-800 uppercase mb-2 flex items-center">
                    <X className="h-4 w-4 mr-1" /> Do NOT Do
                  </h4>
                  <ul className="space-y-2">
                    {data.donts.map((item, idx) => (
                      <li key={idx} className="flex text-sm text-red-900 items-start">
                        <span className="text-red-500 mr-2 mt-0.5">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Warning Signs */}
              {data.warningSigns.length > 0 && (
                <div className="bg-amber-50 p-3 rounded-lg border border-amber-100">
                  <h4 className="text-xs font-bold text-amber-800 uppercase mb-2 flex items-center">
                    <AlertCircle className="h-4 w-4 mr-1" /> Warning Signs
                  </h4>
                  <ul className="space-y-1">
                    {data.warningSigns.map((item, idx) => (
                      <li key={idx} className="flex text-sm text-amber-900 items-start">
                        <span className="text-amber-500 mr-2 mt-0.5">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Call Emergency When */}
              {data.whenToCallEmergency.length > 0 && (
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <h4 className="text-xs font-bold text-slate-800 uppercase mb-2 flex items-center">
                    <Phone className="h-4 w-4 mr-1" /> Call 108 / 112 If:
                  </h4>
                  <ul className="space-y-1 mb-3">
                    {data.whenToCallEmergency.map((item, idx) => (
                      <li key={idx} className="flex text-sm text-slate-700 items-start">
                        <span className="text-slate-400 mr-2 mt-0.5">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex gap-2">
                    <a href="tel:108" className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 rounded-lg text-center text-sm font-bold transition-colors">
                      Call 108 (Medical)
                    </a>
                    <a href="tel:112" className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg text-center text-sm font-bold transition-colors">
                      Call 112 (Police)
                    </a>
                  </div>
                </div>
              )}

              {/* Footer */}
              <div className="pt-2 border-t border-slate-100 text-center">
                <p className="text-[10px] text-slate-400 italic">
                  ⚕️ {data.disclaimer}
                </p>
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
