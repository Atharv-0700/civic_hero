import React, { useState, useEffect } from "react";
import { useApp } from "../contexts/AppContext";
import { Card, Badge, Avatar, Spinner } from "../components/ui/Kit";
import { Trophy, Award, Star, Sparkles, AlertTriangle } from "lucide-react";
import { motion } from "motion/react";
import { fadeInUp, staggerContainer } from "../lib/animations";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "../lib/firebase/config";

interface LeaderboardHero {
  uid: string;
  name: string;
  photoURL?: string;
  heroPoints: number;
  completedCount?: number;
}

export const Leaderboard: React.FC = () => {
  const { userDoc } = useApp();
  const [period, setPeriod] = useState<"weekly" | "monthly" | "all_time">("all_time");
  const [heroes, setHeroes] = useState<LeaderboardHero[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRealHeroes = async () => {
      try {
        setLoading(true);
        // Query users with role == "hero"
        const heroesQuery = query(collection(db, "users"), where("role", "==", "hero"));
        const snapshot = await getDocs(heroesQuery);
        
        const fetchedHeroes: LeaderboardHero[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          fetchedHeroes.push({
            uid: docSnap.id,
            name: data.name || "Anonymous Hero",
            photoURL: data.photoURL || "",
            heroPoints: Number(data.heroPoints) || 0,
            completedCount: Number(data.completedRequestsCount) || 0
          });
        });

        // Sort by heroPoints descending
        fetchedHeroes.sort((a, b) => b.heroPoints - a.heroPoints);
        setHeroes(fetchedHeroes);
      } catch (err) {
        console.error("Error fetching real heroes for leaderboard:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchRealHeroes();
  }, []);

  const getLevelBadge = (pts: number) => {
    if (pts >= 4000) return { label: "Diamond", style: "bg-sky-50 text-sky-700 border-sky-200" };
    if (pts >= 1500) return { label: "Gold", style: "bg-yellow-50 text-yellow-700 border-yellow-200" };
    if (pts >= 500) return { label: "Silver", style: "bg-slate-100 text-slate-700 border-slate-300" };
    return { label: "Bronze", style: "bg-amber-50 text-amber-700 border-amber-200" };
  };

  if (loading) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center space-y-4">
        <Spinner size="lg" />
        <p className="text-xs text-slate-500 font-bold uppercase tracking-wider animate-pulse">
          Fetching Honor Hall Standings...
        </p>
      </div>
    );
  }

  // Find current user rank
  const myPoints = userDoc?.heroPoints || 0;
  const myIndex = heroes.findIndex((h) => h.uid === userDoc?.uid);
  const myRank = myIndex !== -1 ? myIndex + 1 : heroes.length + 1;

  // Champions mapping for the top 3 spots
  const champion1 = heroes[0] || null;
  const champion2 = heroes[1] || null;
  const champion3 = heroes[2] || null;

  // Remaining heroes in ranking table
  const tableHeroes = heroes.slice(3);

  return (
    <div className="max-w-4xl mx-auto space-y-6 text-left">
      <div>
        <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest block">Honor Hall</span>
        <h2 className="text-2xl font-black text-slate-900 font-display tracking-tight leading-none">
          Global Responders Leaderboard
        </h2>
      </div>

      {/* Period Selection Filters */}
      <div className="flex justify-between items-center bg-white border border-slate-100 p-2 rounded-2xl shadow-xs">
        <div className="flex gap-1.5 w-full">
          {["weekly", "monthly", "all_time"].map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p as any)}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer capitalize ${
                period === p
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-transparent text-slate-500 hover:bg-slate-50 hover:text-slate-700"
              }`}
            >
              {p.replace("_", " ")}
            </button>
          ))}
        </div>
      </div>

      {heroes.length === 0 ? (
        <div className="text-center py-20 bg-white border border-slate-100 rounded-3xl p-6">
          <Trophy className="h-12 w-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No Hero rankings recorded yet</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 leading-normal">
            Be the first community member to register as a Hero, resolve active aid beacons, and claim your spot on the honor standings!
          </p>
        </div>
      ) : (
        <>
          {/* PODIUM DISPLAY (Top 3 Champions) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 items-end">
            
            {/* Rank 2 (Silver) */}
            <div className="order-2 md:order-1">
              {champion2 ? (
                <Card className="p-5 border border-slate-100 text-center flex flex-col justify-between items-center relative overflow-hidden h-72">
                  <div className="absolute top-0 right-0 h-10 w-10 bg-slate-100 rounded-bl-full flex items-center justify-center font-bold text-slate-500 text-xs pl-2.5 pb-2">
                    #2
                  </div>
                  <div className="space-y-2">
                    <div className="relative">
                      <Avatar src={champion2.photoURL || ""} name={champion2.name} size="lg" className="mx-auto" />
                      <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 bg-slate-300 text-slate-800 text-[9px] font-black px-2 py-0.5 rounded-full border border-white">
                        SILVER
                      </div>
                    </div>
                    <h3 className="text-sm font-bold text-slate-800 font-display line-clamp-1 mt-2">{champion2.name}</h3>
                    <span className="text-[10px] text-slate-400 font-semibold uppercase">Community Hero</span>
                  </div>
                  <div className="bg-slate-50 px-4 py-2 rounded-2xl border border-slate-100 w-full flex justify-between text-xs font-bold text-slate-600">
                    <span>Points</span>
                    <span className="text-slate-800">{champion2.heroPoints}</span>
                  </div>
                </Card>
              ) : (
                <Card className="p-5 border border-dashed border-slate-200 text-center flex flex-col justify-center items-center h-72 opacity-60">
                  <Award className="h-8 w-8 text-slate-300 mb-2" />
                  <span className="text-xs font-bold text-slate-400">Position Vacant</span>
                  <span className="text-[10px] text-slate-400 mt-1">Resolve cases to rank #2</span>
                </Card>
              )}
            </div>

            {/* Rank 1 (Gold) */}
            <div className="order-1 md:order-2">
              {champion1 ? (
                <Card glow="purple" className="p-5 border border-violet-100 text-center flex flex-col justify-between items-center relative overflow-hidden h-80 md:-translate-y-4">
                  <div className="absolute top-0 right-0 h-12 w-12 bg-yellow-500 text-white rounded-bl-full flex items-center justify-center font-black text-xs pl-3.5 pb-3">
                    #1
                  </div>
                  <div className="space-y-2">
                    <div className="relative">
                      <Avatar src={champion1.photoURL || ""} name={champion1.name} size="xl" className="mx-auto" />
                      <div className="absolute -bottom-1.5 left-1/2 transform -translate-x-1/2 bg-yellow-500 text-white text-[9px] font-black px-3 py-0.5 rounded-full border-2 border-white flex items-center gap-1">
                        <Sparkles className="h-3 w-3" /> CHAMPION
                      </div>
                    </div>
                    <h3 className="text-md font-bold text-slate-900 font-display line-clamp-1 mt-2">{champion1.name}</h3>
                    <span className="text-[10px] text-violet-600 font-bold uppercase tracking-wider">Honorary Leader</span>
                  </div>
                  <div className="bg-violet-50 px-4 py-2.5 rounded-2xl border border-violet-100 w-full flex justify-between text-xs font-bold text-violet-700">
                    <span>Points</span>
                    <span>{champion1.heroPoints}</span>
                  </div>
                </Card>
              ) : (
                <Card className="p-5 border border-dashed border-slate-300 text-center flex flex-col justify-center items-center h-80 md:-translate-y-4 opacity-60">
                  <Trophy className="h-10 w-10 text-slate-300 mb-2" />
                  <span className="text-xs font-bold text-slate-400">Champion Slot Vacant</span>
                  <span className="text-[10px] text-slate-400 mt-1">Rank #1 position awaits you</span>
                </Card>
              )}
            </div>

            {/* Rank 3 (Bronze) */}
            <div className="order-3">
              {champion3 ? (
                <Card className="p-5 border border-slate-100 text-center flex flex-col justify-between items-center relative overflow-hidden h-72">
                  <div className="absolute top-0 right-0 h-10 w-10 bg-amber-50 rounded-bl-full flex items-center justify-center font-bold text-amber-700 text-xs pl-2.5 pb-2">
                    #3
                  </div>
                  <div className="space-y-2">
                    <div className="relative">
                      <Avatar src={champion3.photoURL || ""} name={champion3.name} size="lg" className="mx-auto" />
                      <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 bg-amber-600 text-white text-[9px] font-black px-2 py-0.5 rounded-full border border-white">
                        BRONZE
                      </div>
                    </div>
                    <h3 className="text-sm font-bold text-slate-800 font-display line-clamp-1 mt-2">{champion3.name}</h3>
                    <span className="text-[10px] text-slate-400 font-semibold uppercase">Community Hero</span>
                  </div>
                  <div className="bg-slate-50 px-4 py-2 rounded-2xl border border-slate-100 w-full flex justify-between text-xs font-bold text-slate-600">
                    <span>Points</span>
                    <span className="text-slate-800">{champion3.heroPoints}</span>
                  </div>
                </Card>
              ) : (
                <Card className="p-5 border border-dashed border-slate-200 text-center flex flex-col justify-center items-center h-72 opacity-60">
                  <Award className="h-8 w-8 text-slate-300 mb-2" />
                  <span className="text-xs font-bold text-slate-400">Position Vacant</span>
                  <span className="text-[10px] text-slate-400 mt-1">Resolve cases to rank #3</span>
                </Card>
              )}
            </div>

          </div>

          {/* TABLE LISTINGS FOR RANKS 4-50 */}
          {tableHeroes.length > 0 && (
            <div className="space-y-3 pt-4">
              <h3 className="text-sm font-bold text-slate-800 font-display border-b border-slate-100 pb-2">
                Top Responders Standings
              </h3>

              <div className="bg-white border border-slate-100 rounded-3xl overflow-hidden shadow-xs">
                <div className="divide-y divide-slate-100">
                  {tableHeroes.map((hero, index) => {
                    const rank = index + 4;
                    const badge = getLevelBadge(hero.heroPoints);
                    return (
                      <div
                        key={hero.uid}
                        className="px-6 py-4 flex items-center justify-between hover:bg-slate-50/50 transition-colors"
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <span className="text-xs font-bold text-slate-400 shrink-0 w-6">#{rank}</span>
                          <Avatar src={hero.photoURL || ""} name={hero.name} size="xs" />
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-slate-800 block truncate">{hero.name}</span>
                            <span className="text-[10px] text-slate-400 font-medium">
                              Completed: {hero.completedCount || 0} requests
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <Badge variant="neutral" className={`text-[9px] font-extrabold uppercase ${badge.style}`}>
                            {badge.label}
                          </Badge>
                          <div className="text-right">
                            <span className="text-xs font-extrabold text-slate-800 block">{hero.heroPoints}</span>
                            <span className="text-[9px] text-slate-400 uppercase font-bold">Points</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* CURRENT USER RANK BAR (ALWAYS PINNED AT BOTTOM) */}
          {userDoc && (
            <div className="bg-blue-600 text-white rounded-2xl p-4 flex items-center justify-between shadow-lg shadow-blue-100 mt-6">
              <div className="flex items-center gap-4">
                <span className="text-xs font-black">#{myRank}</span>
                <Avatar src={userDoc.photoURL} name={userDoc.name} size="xs" />
                <div className="text-left">
                  <span className="text-xs font-bold block leading-none">{userDoc.name} (You)</span>
                  <span className="text-[10px] text-blue-100 font-semibold mt-1.5 block">
                    Level Class: {getLevelBadge(myPoints).label}
                  </span>
                </div>
              </div>

              <div className="text-right">
                <span className="text-xs font-black block">{myPoints}</span>
                <span className="text-[9px] text-blue-200 uppercase font-bold">Your Points</span>
              </div>
            </div>
          )}
        </>
      )}

    </div>
  );
};
