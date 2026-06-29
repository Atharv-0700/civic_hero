import React, { useState, useEffect } from "react";
import { ShieldAlert, CheckCircle, AlertTriangle, Users } from "lucide-react";
import { motion } from "motion/react";
import { analyzeSafety } from "../../services/aiSafetyAnalysisService";
import { SafetyAnalysis } from "../../types/advanced.types";
import { useApp } from "../../contexts/AppContext";

interface SafetyAnalysisCardProps {
  requestId: string;
  requestLatitude: number;
  requestLongitude: number;
  requestCategory: string;
  requestUrgency: string;
  requestCreatedAt: any;
  className?: string;
}

export const SafetyAnalysisCard: React.FC<SafetyAnalysisCardProps> = ({
  requestId,
  requestLatitude,
  requestLongitude,
  requestCategory,
  requestUrgency,
  requestCreatedAt,
  className = ""
}) => {
  const { userDoc, userLocation } = useApp();
  const [data, setData] = useState<SafetyAnalysis | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    if (!userDoc || userDoc.role !== "hero") {
      setIsLoading(false);
      return;
    }

    const fetchAnalysis = async () => {
      const heroLat = userLocation?.latitude || userDoc.latitude || 0;
      const heroLon = userLocation?.longitude || userDoc.longitude || 0;
      
      const result = await analyzeSafety({
        requestId,
        requestLatitude,
        requestLongitude,
        requestCategory,
        requestUrgency,
        requestCreatedAt,
        heroLatitude: heroLat,
        heroLongitude: heroLon,
        heroId: userDoc.uid
      });
      
      if (isMounted) {
        setData(result);
        setIsLoading(false);
      }
    };
    
    fetchAnalysis();
    return () => { isMounted = false; };
  }, [requestId, userDoc, userLocation]);

  if (!userDoc || userDoc.role !== "hero") return null;

  if (isLoading) {
    return (
      <div className={`p-4 bg-slate-50 border border-slate-200 rounded-xl animate-pulse space-y-3 ${className}`}>
        <div className="h-4 bg-slate-200 rounded w-1/3"></div>
        <div className="h-8 bg-slate-200 rounded w-full"></div>
      </div>
    );
  }

  if (!data) return null;

  const getLevelColor = () => {
    if (data.level === "high") return "bg-red-50 border-red-200 border-l-red-500";
    if (data.level === "medium") return "bg-amber-50 border-amber-200 border-l-amber-500";
    return "bg-green-50 border-green-200 border-l-green-500";
  };

  const getTextColor = () => {
    if (data.level === "high") return "text-red-700";
    if (data.level === "medium") return "text-amber-700";
    return "text-green-700";
  };

  const getIconColor = () => {
    if (data.level === "high") return "text-red-600";
    if (data.level === "medium") return "text-amber-600";
    return "text-green-600";
  };

  return (
    <div className={`rounded-xl border border-l-4 shadow-sm overflow-hidden ${getLevelColor()} ${className}`}>
      <div className="p-4 space-y-4">
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className={`h-5 w-5 ${getIconColor()}`} />
            <h3 className={`font-bold text-sm uppercase tracking-wide ${getTextColor()}`}>
              Safety Analysis
            </h3>
          </div>
          <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${
            data.level === "high" ? "bg-red-100 text-red-800" :
            data.level === "medium" ? "bg-amber-100 text-amber-800" :
            "bg-green-100 text-green-800"
          }`}>
            {data.level} RISK
          </span>
        </div>

        {/* Score visualization */}
        <div className="space-y-1">
          <div className="flex justify-between text-xs font-medium text-slate-500">
            <span>Safety Score</span>
            <span>{data.score}/100</span>
          </div>
          <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${data.score}%` }}
              className={`h-full ${
                data.level === "high" ? "bg-red-500" :
                data.level === "medium" ? "bg-amber-500" :
                "bg-green-500"
              }`}
            />
          </div>
        </div>

        {/* Factors */}
        <div className="space-y-2">
          {data.factors.map((factor, idx) => (
            <div key={idx} className="flex items-start gap-2 text-xs">
              {factor.impact === "positive" ? (
                <CheckCircle className="h-4 w-4 text-green-500 shrink-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
              )}
              <span className="text-slate-700">{factor.description}</span>
            </div>
          ))}
        </div>

        {/* Recommendation box */}
        <div className="bg-white/60 rounded-lg p-3 border border-white/40">
          <p className="text-sm font-medium text-slate-800 mb-2">
            {data.recommendation}
          </p>
          
          {data.shouldPairWithHero && (
            <div className="mt-3 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-red-600">
                <AlertTriangle className="h-4 w-4" /> Recommended: Find a partner hero
              </div>
              <button 
                type="button"
                className="w-full py-1.5 bg-slate-900 text-white rounded text-xs font-medium hover:bg-slate-800 flex items-center justify-center gap-2"
                onClick={() => { /* Navigate or open nearby heroes list */ }}
              >
                <Users className="h-3.5 w-3.5" /> Invite Nearby Hero
              </button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
