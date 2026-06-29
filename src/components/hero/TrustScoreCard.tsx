import React, { useEffect, useMemo, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { Award, CheckCircle, Shield, Star, Timer } from "lucide-react";
import { db } from "../../lib/firebase/config";
import { TrustScoreDocument } from "../../types/advanced.types";
import { UserDocument } from "../../types";
import { Badge, Card } from "../ui/Kit";

interface TrustScoreCardProps {
  hero: UserDocument;
  className?: string;
}

const badgeLabels: Record<string, string> = {
  trusted_hero: "Trusted Hero",
  top_hero: "Top Hero",
  verified_hero: "Verified Hero",
  speedy_responder: "Speedy Responder",
  high_completion: "High Completion",
  five_star: "Five Star"
};

const deriveScore = (hero: UserDocument) => {
  const ratingScore = hero.trustScore <= 5 ? hero.trustScore * 20 : hero.trustScore;
  const pointScore = Math.min(100, Math.round((hero.heroPoints || 0) / 40));
  const verificationScore = hero.isVerified || hero.verificationStatus === "verified" ? 100 : 60;

  return Math.round(ratingScore * 0.45 + pointScore * 0.25 + verificationScore * 0.3);
};

export const TrustScoreCard: React.FC<TrustScoreCardProps> = ({ hero, className = "" }) => {
  const [trustScore, setTrustScore] = useState<TrustScoreDocument | null>(null);

  useEffect(() => {
    if (!hero.uid) return;

    const unsubscribe = onSnapshot(
      doc(db, "trustScores", hero.uid),
      (snapshot) => {
        setTrustScore(snapshot.exists() ? (snapshot.data() as TrustScoreDocument) : null);
      },
      () => setTrustScore(null)
    );

    return () => unsubscribe();
  }, [hero.uid]);

  const score = trustScore?.overallScore ?? deriveScore(hero);
  const badges = useMemo(() => {
    if (trustScore?.badges?.length) return trustScore.badges;

    const fallbackBadges: string[] = [];
    if (score >= 75) fallbackBadges.push("trusted_hero");
    if ((hero.heroPoints || 0) >= 1500) fallbackBadges.push("top_hero");
    if (hero.isVerified || hero.verificationStatus === "verified") fallbackBadges.push("verified_hero");
    return fallbackBadges;
  }, [hero, score, trustScore]);

  return (
    <Card className={`border border-slate-100 p-5 ${className}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            Hero Trust Score
          </span>
          <div className="mt-2 flex items-end gap-2">
            <span className="text-3xl font-black text-slate-900 font-display leading-none">
              {score}
            </span>
            <span className="text-xs font-bold text-slate-400 mb-1">/100</span>
          </div>
        </div>
        <div className="h-11 w-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
          <Shield className="h-5 w-5" />
        </div>
      </div>

      <div className="mt-4 h-2 rounded-full bg-slate-100 overflow-hidden">
        <div
          className="h-full rounded-full bg-indigo-600 transition-all duration-500"
          style={{ width: `${Math.min(100, score)}%` }}
        />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-[10px] font-bold text-slate-500">
        <div className="rounded-xl bg-slate-50 p-2">
          <Star className="h-3.5 w-3.5 text-amber-500 mb-1" />
          {trustScore?.averageRating?.toFixed(1) || (hero.trustScore || 5).toFixed(1)}
        </div>
        <div className="rounded-xl bg-slate-50 p-2">
          <Timer className="h-3.5 w-3.5 text-blue-500 mb-1" />
          {trustScore?.averageResponseMinutes ? `${trustScore.averageResponseMinutes}m` : "Fast"}
        </div>
        <div className="rounded-xl bg-slate-50 p-2">
          <CheckCircle className="h-3.5 w-3.5 text-emerald-500 mb-1" />
          {trustScore?.completionRateScore ? `${trustScore.completionRateScore}%` : "Ready"}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {badges.length > 0 ? (
          badges.map((badge) => (
            <Badge key={badge} variant={badge === "top_hero" ? "warning" : "primary"} className="text-[10px]">
              <Award className="h-3 w-3 mr-1" /> {badgeLabels[badge] || badge.replace("_", " ")}
            </Badge>
          ))
        ) : (
          <span className="text-xs font-semibold text-slate-400">Complete more requests to unlock trust badges.</span>
        )}
      </div>
    </Card>
  );
};
