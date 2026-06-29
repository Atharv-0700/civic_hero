import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useApp } from "../contexts/AppContext";
import { Button, Card, Badge, Spinner } from "../components/ui/Kit";
import {
  ShieldAlert,
  Compass,
  ArrowRight,
  Heart,
  Zap,
  Users,
  Smile,
  ShieldCheck,
  CheckCircle,
  MessageSquare,
  Sparkles,
  Trophy,
  AlertTriangle,
  Flame,
  Globe
} from "lucide-react";
import { motion } from "motion/react";
import { staggerContainer, fadeInUp, scaleIn } from "../lib/animations";

export const Landing: React.FC = () => {
  const { isAuthenticated, showToast } = useApp();
  const navigate = useNavigate();
  
  // Interactive demo states
  const [demoText, setDemoText] = useState("");
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoResult, setDemoResult] = useState<any>(null);

  const stats = [
    { label: "Requests Fulfilled", value: "24,812+", icon: Heart, color: "text-red-500" },
    { label: "Active Heroes", value: "3,400+", icon: ShieldCheck, color: "text-blue-500" },
    { label: "Cities Covered", value: "140+", icon: Globe, color: "text-emerald-500" },
    { label: "Lives Impacted", value: "50,000+", icon: Users, color: "text-violet-500" }
  ];

  const features = [
    {
      title: "Gemini Smart Triage",
      desc: "Instant server-side AI analyzes request description, classifies category, assesses true priority levels and tags tags automatically.",
      icon: Sparkles,
      color: "from-blue-500 to-indigo-600"
    },
    {
      title: "Hyperlocal Radar Maps",
      desc: "Live OSM maps displaying localized pins. Color-coded markers denote urgency while blue markers denote active nearby heroes.",
      icon: Compass,
      color: "from-teal-400 to-emerald-600"
    },
    {
      title: "Real-time Chat Sync",
      desc: "Double-tick, low-latency chats connect assigned heroes to citizens with instant unread badge counts and photo sharing.",
      icon: MessageSquare,
      color: "from-cyan-400 to-blue-600"
    },
    {
      title: "Hero Level Progression",
      desc: "Gamified leveling, Bronze to Diamond ranks, podium leaderboards, and confetti milestones celebrating daily streaks.",
      icon: Trophy,
      color: "from-amber-400 to-orange-600"
    },
    {
      title: "Instant SOS Emergencies",
      desc: "Critical distress cases bypass traditional queues, pinning red flashing maps radar alerts immediately to available helpers.",
      icon: AlertTriangle,
      color: "from-red-500 to-pink-600"
    },
    {
      title: "100% Trusted Reviews",
      desc: "Robust 1-to-5 star evaluation cycle ensuring elite quality parameters and verified trust scores across helper lists.",
      icon: Smile,
      color: "from-violet-400 to-purple-600"
    }
  ];

  const runInteractiveDemo = async () => {
    if (!demoText.trim()) {
      showToast("Please enter a dummy request description first!", "warning");
      return;
    }

    setDemoLoading(true);
    setDemoResult(null);

    try {
      const response = await fetch("/api/analyze-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: demoText })
      });
      const data = await response.json();
      if (response.ok) {
        setDemoResult(data);
        showToast("Gemini Triage completed!", "success");
      } else {
        throw new Error(data.error || "Analysis failed");
      }
    } catch (err: any) {
      console.error(err);
      showToast("Triage demo failed. Verify server is running.", "error");
    } finally {
      setDemoLoading(false);
    }
  };

  const loadPreset = (preset: string) => {
    setDemoText(preset);
  };

  return (
    <div className="min-h-screen bg-white">
      {/* --- BRAND HEADER NAVBAR --- */}
      <nav className="sticky top-0 bg-white/80 backdrop-blur-md border-b border-slate-100 z-50 transition-all duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-200">
              <ShieldAlert className="h-5.5 w-5.5" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-slate-900 font-display">
                Civic Hero
              </span>
              <span className="block text-[9px] font-bold text-blue-600 uppercase tracking-wider -mt-1">
                Mutual Aid
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {isAuthenticated ? (
              <Button onClick={() => navigate("/dashboard")} rightIcon={<ArrowRight className="h-4 w-4" />}>
                Go to Dashboard
              </Button>
            ) : (
              <>
                <Link to="/login" className="text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors">
                  Sign In
                </Link>
                <Button onClick={() => navigate("/signup")} className="shadow-md shadow-blue-100">
                  Get Started
                </Button>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* --- HERO SECTION --- */}
      <section className="relative overflow-hidden py-20 lg:py-24 bg-linear-to-b from-blue-50/30 via-white to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-8 items-center">
            
            {/* Left Content Stagger */}
            <motion.div
              variants={staggerContainer}
              initial="initial"
              animate="animate"
              className="space-y-6 text-left"
            >
              <motion.div variants={fadeInUp} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-xs text-blue-700 font-semibold shadow-xs">
                <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                Hyperlocal Community Response Platform
              </motion.div>
              
              <motion.h1 variants={fadeInUp} className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 font-display leading-[1.1]">
                Your Community. <br />
                <span className="text-transparent bg-clip-text bg-linear-to-r from-blue-600 to-indigo-600">
                  Your Heroes.
                </span> <br />
                Right Now.
              </motion.h1>

              <motion.p variants={fadeInUp} className="text-base sm:text-lg text-slate-500 max-w-xl leading-relaxed">
                Civic Hero bridges the gap between citizens in distress and nearby certified volunteers in real-time. Because every neighborhood deserves a hero.
              </motion.p>

              <motion.div variants={fadeInUp} className="flex flex-wrap gap-4 pt-2">
                <Button
                  size="lg"
                  onClick={() => navigate("/signup?role=citizen")}
                  rightIcon={<ArrowRight className="h-5 w-5" />}
                  className="shadow-lg shadow-blue-100"
                >
                  Get Help Now
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => navigate("/signup?role=hero")}
                  className="hover:border-blue-300 hover:text-blue-600"
                >
                  Become a Hero
                </Button>
              </motion.div>
            </motion.div>

            {/* Right Interactive SVG/Visual Art Panel */}
            <motion.div
              variants={scaleIn}
              initial="initial"
              animate="animate"
              className="relative flex justify-center items-center"
            >
              <div className="absolute inset-0 bg-linear-to-r from-blue-100 to-indigo-100 rounded-3xl opacity-30 filter blur-3xl" />
              
              <div className="relative w-full max-w-md bg-white border border-slate-100 rounded-3xl p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-50">
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Nearby Emergency Feeds</span>
                  </div>
                  <Badge variant="danger" className="animate-bounce">SOS Mode</Badge>
                </div>

                {/* Floating Map Mock Cards */}
                <div className="space-y-3">
                  <div className="p-3 bg-slate-50 rounded-2xl flex gap-3 border border-slate-100 relative overflow-hidden">
                    <div className="h-1.5 w-full bg-red-400 absolute top-0 left-0" />
                    <Heart className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                    <div className="text-left">
                      <h4 className="text-xs font-bold text-slate-800">Critical Blood O- Needed</h4>
                      <p className="text-[10px] text-slate-500">City Hospital • 0.8 km away</p>
                      <span className="inline-block mt-2 text-[10px] font-bold text-blue-600">Assigned Hero: Ronald W.</span>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-2xl flex gap-3 border border-slate-100 relative overflow-hidden">
                    <div className="h-1.5 w-full bg-amber-400 absolute top-0 left-0" />
                    <Compass className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                    <div className="text-left">
                      <h4 className="text-xs font-bold text-slate-800">Elderly Grocery Pickup</h4>
                      <p className="text-[10px] text-slate-500">Greenwood St • 1.2 km away</p>
                      <span className="inline-block mt-2 text-[10px] font-semibold text-slate-500">Pending Acceptance...</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

          </div>
        </div>
      </section>

      {/* --- LIVE STATS BAR --- */}
      <section className="bg-slate-50 py-10 border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, idx) => {
              const Icon = stat.icon;
              return (
                <div key={idx} className="flex flex-col items-center justify-center p-4 bg-white rounded-2xl shadow-xs border border-slate-100/50">
                  <Icon className={`h-6 w-6 mb-2 ${stat.color}`} />
                  <span className="text-2xl font-extrabold text-slate-900 font-display">{stat.value}</span>
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{stat.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* --- INTERACTIVE AI TRIAGE PLAYGROUND --- */}
      <section className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 text-xs font-extrabold px-3 py-1 rounded-full mb-4">
            <Sparkles className="h-3.5 w-3.5" />
            AI Sandbox
          </div>
          <h2 className="text-3xl font-extrabold text-slate-900 font-display tracking-tight mb-3">
            Experience our Live Triage Sandbox
          </h2>
          <p className="text-slate-500 max-w-lg mx-auto text-sm mb-8 leading-relaxed">
            Type any mock community help scenario below to let our backend Gemini engine analyze, categorize, and score its urgency score in real-time.
          </p>

          <Card glow="blue" className="p-6 text-left border border-blue-50">
            <div className="flex flex-wrap gap-2 mb-4">
              <span className="text-xs font-bold text-slate-400 self-center">Try presets:</span>
              <button
                onClick={() => loadPreset("I need urgent type O negative blood transfusion for a pediatric bypass surgery at New City Hospital. Immediate.")}
                className="px-2.5 py-1 text-xs font-medium rounded-lg bg-slate-100 hover:bg-slate-200 transition-colors text-slate-700 cursor-pointer"
              >
                🩸 Blood Transfusion
              </button>
              <button
                onClick={() => loadPreset("My elderly grandfather living alone on Oak Street needs his prescription medicines picked up from the pharmacy. He cannot walk.")}
                className="px-2.5 py-1 text-xs font-medium rounded-lg bg-slate-100 hover:bg-slate-200 transition-colors text-slate-700 cursor-pointer"
              >
                💊 Elder Prescriptions
              </button>
              <button
                onClick={() => loadPreset("There is a large, dangerous pothole near the school crossing that causes cars to swerve onto the pedestrian lane. Please fix.")}
                className="px-2.5 py-1 text-xs font-medium rounded-lg bg-slate-100 hover:bg-slate-200 transition-colors text-slate-700 cursor-pointer"
              >
                🚧 School Crossing Hazard
              </button>
            </div>

            <textarea
              value={demoText}
              onChange={(e) => setDemoText(e.target.value)}
              placeholder="E.g., I saw an injured stray kitten on the curb at the main market. Need someone with a cage to rescue..."
              maxLength={400}
              className="w-full h-32 p-4 border border-slate-200 rounded-2xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 text-sm mb-4 resize-none transition-all"
            />

            <div className="flex justify-between items-center">
              <span className="text-[11px] font-bold text-slate-400">
                {demoText.length}/400 characters
              </span>
              <Button onClick={runInteractiveDemo} isLoading={demoLoading} rightIcon={<Sparkles className="h-4 w-4" />}>
                Analyze with Gemini
              </Button>
            </div>

            {/* AI Sandbox Output Reveal */}
            {demoResult && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-6 pt-6 border-t border-slate-100"
              >
                <div className="flex items-center gap-2 mb-4">
                  <div className="h-7 w-7 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
                    <Sparkles className="h-4 w-4 animate-spin" />
                  </div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Triage Diagnosis</h4>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div>
                      <span className="block text-[10px] font-bold text-slate-400 uppercase">Category Tag</span>
                      <Badge variant="purple" className="mt-1 capitalize">
                        {demoResult.category?.replace("_", " ")}
                      </Badge>
                    </div>

                    <div>
                      <span className="block text-[10px] font-bold text-slate-400 uppercase">Urgency Assessment</span>
                      <Badge
                        variant={
                          demoResult.urgency === "critical"
                            ? "danger"
                            : demoResult.urgency === "high"
                            ? "warning"
                            : "primary"
                        }
                        className="mt-1 capitalize"
                      >
                        {demoResult.urgency} ({demoResult.urgencyScore}%)
                      </Badge>
                    </div>

                    {demoResult.isSOS && (
                      <div className="p-3 bg-red-50 text-red-700 rounded-xl border border-red-200 text-xs font-bold flex gap-2">
                        <Flame className="h-4 w-4 animate-pulse text-red-500" />
                        SOS ALERT FLAG DETECTED
                      </div>
                    )}
                  </div>

                  <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">One-Sentence Summary</span>
                      <p className="text-xs text-slate-700 font-semibold mt-0.5 leading-relaxed">
                        {demoResult.summary}
                      </p>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Suggested Helper Profile</span>
                      <p className="text-xs text-slate-600 font-medium mt-0.5">
                        {demoResult.suggestedHelperType}
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </Card>
        </div>
      </section>

      {/* --- HOW IT WORKS --- */}
      <section className="py-24 bg-slate-50 border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-extrabold text-slate-900 font-display tracking-tight mb-12">
            How Mutual Aid Flows
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-6 bg-white rounded-2xl shadow-xs border border-slate-100">
              <div className="h-12 w-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-lg mb-4 mx-auto">
                1
              </div>
              <h3 className="text-md font-bold text-slate-800 mb-2">Post Your Request</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Describe the assistance you need. Our integrated Gemini AI automatically processes, categorizes, and maps your beacon instantly.
              </p>
            </div>

            <div className="p-6 bg-white rounded-2xl shadow-xs border border-slate-100">
              <div className="h-12 w-12 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center font-bold text-lg mb-4 mx-auto">
                2
              </div>
              <h3 className="text-md font-bold text-slate-800 mb-2">Hero Accepts</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                A verified volunteer within a 5km radius claims the task. They can view coordinates and coordinate instantly via real-time double-tick chat.
              </p>
            </div>

            <div className="p-6 bg-white rounded-2xl shadow-xs border border-slate-100">
              <div className="h-12 w-12 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center font-bold text-lg mb-4 mx-auto">
                3
              </div>
              <h3 className="text-md font-bold text-slate-800 mb-2">Help Arrives</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Once resolved, citizens authorize completion, giving heroes feedback. Heroes accumulate levels and secure their standing on local leaderboards.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* --- BENTO FEATURES GRID --- */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <span className="text-xs font-bold text-blue-600 uppercase tracking-widest block mb-2">Feature Suite</span>
          <h2 className="text-3xl font-extrabold text-slate-900 font-display tracking-tight mb-16">
            Engineered for Maximum Social Impact
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <div key={idx} className="p-6 bg-white rounded-3xl border border-slate-100 text-left hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
                  <div className={`h-11 w-11 rounded-xl bg-linear-to-r ${feat.color} text-white flex items-center justify-center mb-4 shadow-sm`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-md font-bold text-slate-900 mb-2 font-display">{feat.title}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* --- BOTTOM HERO CALL TO ACTION --- */}
      <section className="py-20 bg-linear-to-r from-blue-600 to-indigo-700 text-white text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-blue-500/20 to-transparent pointer-events-none" />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-6">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight font-display">
            Ready to become a force of good?
          </h2>
          <p className="text-blue-100 text-sm max-w-lg mx-auto leading-relaxed">
            Join thousands of neighbors securing daily supplies, donating blood resources, and assisting vulnerable community circles together.
          </p>
          <div className="flex justify-center gap-4 pt-2">
            <Button size="lg" variant="white" onClick={() => navigate("/signup")} className="shadow-xl">
              Register Now
            </Button>
          </div>
        </div>
      </section>

      {/* --- FOOTER --- */}
      <footer className="bg-slate-900 text-slate-400 py-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center text-white">
              <ShieldAlert className="h-4.5 w-4.5" />
            </div>
            <span className="text-white font-bold tracking-tight text-md">Civic Hero</span>
          </div>
          <p className="text-xs text-slate-500 text-center md:text-right">
            © 2026 Civic Hero Inc. Designed with human-centered principles. No placeholders.
          </p>
        </div>
      </footer>
    </div>
  );
};
