import React from "react";
import { Shield, Building2, Heart, Users } from "lucide-react";
import { HeroVerificationDocument } from "../../types/advanced.types";

interface VerificationBadgeProps {
  verificationType: HeroVerificationDocument["verificationType"] | null;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  className?: string;
}

export const VerificationBadge: React.FC<VerificationBadgeProps> = ({
  verificationType,
  size = "md",
  showLabel = false,
  className = ""
}) => {
  if (!verificationType && !showLabel) return null;

  let Icon = Shield;
  let bgClass = "bg-slate-200 text-slate-500";
  let label = "Unverified";
  let tooltip = "Unverified profile";

  switch (verificationType) {
    case "government_id":
      Icon = Building2;
      bgClass = "bg-blue-600 text-white";
      label = "ID Verified";
      tooltip = "Identity verified with government document";
      break;
    case "ngo":
      Icon = Heart;
      bgClass = "bg-green-600 text-white";
      label = "NGO Member";
      tooltip = "Verified NGO/organization member";
      break;
    case "medical_professional":
      // Re-using Shield for medical for now or Cross (we can use Heart as placeholder if cross not found)
      Icon = Heart; 
      bgClass = "bg-red-600 text-white";
      label = "Medical Pro";
      tooltip = "Verified medical professional";
      break;
    case "community_verified":
      Icon = Users;
      bgClass = "bg-violet-600 text-white";
      label = "Community Verified";
      tooltip = "Vouched for by 5 verified community heroes";
      break;
  }

  const sizeClasses = {
    sm: "h-4 w-4 p-0.5",
    md: "h-5 w-5 p-1",
    lg: "h-6 w-6 p-1.5"
  };

  const iconSizes = {
    sm: "h-full w-full",
    md: "h-3 w-3",
    lg: "h-4 w-4"
  };

  return (
    <div 
      className={`inline-flex items-center gap-1.5 ${className}`}
      title={tooltip}
    >
      <div className={`rounded-full flex items-center justify-center shrink-0 ${bgClass} ${sizeClasses[size]}`}>
        <Icon className={iconSizes[size]} />
      </div>
      {(showLabel || size === "lg") && (
        <span className={`font-bold ${size === "lg" ? "text-xs" : "text-[10px]"} ${
          verificationType ? "text-slate-700" : "text-slate-400"
        }`}>
          {label}
        </span>
      )}
    </div>
  );
};
