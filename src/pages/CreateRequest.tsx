import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../contexts/AppContext";
import { Button, Input, Card, Badge, Spinner, Modal } from "../components/ui/Kit";
import { VoiceSOSButton } from "../components/sos/VoiceSOSButton";
import { useOfflineSync } from "../hooks/useOfflineSync";
import { VoiceSOSResult } from "../types/advanced.types";
import { checkForDuplicateSOS, DuplicateCheckResult } from "../services/duplicateSOSService";
import { SOSDuplicatePrompt } from "../components/sos/SOSDuplicatePrompt";
import {
  Sparkles,
  MapPin,
  Image as ImageIcon,
  AlertTriangle,
  Heart,
  ChevronRight,
  ShieldAlert,
  Flame,
  CheckCircle,
  HelpCircle,
  X
} from "lucide-react";
import { motion } from "motion/react";
import { fadeInUp, scaleIn } from "../lib/animations";

export const CreateRequest: React.FC = () => {
  const { createRequest, userLocation, detectUserLocation, showToast, userDoc } = useApp();
  const navigate = useNavigate();
  const { isOffline, queueRequest } = useOfflineSync();

  // Form states
  const [description, setDescription] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<any>("other");
  const [urgency, setUrgency] = useState<"low" | "medium" | "high" | "critical">("low");
  const [address, setAddress] = useState("");
  const [latitude, setLatitude] = useState(28.6139);
  const [longitude, setLongitude] = useState(77.2090);
  const [imageURL, setImageURL] = useState<string | null>(null);
  
  // SOS toggle
  const [isSOS, setIsSOS] = useState(false);
  const [confirmSOSOpen, setConfirmSOSOpen] = useState(false);

  // AI analysis states
  const [aiLoading, setAiLoading] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [duplicateCheck, setDuplicateCheck] = useState<DuplicateCheckResult | null>(null);
  const debounceTimerRef = useRef<any>(null);

  // Auto-detect location on mount
  useEffect(() => {
    const initLocation = async () => {
      try {
        const coords = await detectUserLocation();
        setLatitude(coords.latitude);
        setLongitude(coords.longitude);
        setAddress(`Responders GPS coordinates: (${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)})`);
      } catch (err) {
        console.warn("Location permission withheld. Defaulting.", err);
      }
    };
    initLocation();
  }, []);

  // Debounced Gemini triage analyzer (1.5s after user stops typing)
  useEffect(() => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);

    if (description.trim().length < 15) {
      setAiAnalysis(null);
      return;
    }

    setAiLoading(true);

    debounceTimerRef.current = setTimeout(async () => {
      try {
        const response = await fetch("/api/analyze-request", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ description, image: imageURL })
        });
        const data = await response.json();

        if (response.ok) {
          setAiAnalysis(data);
          setTitle(data.summary || "Hyperlocal Assistance Beacon");
          setCategory(data.category || "other");
          setUrgency(data.urgency || "low");
          setIsSOS(data.isSOS || false);
          showToast("Gemini Triage completed!", "success");
        } else {
          throw new Error(data.error || "Analysis error");
        }
      } catch (err: any) {
        console.error("Gemini analyze trigger failed:", err);
        showToast("AI triage temporarily unavailable. Please select category manually.", "info");
      } finally {
        setAiLoading(false);
      }
    }, 1500);

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [description, imageURL]);

  // Image base64 encoder helper
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      showToast("Files must be smaller than 2MB.", "warning");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setImageURL(reader.result as string);
      showToast("Image attached securely.", "success");
    };
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setImageURL(null);
  };

  const triggerSOSWarn = () => {
    if (!isSOS) {
      setConfirmSOSOpen(true);
    } else {
      setIsSOS(false);
      setUrgency("low");
    }
  };

  const handleVoiceSOSComplete = (result: VoiceSOSResult) => {
    setDescription(result.description);
    setTitle(result.title);
    setCategory(result.category);
    setUrgency(result.severity);
    setIsSOS(result.isSOS);
    showToast("Voice SOS processed", "success");
  };

  const handlePublish = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!description.trim() || !title.trim()) {
      showToast("Title and Description fields are mandatory.", "warning");
      return;
    }

    if (!duplicateCheck || (duplicateCheck && !duplicateCheck.isDuplicate)) {
      setAiLoading(true);
      const dup = await checkForDuplicateSOS(latitude, longitude, description, category);
      setAiLoading(false);
      
      if (dup.isDuplicate) {
        setDuplicateCheck(dup);
        return;
      }
    }

    submitForm();
  };

  const submitForm = async () => {
    try {
      const finalUrgency = isSOS ? "critical" : urgency;
      
      if (isOffline) {
        queueRequest({
          title,
          description,
          category,
          urgency: finalUrgency,
          address: address || "Hyperlocal neighborhood",
          latitude,
          longitude,
          imageURL,
          aiAnalysis,
          createdBy: userDoc?.uid,
          createdByName: userDoc?.name
        });
        showToast("You are offline. Request queued for sync.", "info");
        navigate("/dashboard");
        return;
      }

      await createRequest(
        title,
        description,
        category,
        finalUrgency,
        address || "Hyperlocal neighborhood",
        latitude,
        longitude,
        imageURL,
        aiAnalysis
      );
      navigate("/dashboard");
    } catch (err: any) {
      console.error(err);
      showToast("Failed to publish help request.", "error");
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 text-left">
      <div>
        <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest block">Aid Network Portal</span>
        <h2 className="text-2xl font-black text-slate-900 font-display tracking-tight leading-none">
          Post Help Request
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main form card */}
        <Card className="col-span-1 lg:col-span-2 p-6 border border-slate-100 shadow-xl space-y-5">
          <form onSubmit={handlePublish} className="space-y-4">
            
            {/* Description Textarea */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-slate-700 flex justify-between items-center relative z-10">
                <span>Describe your request</span>
                <div className="flex items-center gap-3">
                  {aiLoading && (
                    <span className="text-xs text-blue-600 font-medium flex items-center gap-1.5">
                      <Spinner size="sm" /> Analyzing...
                    </span>
                  )}
                  <VoiceSOSButton onVoiceSOSComplete={handleVoiceSOSComplete} />
                </div>
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Type your scenario here (e.g., Medicine pickup, accident rescue, road hazard, elder support...)"
                maxLength={500}
                className="w-full h-36 p-4 border border-slate-200 rounded-2xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 text-sm resize-none transition-all"
                required
              />
              <span className="text-[10px] font-bold text-slate-400 self-end">
                {description.length}/500 chars
              </span>
            </div>

            {/* AI Prompt Reveal Analysis Block */}
            {aiAnalysis && (
              <motion.div
                variants={fadeInUp}
                initial="initial"
                animate="animate"
                className="p-4 bg-linear-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-2xl"
              >
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="h-4.5 w-4.5 text-blue-600 animate-pulse" />
                  <span className="text-[10px] font-bold text-blue-800 uppercase tracking-wider">AI Sandbox Diagnosis</span>
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Suggested Category</span>
                    <Badge variant="purple" className="mt-1 capitalize">
                      {category?.replace("_", " ")}
                    </Badge>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Urgency Class</span>
                    <Badge variant={urgency === "critical" ? "danger" : "warning"} className="mt-1 capitalize">
                      {urgency} ({aiAnalysis.urgencyScore || 0}%)
                    </Badge>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Editable Title populated by AI */}
            <Input
              label="Request Title (populates from description)"
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Provide a clear, brief headline"
              required
            />

            {/* Geolocation Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Physical Address / Coordinates"
                id="address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Detecting coordinates..."
                leftIcon={<MapPin className="h-4 w-4" />}
                required
              />
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Accuracy Lock
                </label>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full text-center"
                  onClick={async () => {
                    const c = await detectUserLocation();
                    setLatitude(c.latitude);
                    setLongitude(c.longitude);
                    setAddress(`Verified coordinates: (${c.latitude.toFixed(4)}, ${c.longitude.toFixed(4)})`);
                    showToast("GPS verification secured!", "success");
                  }}
                  leftIcon={<CheckCircle className="h-4 w-4 text-emerald-500" />}
                >
                  Verify GPS coordinates
                </Button>
              </div>
            </div>

            {/* Drag & Drop Base64 Photo Attach */}
            <div>
              <span className="block text-sm font-semibold text-slate-700 mb-2">
                Attach Image
              </span>
              {!imageURL ? (
                <label className="border-2 border-dashed border-slate-200 rounded-2xl py-6 px-4 flex flex-col items-center justify-center cursor-pointer hover:border-blue-400 transition-colors">
                  <ImageIcon className="h-8 w-8 text-slate-400 mb-2" />
                  <span className="text-xs font-bold text-slate-600">Select file / photo</span>
                  <span className="text-[10px] text-slate-400 mt-0.5">JPG, PNG, WEBP (max 2MB)</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="relative rounded-2xl overflow-hidden border border-slate-100 max-w-xs">
                  <img src={imageURL} alt="Attachment Preview" className="h-40 w-full object-cover" />
                  <button
                    type="button"
                    onClick={removeImage}
                    className="absolute top-2.5 right-2.5 p-1 bg-slate-900/60 rounded-full text-white hover:bg-slate-900"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Actions Panel */}
            <div className="pt-4 border-t border-slate-50 flex justify-between items-center gap-4">
              <Button
                type="button"
                variant="ghost"
                onClick={() => navigate("/dashboard")}
              >
                Cancel
              </Button>
              <Button type="submit" rightIcon={<ChevronRight className="h-4.5 w-4.5" />}>
                Publish Beacon
              </Button>
            </div>

          </form>
        </Card>

        {/* Side rules and SOS Toggle */}
        <div className="space-y-4">
          
          {/* SOS Beacon Lock */}
          <Card className="p-5 border border-red-100 bg-red-50/20 text-left space-y-3">
            <div className="flex items-center gap-2.5">
              <Flame className="h-6 w-6 text-red-500 animate-pulse shrink-0" />
              <h3 className="text-sm font-bold text-red-800 font-display">SOS Emergency Trigger</h3>
            </div>
            <p className="text-xs text-red-700/80 leading-relaxed">
              Activate critical mode to bypass standard queues. All nearby heroes will receive high priority alerts. Only use for genuine health & life concerns.
            </p>
            <div className="pt-2 flex items-center justify-between">
              <span className="text-xs font-extrabold text-red-800">Trigger Alert</span>
              <button
                type="button"
                onClick={triggerSOSWarn}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  isSOS ? "bg-red-600" : "bg-slate-200"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                    isSOS ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          </Card>

          {/* Quick instructions card */}
          <Card className="p-5 border border-slate-100 text-left space-y-3">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldAlert className="h-4.5 w-4.5 text-blue-600" /> Posting Guidelines
            </h4>
            <ul className="text-xs text-slate-500 space-y-2 leading-relaxed font-medium list-disc pl-4">
              <li>Keep details explicit (e.g. mention the blood group or medicine brand clearly).</li>
              <li>Toggle GPS permissions to lock your precise assistance coordinates.</li>
              <li>A nearby hero will match with you and initiate a chat channel.</li>
            </ul>
          </Card>

        </div>

      </div>

      {/* SOS confirmation Modal */}
      <Modal isOpen={confirmSOSOpen} onClose={() => setConfirmSOSOpen(false)} title="Confirm Critical SOS Alert">
        <div className="space-y-4 text-left">
          <div className="p-4 bg-red-50 rounded-2xl border border-red-100 flex gap-3 text-red-800 text-xs font-semibold">
            <AlertTriangle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Severe physical danger or medical risk ONLY.</p>
              <p className="font-normal mt-1 text-red-700 leading-relaxed">
                By enabling SOS mode, you confirm that this request represents a critical, real-time crisis involving active threat to life, safety, or health. Misuse will suspend account access.
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmSOSOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={() => {
                setIsSOS(true);
                setUrgency("critical");
                setConfirmSOSOpen(false);
                showToast("SOS Mode Armed!", "warning");
              }}
            >
              Enable SOS Mode
            </Button>
          </div>
        </div>
      </Modal>

      {duplicateCheck && duplicateCheck.isDuplicate && (
        <SOSDuplicatePrompt
          existingRequest={duplicateCheck.existingRequest}
          similarityScore={duplicateCheck.similarityScore}
          onJoinExisting={(reqId) => navigate(`/request/${reqId}`)}
          onCreateNew={() => {
            setDuplicateCheck(null);
            submitForm();
          }}
          onDismiss={() => setDuplicateCheck(null)}
        />
      )}
    </div>
  );
};
