import React, { useState, useEffect } from "react";
import { Package, ShoppingBag, Users, AlertCircle, MapPin, RefreshCw } from "lucide-react";
import { generateResourceRecommendation } from "../../services/aiResourceService";
import { ResourceRecommendation } from "../../types/advanced.types";

interface ResourceRecommendationCardProps {
  requestId: string;
  title: string;
  description: string;
  category: string;
  urgency: string;
  address: string;
  className?: string;
}

export const ResourceRecommendationCard: React.FC<ResourceRecommendationCardProps> = ({
  requestId,
  title,
  description,
  category,
  urgency,
  address,
  className = ""
}) => {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchResources = async (forceRefetch = false) => {
    setIsLoading(true);
    setError(false);
    // In a real app we'd need a way to bypass cache for forceRefetch, 
    // but the service handles 30 min cache. For hackathon, this is fine.
    const result = await generateResourceRecommendation(requestId, title, description, category, urgency, address);
    if (result) {
      setData(result);
    } else {
      setError(true);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchResources();
  }, [requestId]);

  if (error) {
    return (
      <div className={`p-4 bg-slate-50 rounded-xl border border-slate-200 text-slate-500 text-sm ${className}`}>
        Resource analysis unavailable. Proceed with your judgment.
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-xl shadow-md border-l-4 border-violet-500 overflow-hidden ${className}`}>
      {/* Header */}
      <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-violet-100 rounded-lg">
            <Package className="h-5 w-5 text-violet-600" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              AI Resource Guide
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-700">Powered by Gemini</span>
            </h3>
          </div>
        </div>
        <button 
          onClick={() => fetchResources(true)}
          disabled={isLoading}
          className="p-2 text-slate-400 hover:text-violet-600 rounded-full hover:bg-violet-50 disabled:opacity-50 transition-colors"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {isLoading && !data ? (
        <div className="p-4 space-y-4">
          <div className="h-4 bg-slate-100 rounded animate-pulse w-3/4"></div>
          <div className="h-10 bg-slate-100 rounded-xl animate-pulse w-full"></div>
          <div className="h-4 bg-slate-100 rounded animate-pulse w-1/2"></div>
        </div>
      ) : data ? (
        <div className="p-4 space-y-5">
          
          {/* Required Supplies */}
          {data.requiredSupplies?.length > 0 && (
            <div>
              <h4 className="text-xs font-bold text-slate-700 uppercase mb-2 flex items-center">
                <ShoppingBag className="h-4 w-4 mr-1.5 text-slate-400" /> Required Supplies
              </h4>
              <div className="flex flex-wrap gap-2">
                {data.requiredSupplies.map((item: string, idx: number) => (
                  <span key={idx} className="px-3 py-1 bg-violet-50 text-violet-700 text-xs font-medium rounded-full border border-violet-100">
                    {item}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Required Skills */}
          {data.requiredSkills?.length > 0 && (
            <div>
              <h4 className="text-xs font-bold text-slate-700 uppercase mb-2 flex items-center">
                <Users className="h-4 w-4 mr-1.5 text-slate-400" /> Required Skills
              </h4>
              <div className="flex flex-wrap gap-2">
                {data.requiredSkills.map((skill: string, idx: number) => (
                  <span key={idx} className="px-3 py-1 bg-blue-50 text-blue-700 text-xs font-medium rounded-full border border-blue-100">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Field Notes */}
          <div className="bg-amber-50 rounded-xl p-3 border border-amber-100">
            <h4 className="text-xs font-bold text-amber-800 uppercase mb-2 flex items-center">
              <AlertCircle className="h-4 w-4 mr-1.5" /> Field Notes
            </h4>
            <div className="space-y-1.5 text-sm text-amber-900">
              <p><span className="font-semibold">Responders Needed:</span> {data.estimatedResponders} hero(es)</p>
              <p><span className="font-semibold">Estimated Time:</span> {data.estimatedTime}</p>
              {data.specialInstructions && (
                <p className="italic mt-2 text-amber-800 text-xs">Note: {data.specialInstructions}</p>
              )}
            </div>
          </div>

          {/* Where to find */}
          {data.nearestResources?.length > 0 && (
            <div>
              <h4 className="text-xs font-bold text-slate-700 uppercase mb-2 flex items-center">
                <MapPin className="h-4 w-4 mr-1.5 text-slate-400" /> Nearby Resource Suggestions
              </h4>
              <div className="space-y-2">
                {data.nearestResources.map((res: string, idx: number) => (
                  <a 
                    key={idx}
                    href={`https://www.google.com/maps/search/${encodeURIComponent(res + " near " + address)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-sm text-slate-700 transition-colors"
                  >
                    🔍 Search map for: <span className="font-medium">{res}</span>
                  </a>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2 text-center">
            <p className="text-[10px] text-slate-400">
              Generated by Gemini · {data.urgencyRationale}
            </p>
          </div>

        </div>
      ) : null}
    </div>
  );
};
