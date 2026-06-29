import React, { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useApp } from "../contexts/AppContext";
import { Button, Card, Badge, Avatar, Spinner } from "../components/ui/Kit";
import {
  Heart,
  Shield,
  Compass,
  Trophy,
  CheckCircle,
  Clock,
  PlusCircle,
  MapPin,
  MessageSquare,
  AlertTriangle,
  User,
  Star,
  Zap,
  Flame,
  ShieldAlert,
  Users,
  Eye,
  LogOut,
  ChevronRight
} from "lucide-react";
import { motion } from "motion/react";
import { fadeInUp, staggerContainer, scaleIn } from "../lib/animations";
import { PanicButton } from "../components/hero/PanicButton";
import { DisasterActivationModal } from "../components/admin/DisasterActivationModal";
import { PanicAlertsAdminWidget } from "../components/admin/PanicAlertsAdminWidget";
import { HeroVerificationWidget } from "../components/admin/HeroVerificationWidget";
import { useGamification } from "../hooks/useGamification";
import { BadgeUnlockedModal } from "../components/gamification/BadgeUnlockedModal";

export const Dashboard: React.FC = () => {
  const {
    userDoc,
    requests,
    requestsLoading,
    updateProfile,
    updateRequestStatus,
    showToast
  } = useApp();
  
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "active";
  const [showDisasterModal, setShowDisasterModal] = useState(false);

  const { recentBadge, clearRecentBadge } = useGamification();

  if (requestsLoading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!userDoc) return null;

  const role = userDoc.role;

  // --- CITIZEN DASHBOARD ---
  const renderCitizenDashboard = () => {
    // Filter requests created by this citizen
    const myRequests = requests.filter((r) => r.createdBy === userDoc.uid);
    const activeRequests = myRequests.filter((r) => r.status !== "completed" && r.status !== "cancelled");
    const completedRequests = myRequests.filter((r) => r.status === "completed" || r.status === "cancelled");

    const shownRequests = activeTab === "requests" ? completedRequests : activeRequests;

    // Count heroes (mock count based on active heroes in system)
    const availableHeroesCount = 12;

    return (
      <div className="space-y-6 text-left">
        {/* Top Header Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card glow="blue" className="p-6 col-span-1 md:col-span-2 bg-linear-to-r from-indigo-600 to-indigo-800 text-white flex items-center justify-between">
            <div className="space-y-3 text-left">
              <h3 className="text-xl font-bold font-display tracking-tight">Need assistance or support?</h3>
              <p className="text-indigo-100 text-xs max-w-md leading-relaxed">
                Publish a hyperlocal request for medicine deliveries, elder companionship, hazard reporting, or rescue operations. Our Gemini triage validates the priority instantly.
              </p>
              <Button
                onClick={() => navigate("/create-request")}
                variant="white"
                className="font-extrabold border border-slate-100 mt-2 cursor-pointer transition-all duration-200 hover:scale-105 active:scale-95"
                leftIcon={<PlusCircle className="h-4 w-4 text-blue-600" />}
              >
                Create Help Request
              </Button>
            </div>
            <Heart className="h-24 w-24 text-white/10 shrink-0 hidden sm:block" />
          </Card>

          {/* Trust card */}
          <Card className="p-5 flex flex-col justify-between border border-slate-100">
            <div className="flex items-center gap-3 text-left">
              <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Trust Rating</span>
                <span className="text-md font-bold text-slate-800 font-display">Secure Citizen Profile</span>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-50 space-y-1 text-left">
              <div className="flex justify-between text-xs text-slate-500">
                <span>Verification State:</span>
                <span className="font-bold text-emerald-600 flex items-center gap-1">
                  <CheckCircle className="h-3.5 w-3.5" /> Verified Account
                </span>
              </div>
              <div className="flex justify-between text-xs text-slate-500">
                <span>Active Beacon Limit:</span>
                <span className="font-bold text-slate-700">Unlimited</span>
              </div>
            </div>
          </Card>
        </div>

        {/* Filters and List */}
        <div className="space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-slate-100">
            <div className="flex gap-4">
              <button
                onClick={() => navigate("/dashboard?tab=active")}
                className={`text-sm font-bold pb-2 border-b-2 cursor-pointer transition-colors ${
                  activeTab === "active" ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-400 hover:text-slate-600"
                }`}
              >
                Active Beacons ({activeRequests.length})
              </button>
              <button
                onClick={() => navigate("/dashboard?tab=requests")}
                className={`text-sm font-bold pb-2 border-b-2 cursor-pointer transition-colors ${
                  activeTab === "requests" ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-400 hover:text-slate-600"
                }`}
              >
                Fulfillment History ({completedRequests.length})
              </button>
            </div>
          </div>

          {shownRequests.length === 0 ? (
            <div className="text-center py-16 bg-white border border-slate-100 rounded-3xl p-6">
              <Compass className="h-12 w-12 text-slate-300 mx-auto mb-3" />
              <h4 className="text-sm font-bold text-slate-800">No requests here yet</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                {activeTab === "active"
                  ? "You don't have any pending help requests. Tap 'Create Help Request' above to post."
                  : "You haven't resolved or completed any requests yet."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {shownRequests.map((req) => (
                <Card
                  key={req.id}
                  hoverable
                  onClick={() => navigate(`/request/${req.id}`)}
                  className="p-5 border border-slate-100 relative overflow-hidden text-left flex flex-col justify-between cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <Badge variant="purple" className="capitalize">
                        {req.category.replace("_", " ")}
                      </Badge>
                      <Badge
                        variant={
                          req.urgency === "critical"
                            ? "danger"
                            : req.urgency === "high"
                            ? "warning"
                            : req.urgency === "medium"
                            ? "primary"
                            : "neutral"
                        }
                        className="capitalize"
                      >
                        {req.urgency}
                      </Badge>
                    </div>

                    <h4 className="text-sm font-bold text-slate-900 truncate mb-1">
                      {req.title}
                    </h4>
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mb-4">
                      {req.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-50 flex items-center justify-between text-[11px] font-semibold text-slate-400">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" /> {req.address.split(",")[0]}
                    </span>
                    <Badge variant={req.status === "pending" ? "neutral" : "success"} className="capitalize font-bold">
                      {req.status.replace("_", " ")}
                    </Badge>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  // --- HERO DASHBOARD ---
  const renderHeroDashboard = () => {
    // Current points & Level calculations
    const points = userDoc.heroPoints || 0;
    let level = "Bronze Hero";
    let iconColor = "text-amber-600";
    let nextLevelPoints = 500;
    
    if (points >= 4000) {
      level = "Diamond Hero";
      iconColor = "text-sky-400";
      nextLevelPoints = 99999;
    } else if (points >= 1500) {
      level = "Gold Hero";
      iconColor = "text-yellow-500";
      nextLevelPoints = 4000;
    } else if (points >= 500) {
      level = "Silver Hero";
      iconColor = "text-slate-400";
      nextLevelPoints = 1500;
    }

    const progressPercent = Math.min(100, Math.floor((points / nextLevelPoints) * 100));

    // Active accepted request (claimed by this hero)
    const activeClaimedRequest = requests.find(
      (r) => r.assignedHero === userDoc.uid && r.status !== "completed" && r.status !== "cancelled"
    );

    // Nearby open requests
    const nearbyRequests = requests.filter((r) => r.status === "pending").slice(0, 3);

    return (
      <div className="space-y-6 text-left">
        {/* Availability Toggle, Level Info */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Progression Card */}
          <Card glow="purple" className="p-5 flex flex-col justify-between border border-slate-100 col-span-1 md:col-span-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Trophy className={`h-10 w-10 shrink-0 ${iconColor}`} />
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Gamification Class</span>
                  <h3 className="text-lg font-bold text-slate-800 font-display">{level}</h3>
                </div>
              </div>
              <div className="text-right">
                <span className="text-2xl font-black text-slate-900 font-display">{points}</span>
                <span className="block text-[10px] font-bold text-slate-400 uppercase">Total Points</span>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-6 space-y-2">
              <div className="flex justify-between items-center text-xs font-semibold text-slate-500">
                <span>Level Progress</span>
                <span>{points} / {nextLevelPoints} pts</span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-violet-600 rounded-full transition-all duration-500" style={{ width: `${progressPercent}%` }} />
              </div>
            </div>
          </Card>

          {/* Availability Switch Card */}
          <Card className="p-5 flex flex-col justify-between border border-slate-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
                  <Shield className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Status Toggle</span>
                  <span className="text-sm font-bold text-slate-800 font-display">Duty Response</span>
                </div>
              </div>
              <span className={`h-2.5 w-2.5 rounded-full ${userDoc.isAvailable ? "bg-emerald-500" : "bg-slate-300"}`} />
            </div>

            <div className="mt-6 pt-4 border-t border-slate-50 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600">Available on Radar</span>
              <button
                onClick={async () => {
                  const updated = !userDoc.isAvailable;
                  await updateProfile({ isAvailable: updated });
                  showToast(updated ? "Radar marked ACTIVE. Responders can see you." : "Radar paused. Marked as busy.", "info");
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  userDoc.isAvailable ? "bg-emerald-500" : "bg-slate-200"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                    userDoc.isAvailable ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          </Card>
        </div>

        {/* Active accepted task controls */}
        {activeClaimedRequest && (
          <div className="space-y-3">
            <PanicButton requestId={activeClaimedRequest.id} />
            <h3 className="text-md font-bold text-slate-900 tracking-tight font-display flex items-center gap-2">
              <Flame className="h-5 w-5 text-red-500 animate-pulse" /> Current Assignment
            </h3>

            <Card glow="red" className="p-5 border border-red-100 flex flex-col md:flex-row items-start justify-between gap-6">
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Badge variant="danger" className="capitalize font-bold">
                    {activeClaimedRequest.urgency} Priority
                  </Badge>
                  <Badge variant="neutral" className="capitalize">
                    {activeClaimedRequest.category.replace("_", " ")}
                  </Badge>
                </div>

                <h4 className="text-md font-bold text-slate-900">
                  {activeClaimedRequest.title}
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed max-w-2xl">
                  {activeClaimedRequest.description}
                </p>

                <div className="flex items-center gap-2 pt-2 text-xs font-semibold text-slate-600">
                  <MapPin className="h-4 w-4 text-indigo-600 shrink-0" />
                  <span>Citizen Address: {activeClaimedRequest.address}</span>
                </div>
              </div>

              {/* Status triggers */}
              <div className="shrink-0 flex flex-col gap-2.5 w-full md:w-auto pt-4 md:pt-0 border-t md:border-t-0 border-slate-100">
                <Button
                  onClick={() => navigate(`/request/${activeClaimedRequest.id}`)}
                  variant="outline"
                  size="sm"
                  leftIcon={<Eye className="h-3.5 w-3.5" />}
                >
                  View Details
                </Button>
                {activeClaimedRequest.status === "accepted" ? (
                  <Button
                    onClick={() => updateRequestStatus(activeClaimedRequest.id, "in_progress")}
                    variant="primary"
                    size="sm"
                    className="cursor-pointer"
                    leftIcon={<Compass className="h-3.5 w-3.5" />}
                  >
                    Start Trip
                  </Button>
                ) : (
                  <Button
                    onClick={() => updateRequestStatus(activeClaimedRequest.id, "completed")}
                    variant="success"
                    size="sm"
                    className="cursor-pointer"
                    leftIcon={<CheckCircle className="h-3.5 w-3.5" />}
                  >
                    Mark Resolved
                  </Button>
                )}
              </div>
            </Card>
          </div>
        )}

        {/* Nearby open Requests feed */}
        <div className="space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-slate-100">
            <h3 className="text-md font-bold text-slate-900 tracking-tight font-display">
              Open Requests Nearby
            </h3>
            <button
              onClick={() => navigate("/nearby-requests")}
              className="text-xs text-indigo-600 hover:underline font-bold flex items-center gap-1 cursor-pointer"
            >
              Browse all <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {nearbyRequests.length === 0 ? (
            <div className="text-center py-10 bg-white border border-slate-100 rounded-2xl p-6">
              <CheckCircle className="h-10 w-10 text-emerald-500 mx-auto mb-2" />
              <h4 className="text-sm font-bold text-slate-800">No pending help beacons</h4>
              <p className="text-xs text-slate-500 mt-1">
                Everything resolved in your immediate grid! Good job, Heroes.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {nearbyRequests.map((req) => (
                <div
                  key={req.id}
                  onClick={() => navigate(`/request/${req.id}`)}
                  className="p-4 bg-white border border-slate-100 rounded-2xl hover:shadow-xs hover:border-slate-200 transition-all cursor-pointer flex justify-between items-center text-left"
                >
                  <div className="min-w-0 flex-1 pr-4">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="purple" className="text-[10px] capitalize">
                        {req.category.replace("_", " ")}
                      </Badge>
                      <Badge
                        variant={req.urgency === "critical" ? "danger" : "warning"}
                        className="text-[10px] capitalize"
                      >
                        {req.urgency}
                      </Badge>
                    </div>
                    <h4 className="text-xs font-bold text-slate-800 truncate">{req.title}</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 truncate">{req.address}</p>
                  </div>
                  <ChevronRight className="h-5 w-5 text-slate-400 shrink-0" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  // --- ADMIN DASHBOARD ---
  const renderAdminDashboard = () => {
    const totalUsers = 42;
    const totalRequests = requests.length;
    const pendingCount = requests.filter((r) => r.status === "pending").length;
    const resolvedCount = requests.filter((r) => r.status === "completed").length;

    return (
      <div className="space-y-6 text-left">
        {showDisasterModal && (
          <DisasterActivationModal onClose={() => setShowDisasterModal(false)} />
        )}

        {/* Global Admin Controls Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900 p-5 rounded-3xl text-white shadow-xl">
          <div>
            <h3 className="text-lg font-bold font-display flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-red-500" /> SentinelOS Command
            </h3>
            <p className="text-xs text-slate-400 mt-1">Platform-wide emergency overrides and monitoring.</p>
          </div>
          <Button
            variant="danger"
            onClick={() => setShowDisasterModal(true)}
            leftIcon={<AlertTriangle className="h-4 w-4" />}
            className="animate-pulse shadow-red-900 shadow-lg border border-red-500/50"
          >
            ACTIVATE DISASTER MODE
          </Button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-4 border border-slate-100">
            <Users className="h-6 w-6 text-indigo-600 mb-1" />
            <span className="text-xl font-bold text-slate-800 block">{totalUsers}</span>
            <span className="text-[10px] text-slate-400 uppercase font-bold">Total Enrolled Users</span>
          </Card>
          <Card className="p-4 border border-slate-100">
            <Compass className="h-6 w-6 text-indigo-600 mb-1" />
            <span className="text-xl font-bold text-slate-800 block">{totalRequests}</span>
            <span className="text-[10px] text-slate-400 uppercase font-bold">All Help Beacons</span>
          </Card>
          <Card className="p-4 border border-slate-100">
            <Clock className="h-6 w-6 text-amber-500 mb-1" />
            <span className="text-xl font-bold text-slate-800 block">{pendingCount}</span>
            <span className="text-[10px] text-slate-400 uppercase font-bold">Pending Triage</span>
          </Card>
          <Card className="p-4 border border-slate-100">
            <CheckCircle className="h-6 w-6 text-emerald-500 mb-1" />
            <span className="text-xl font-bold text-slate-800 block">{resolvedCount}</span>
            <span className="text-[10px] text-slate-400 uppercase font-bold">Resolved cases</span>
          </Card>
        </div>

        {/* Admin Widgets Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <PanicAlertsAdminWidget />
          <HeroVerificationWidget />
        </div>

        {/* Requests Administration Stream */}
        <div className="space-y-4">
          <h3 className="text-md font-bold text-slate-900 tracking-tight font-display border-b border-slate-100 pb-2">
            Active Requests Administration List
          </h3>

          <div className="bg-white border border-slate-100 rounded-3xl overflow-hidden">
            <table className="w-full text-xs text-left text-slate-500">
              <thead className="text-[10px] text-slate-400 uppercase bg-slate-50 font-bold border-b border-slate-100">
                <tr>
                  <th className="px-6 py-4">Title</th>
                  <th className="px-6 py-4">Category</th>
                  <th className="px-6 py-4">Urgency</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {requests.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 font-bold text-slate-800">{r.title}</td>
                    <td className="px-6 py-4 capitalize">{r.category.replace("_", " ")}</td>
                    <td className="px-6 py-4">
                      <Badge variant={r.urgency === "critical" ? "danger" : "warning"} className="text-[9px] capitalize">
                        {r.urgency}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 capitalize">{r.status.replace("_", " ")}</td>
                    <td className="px-6 py-4 text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => navigate(`/request/${r.id}`)}
                      >
                        Inspect
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4 text-left">
      <div>
        <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest block">Dashboard Overview</span>
        <h2 className="text-2xl font-black text-slate-900 font-display tracking-tight leading-tight">
          {role === "admin" && "Platform Administration Hub"}
          {role === "hero" && "Hero Response Console"}
          {role === "citizen" && "Citizen Control Dashboard"}
        </h2>
      </div>

      {role === "citizen" && renderCitizenDashboard()}
      {role === "hero" && renderHeroDashboard()}
      {role === "admin" && renderAdminDashboard()}

      <BadgeUnlockedModal badge={recentBadge} onClose={clearRecentBadge} />
    </div>
  );
};
