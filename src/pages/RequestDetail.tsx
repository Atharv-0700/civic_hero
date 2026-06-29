import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useApp } from "../contexts/AppContext";
import { calculateDistance } from "../utils/distance";
import { Button, Card, Badge, Avatar, Modal, Spinner } from "../components/ui/Kit";
import { FirstAidCard } from "../components/sos/FirstAidCard";
import { ResourceRecommendationCard } from "../components/resources/ResourceRecommendationCard";
import { SafetyAnalysisCard } from "../components/hero/SafetyAnalysisCard";
import { SafeRouteOverlay } from "../components/map/SafeRouteOverlay";
import {
  MapPin,
  Heart,
  Clock,
  Compass,
  CheckCircle,
  MessageSquare,
  AlertTriangle,
  User,
  Star,
  Zap,
  ArrowLeft,
  Calendar,
  XCircle,
  Award
} from "lucide-react";
import { motion } from "motion/react";
import { fadeInUp, scaleIn } from "../lib/animations";

export const RequestDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const {
    userDoc,
    requests,
    acceptRequest,
    updateRequestStatus,
    deleteRequest,
    addReview,
    userLocation,
    showToast
  } = useApp();

  // Review states
  const [reviewOpen, setReviewOpen] = useState(false);
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState("");
  const [reviewLoading, setReviewLoading] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);

  // Loading indicator
  const [accepting, setAccepting] = useState(false);

  // Find request
  const req = requests.find((r) => r.id === id);

  if (!req) {
    return (
      <div className="text-center py-20 bg-white border border-slate-100 rounded-3xl p-6">
        <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-slate-800">Help beacon not found</h3>
        <p className="text-xs text-slate-500 mt-1 mb-4">
          This request might have been cancelled or deleted.
        </p>
        <Button onClick={() => navigate("/dashboard")}>Go to Dashboard</Button>
      </div>
    );
  }

  if (!userDoc) return null;

  const isOwner = req.createdBy === userDoc.uid;
  const isHero = userDoc.role === "hero";
  const isAssignedHero = req.assignedHero === userDoc.uid;
  const isAssignedOrOwner = isOwner || isAssignedHero;

  // Calculate distance
  const heroLat = userLocation?.latitude || userDoc.latitude || 28.6139;
  const heroLon = userLocation?.longitude || userDoc.longitude || 77.2090;
  const distance = calculateDistance(heroLat, heroLon, req.latitude, req.longitude);

  // Format date helper
  const dateStr = req.createdAt?.seconds 
    ? new Date(req.createdAt.seconds * 1000).toLocaleString()
    : "Just now";

  const handleAccept = async () => {
    setAccepting(true);
    try {
      await acceptRequest(req.id);
      
      // Determine Chat ID to route
      const smallerUid = userDoc.uid < req.createdBy ? userDoc.uid : req.createdBy;
      const largerUid = userDoc.uid > req.createdBy ? userDoc.uid : req.createdBy;
      const chatId = `${smallerUid}_${largerUid}_${req.id}`;
      
      showToast("Redirecting to coordinator chat...", "success");
      navigate(`/chat/${chatId}`);
    } catch (err: any) {
      console.error(err);
      showToast(err.message || "Failed to accept request.", "error");
    } finally {
      setAccepting(false);
    }
  };

  const handleStatusChange = async (newStatus: "in_progress" | "completed" | "cancelled") => {
    try {
      await updateRequestStatus(req.id, newStatus);
      if (newStatus === "completed") {
        if (isOwner && req.assignedHero) {
          // If citizen manually marks complete, let them review
          setReviewOpen(true);
        } else {
          showToast("Request marked as completed.", "success");
        }
      } else {
        showToast(`Request marked as ${newStatus.replace("_", " ")}.`, "success");
      }
    } catch (err) {
      console.error(err);
      showToast("Status update failed.", "error");
    }
  };

  const handleCancel = () => {
    setConfirmCancelOpen(true);
  };

  const executeCancellation = async () => {
    try {
      await deleteRequest(req.id);
      setConfirmCancelOpen(false);
      showToast("Request cancelled successfully.", "info");
      navigate("/dashboard");
    } catch (err) {
      console.error(err);
      showToast("Cancellation failed.", "error");
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewLoading(true);
    try {
      await addReview(req.id, rating, comment);
      setReviewOpen(false);
      showToast("Review submitted successfully!", "success");
      navigate("/dashboard");
    } catch (err) {
      console.error(err);
      showToast("Failed to submit feedback.", "error");
    } finally {
      setReviewLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 text-left">
      {/* Back nav button */}
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" /> Back to listings
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main Details block */}
        <div className="col-span-1 lg:col-span-2 space-y-5">
          <Card className="p-6 border border-slate-100 shadow-xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-50">
              <div className="flex gap-2">
                <Badge variant="purple" className="capitalize">
                  {req.category.replace("_", " ")}
                </Badge>
                <Badge
                  variant={
                    req.urgency === "critical"
                      ? "danger"
                      : req.urgency === "high"
                      ? "warning"
                      : "primary"
                  }
                  className="capitalize font-extrabold"
                >
                  {req.urgency} Urgency
                </Badge>
              </div>

              <div className="text-xs text-slate-400 font-bold flex items-center gap-1.5">
                <Calendar className="h-4 w-4" />
                {dateStr}
              </div>
            </div>

            {/* Title / Description */}
            <div className="space-y-2">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 font-display tracking-tight leading-tight">
                {req.title}
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line font-medium pt-2">
                {req.description}
              </p>
            </div>

            {/* Image attachment if any */}
            {req.imageURL && (
              <div className="rounded-3xl overflow-hidden border border-slate-100 shadow-sm mt-4">
                <img src={req.imageURL} alt="Request attach" className="w-full h-auto max-h-96 object-cover" />
              </div>
            )}

            {/* AI Sandbox breakdown details if analyzed */}
            {req.aiAnalysis && (
              <div className="p-4 bg-blue-50/50 rounded-2xl border border-blue-100/50 mt-4 text-xs space-y-3">
                <div className="flex items-center gap-1.5">
                  <Zap className="h-4.5 w-4.5 text-blue-600 animate-pulse" />
                  <span className="font-bold text-blue-900 uppercase">Gemini Smart Diagnostics</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-slate-600 leading-relaxed font-semibold">
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block">Summary Capsule</span>
                    <p className="text-slate-800">{req.aiAnalysis.summary}</p>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block">Suggested Responders Profile</span>
                    <p className="text-slate-800">{req.aiAnalysis.suggestedHelperType}</p>
                  </div>
                </div>
              </div>
            )}

            {/* AI First Aid */}
            <FirstAidCard
              requestId={req.id}
              title={req.title}
              description={req.description}
              category={req.category}
              urgency={req.urgency}
              className="mt-4"
            />

            {/* AI Resource Recommendation */}
            <ResourceRecommendationCard
              requestId={req.id}
              title={req.title}
              description={req.description}
              category={req.category}
              urgency={req.urgency}
              address={req.address}
              className="mt-4"
            />

            {/* Status Timeline */}
            <div className="pt-4 mt-6 border-t border-slate-50 space-y-3">
              <h3 className="text-sm font-bold text-slate-800 font-display">Resolution Timeline</h3>
              
              <div className="flex justify-between text-xs font-semibold text-slate-500 relative">
                <div className="flex flex-col items-center gap-1 relative z-10">
                  <div className={`h-8 w-8 rounded-full flex items-center justify-center font-bold ${
                    req.status === "pending" ? "bg-blue-600 text-white shadow-md shadow-blue-200" : "bg-emerald-50 text-emerald-600 border border-emerald-200"
                  }`}>
                    1
                  </div>
                  <span>Published</span>
                </div>

                <div className="flex flex-col items-center gap-1 relative z-10">
                  <div className={`h-8 w-8 rounded-full flex items-center justify-center font-bold ${
                    req.status === "accepted" ? "bg-blue-600 text-white shadow-md shadow-blue-200" : req.status === "in_progress" || req.status === "completed" ? "bg-emerald-50 text-emerald-600 border" : "bg-slate-100 text-slate-400"
                  }`}>
                    2
                  </div>
                  <span>Claimed</span>
                </div>

                <div className="flex flex-col items-center gap-1 relative z-10">
                  <div className={`h-8 w-8 rounded-full flex items-center justify-center font-bold ${
                    req.status === "in_progress" ? "bg-blue-600 text-white shadow-md" : req.status === "completed" ? "bg-emerald-50 text-emerald-600 border" : "bg-slate-100 text-slate-400"
                  }`}>
                    3
                  </div>
                  <span>In Route</span>
                </div>

                <div className="flex flex-col items-center gap-1 relative z-10">
                  <div className={`h-8 w-8 rounded-full flex items-center justify-center font-bold ${
                    req.status === "completed" ? "bg-emerald-50 text-emerald-600 border border-emerald-200" : "bg-slate-100 text-slate-400"
                  }`}>
                    4
                  </div>
                  <span>Resolved</span>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Sidebar Actions & Profiles */}
        <div className="space-y-4">
          
          {/* Creator Profile */}
          <Card className="p-5 border border-slate-100 text-center space-y-3">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Beacon Originator</span>
            <Avatar src={req.createdByPhoto || ""} name={req.createdByName || "Citizen"} size="lg" className="mx-auto" />
            <div>
              <h4 className="text-sm font-bold text-slate-800 leading-none">{req.createdByName || "Citizen"}</h4>
              <span className="text-[10px] text-slate-400 font-semibold block mt-1">Verified Member</span>
            </div>

            <div className="pt-3 border-t border-slate-50 flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>Proximity:</span>
              <span className="font-bold text-slate-800 flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-blue-600" /> {distance} km away
              </span>
            </div>
          </Card>

          {/* Action Center Card */}
          <Card className="p-5 border border-slate-100 space-y-4 text-center">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider pb-2 border-b border-slate-50">
              Assistance Action Desk
            </h4>

            {/* HERO ACTION CONTROLS */}
            {isHero && req.status === "pending" && (
              <div className="space-y-4">
                <SafetyAnalysisCard
                  requestId={req.id}
                  requestLatitude={req.latitude}
                  requestLongitude={req.longitude}
                  requestCategory={req.category}
                  requestUrgency={req.urgency}
                  requestCreatedAt={req.createdAt}
                />
                <Button
                  onClick={handleAccept}
                  className="w-full text-center"
                  isLoading={accepting}
                  leftIcon={<Compass className="h-4.5 w-4.5" />}
                >
                  Accept Mutual Aid Claim
                </Button>
              </div>
            )}

            {/* ACTIVE CORRESPONDENTS ACTIONS */}
            {req.status !== "pending" && (isOwner || isAssignedHero) && (
              <div className="space-y-4">
                {isHero && (req.status === "accepted" || req.status === "in_progress") && (
                  <SafeRouteOverlay
                    map={null}
                    origin={{ lat: heroLat, lng: heroLon }}
                    destination={{ lat: req.latitude, lng: req.longitude }}
                  />
                )}
                
                {isAssignedOrOwner && (
                  <div className="space-y-2.5">
                    {/* Chat shortcut */}
                    <Button
                      onClick={() => {
                        const smallerUid = userDoc.uid < req.createdBy ? userDoc.uid : req.createdBy;
                        const largerUid = userDoc.uid > req.createdBy ? userDoc.uid : req.createdBy;
                        const chatId = `${smallerUid}_${largerUid}_${req.id}`;
                        navigate(`/chat/${chatId}`);
                      }}
                      variant="accent"
                      className="w-full"
                      leftIcon={<MessageSquare className="h-4.5 w-4.5" />}
                    >
                      Coordinate Chat Channel
                    </Button>

                    {/* Responders state transitions */}
                    {isAssignedHero && req.status === "accepted" && (
                      <Button
                        onClick={() => handleStatusChange("in_progress")}
                        variant="primary"
                        className="w-full"
                      >
                        Set: Commencing Transit
                      </Button>
                    )}

                    {isAssignedHero && req.status === "in_progress" && (
                      <Button
                        onClick={() => handleStatusChange("completed")}
                        variant="success"
                        className="w-full"
                      >
                        Set: Claim Resolved
                      </Button>
                    )}

                    {/* Citizen completes when Hero resolved */}
                    {isOwner && req.status !== "completed" && (
                      <Button
                        onClick={() => handleStatusChange("completed")}
                        variant="success"
                        className="w-full"
                        leftIcon={<CheckCircle className="h-4.5 w-4.5" />}
                      >
                        Confirm Resolution
                      </Button>
                    )}

                    {isOwner && req.status === "completed" && req.assignedHero && (
                      <Button
                        onClick={() => setReviewOpen(true)}
                        variant="outline"
                        className="w-full border-blue-200 text-blue-700 hover:bg-blue-50"
                        leftIcon={<Star className="h-4.5 w-4.5 text-blue-600" />}
                      >
                        Submit Feedback Review
                      </Button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* CITIZEN CANCELS PENDING CASES */}
            {isOwner && req.status === "pending" && (
              <Button
                onClick={handleCancel}
                variant="danger"
                className="w-full"
                leftIcon={<XCircle className="h-4.5 w-4.5" />}
              >
                Cancel Help Beacon
              </Button>
            )}

            {/* PENDING HERO CLASSIFICATIONS */}
            {!isOwner && !isHero && (
              <p className="text-xs text-slate-400 font-semibold leading-relaxed">
                Matched helpers can inspect this case. Verify authorization profiles.
              </p>
            )}
          </Card>

        </div>

      </div>

      {/* --- RATING & FEEDBACK MODAL --- */}
      <Modal isOpen={reviewOpen} onClose={() => setReviewOpen(false)} title="Honor our community Hero">
        <form onSubmit={submitReview} className="space-y-4 text-left">
          <div className="text-center py-2 bg-slate-50 rounded-2xl border border-slate-100 mb-2">
            <Award className="h-8 w-8 text-violet-600 mx-auto mb-1 animate-bounce" />
            <h4 className="text-xs font-bold text-slate-800">Earn Hero Trust Points!</h4>
            <p className="text-[10px] text-slate-400 max-w-[240px] mx-auto">
              Your feedback establishes trust parameters and grants gamification shields to helpers.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">
              Assess Trust Score
            </label>
            <div className="flex gap-2 justify-center">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-1.5 hover:scale-110 transition-transform cursor-pointer"
                >
                  <Star
                    className={`h-7 w-7 ${
                      star <= rating ? "text-amber-500 fill-amber-500" : "text-slate-200"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
              Review Comment
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="E.g., Thank you so much! Ronald picked up my medicine from the hospital in high rains. Extremely kind."
              className="w-full h-24 p-3 border border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 text-xs focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 resize-none transition-all"
              required
            />
          </div>

          <div className="pt-2 flex justify-end gap-3 border-t border-slate-50">
            <Button type="button" variant="ghost" size="sm" onClick={() => setReviewOpen(false)}>
              Skip
            </Button>
            <Button type="submit" size="sm" isLoading={reviewLoading}>
              Submit Evaluation
            </Button>
          </div>
        </form>
      </Modal>

      {/* Cancellation confirmation Modal */}
      <Modal isOpen={confirmCancelOpen} onClose={() => setConfirmCancelOpen(false)} title="Cancel Help Request">
        <div className="space-y-4 text-left">
          <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 flex gap-3 text-amber-800 text-xs font-semibold">
            <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Are you sure you want to remove this help request?</p>
              <p className="font-normal mt-1 text-amber-700 leading-relaxed">
                This action is permanent and will withdraw your request beacon from active responders and map indexes.
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmCancelOpen(false)}>
              Keep Request
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={executeCancellation}
            >
              Cancel Request Permanent
            </Button>
          </div>
        </div>
      </Modal>

    </div>
  );
};
