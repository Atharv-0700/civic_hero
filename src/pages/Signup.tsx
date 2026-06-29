import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useApp } from "../contexts/AppContext";
import { Button, Input, Card, Badge } from "../components/ui/Kit";
import { ShieldAlert, Mail, Lock, User, Phone, CheckCircle, ArrowRight, ShieldCheck, Heart, Sparkles, MapPin, Eye, EyeOff } from "lucide-react";
import { motion } from "motion/react";
import { fadeInUp, staggerContainer } from "../lib/animations";

export const Signup: React.FC = () => {
  const { signup, completeOnboardingStep, detectUserLocation, showToast } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Onboarding multi-step state: 1 (Account), 2 (Role), 3 (Profile details)
  const [step, setStep] = useState(1);
  const [role, setRole] = useState<"citizen" | "hero">(
    (searchParams.get("role") as "citizen" | "hero") || "citizen"
  );

  // Form states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isOperationNotAllowed, setIsOperationNotAllowed] = useState(false);

  // Simple password strength calculator
  const getPasswordStrength = () => {
    if (!password) return { label: "", color: "bg-slate-200", percent: 0 };
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    switch (score) {
      case 1: return { label: "Weak", color: "bg-red-400", percent: 25 };
      case 2: return { label: "Fair", color: "bg-amber-400", percent: 50 };
      case 3: return { label: "Strong", color: "bg-blue-400", percent: 75 };
      case 4: return { label: "Excellent", color: "bg-emerald-400", percent: 100 };
      default: return { label: "Too Short", color: "bg-red-400", percent: 10 };
    }
  };

  const strength = getPasswordStrength();

  const handleNextStep = () => {
    setError("");
    if (step === 1) {
      if (!email || !password || !confirmPassword) {
        setError("Please fill in all security fields.");
        return;
      }
      if (password.length < 8) {
        setError("Password must be at least 8 characters long.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
      setStep(2);
    } else if (step === 2) {
      setStep(3);
    }
  };

  const handleRegisterAndOnboard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone) {
      setError("Please fill in your name and telephone number.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      // 1. Create firebase auth user and skeleton firestore doc
      await signup(email, password, name, phone, role);

      // 2. Fetch and complete geolocation onboarding details
      showToast("Fetching coordinates...", "info");
      let coords = { latitude: 28.6139, longitude: 77.2090 }; // default
      try {
        coords = await detectUserLocation();
      } catch (locErr) {
        console.warn("Location fetch timed out or denied. Defaulting.", locErr);
      }

      // 3. Update the onboarding step to complete
      await completeOnboardingStep("complete", {
        latitude: coords.latitude,
        longitude: coords.longitude,
        onboardingStep: "complete",
        profileComplete: true
      });

      showToast("Onboarding setup finalized!", "success");
      navigate("/dashboard");
    } catch (err: any) {
      console.error(err);
      if (err.code === "auth/operation-not-allowed" || (err.message && err.message.includes("operation-not-allowed"))) {
        setIsOperationNotAllowed(true);
        setError("Email/Password provider is not enabled in Firebase Console.");
      } else if (err.code === "auth/email-already-in-use" || (err.message && err.message.includes("email-already-in-use"))) {
        setIsOperationNotAllowed(false);
        setError("This email address is already in use. Please sign in or use a different email address.");
      } else if (err.code === "auth/network-request-failed" || (err.message && err.message.includes("network-request-failed"))) {
        setIsOperationNotAllowed(false);
        setError("A network connection issue occurred. Please check your internet connection or proxy settings and try again.");
      } else {
        setIsOperationNotAllowed(false);
        setError(err.message || "Registration failed. Try again.");
      }
      showToast("Registration failed.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row antialiased">
      
      {/* --- LEFT BRAND ILLUSTRATION --- */}
      <div className="hidden md:flex flex-col md:w-1/2 bg-linear-to-br from-blue-600 to-indigo-800 text-white p-12 justify-between relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-blue-500/30 to-transparent pointer-events-none" />
        
        <div className="flex items-center gap-3 relative z-10">
          <div className="h-10 w-10 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center text-white">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold font-display tracking-tight">Civic Hero</h1>
            <span className="block text-[10px] text-blue-200 uppercase tracking-widest -mt-1 font-bold">Mutual Aid Network</span>
          </div>
        </div>

        <div className="max-w-md space-y-6 relative z-10 my-auto text-left">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs text-blue-100 font-semibold border border-white/10">
            <Sparkles className="h-3.5 w-3.5" />
            Hackathon MVP 2026
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight font-display leading-tight">
            Every neighborhood has heroes. Register today.
          </h2>
          <p className="text-blue-100/90 text-sm leading-relaxed">
            Create an account, set up your profile, and start coordinating help resources or picking up volunteer requests immediately with zero overhead.
          </p>
        </div>

        <p className="text-xs text-blue-200/80 font-semibold relative z-10">
          Secure. Fast. Fully Persistent database setup.
        </p>
      </div>

      {/* --- RIGHT FORM --- */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <motion.div
          variants={staggerContainer}
          initial="initial"
          animate="animate"
          className="w-full max-w-md space-y-6"
        >
          {/* Progress Indicator */}
          <div className="flex items-center gap-2 mb-4">
            <div className={`h-2.5 w-2.5 rounded-full ${step >= 1 ? "bg-blue-600" : "bg-slate-200"}`} />
            <div className={`h-1 flex-1 rounded-full ${step >= 2 ? "bg-blue-600" : "bg-slate-200"}`} />
            <div className={`h-2.5 w-2.5 rounded-full ${step >= 2 ? "bg-blue-600" : "bg-slate-200"}`} />
            <div className={`h-1 flex-1 rounded-full ${step >= 3 ? "bg-blue-600" : "bg-slate-200"}`} />
            <div className={`h-2.5 w-2.5 rounded-full ${step === 3 ? "bg-blue-600" : "bg-slate-200"}`} />
          </div>

          <div className="text-left">
            <h3 className="text-2xl font-bold font-display text-slate-900 tracking-tight">
              {step === 1 && "Security Details"}
              {step === 2 && "Choose your role"}
              {step === 3 && "Complete your Profile"}
            </h3>
            <p className="text-sm text-slate-500 mt-1">
              {step === 1 && "Start by securing your mutual-aid account."}
              {step === 2 && "Select how you would like to participate."}
              {step === 3 && "Tell us who you are so neighbors recognize you."}
            </p>
          </div>

          <Card className="p-6 border border-slate-100 shadow-xl text-left">
            {step === 1 && (
              <div className="space-y-4">
                <Input
                  label="Email Address"
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  leftIcon={<Mail className="h-4 w-4" />}
                  required
                />

                <Input
                  label="Create Password"
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  leftIcon={<Lock className="h-4 w-4" />}
                  rightIcon={
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="hover:text-slate-600 transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  }
                  required
                />

                {/* Password strength bar */}
                {password && (
                  <div className="space-y-1.5">
                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full ${strength.color} transition-all duration-300`} style={{ width: `${strength.percent}%` }} />
                    </div>
                    <div className="flex justify-between items-center text-[10px] font-bold text-slate-400">
                      <span>Password Strength:</span>
                      <span className="text-slate-600">{strength.label}</span>
                    </div>
                  </div>
                )}

                <Input
                  label="Confirm Password"
                  id="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat your password"
                  leftIcon={<Lock className="h-4 w-4" />}
                  required
                />

                {error && (
                  <div className="p-3 bg-red-50 text-red-700 text-xs font-semibold rounded-xl border border-red-200">
                    {error}
                  </div>
                )}

                <Button
                  onClick={handleNextStep}
                  className="w-full text-center"
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Continue
                </Button>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                {/* Citizen Card Option */}
                <div
                  onClick={() => setRole("citizen")}
                  className={`p-4 rounded-2xl border-2 transition-all duration-200 cursor-pointer ${
                    role === "citizen"
                      ? "border-blue-500 bg-blue-50/20"
                      : "border-slate-100 hover:border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="h-10 w-10 rounded-xl bg-blue-500 text-white flex items-center justify-center shrink-0">
                      <Heart className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">I need help (Citizen)</h4>
                      <p className="text-xs text-slate-500 mt-1 leading-normal">
                        Post emergency aid requests, locate close responders, chat securely, and leave verified reviews.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Hero Card Option */}
                <div
                  onClick={() => setRole("hero")}
                  className={`p-4 rounded-2xl border-2 transition-all duration-200 cursor-pointer ${
                    role === "hero"
                      ? "border-violet-500 bg-violet-50/20"
                      : "border-slate-100 hover:border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="h-10 w-10 rounded-xl bg-violet-500 text-white flex items-center justify-center shrink-0">
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">I want to help (Community Hero)</h4>
                      <p className="text-xs text-slate-500 mt-1 leading-normal">
                        Browse close help requests, accept pending tasks, complete emergency actions, and gain badges/points.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button variant="outline" className="flex-1" onClick={() => setStep(1)}>
                    Back
                  </Button>
                  <Button className="flex-1" onClick={handleNextStep} rightIcon={<ArrowRight className="h-4 w-4" />}>
                    Continue
                  </Button>
                </div>
              </div>
            )}

            {step === 3 && (
              <form onSubmit={handleRegisterAndOnboard} className="space-y-4">
                <Input
                  label="Full Name"
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="E.g., John Doe"
                  leftIcon={<User className="h-4 w-4" />}
                  required
                />

                <Input
                  label="Phone Number"
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="E.g., +91 98765 43210"
                  leftIcon={<Phone className="h-4 w-4" />}
                  required
                />

                <div className="p-4 bg-blue-50/60 rounded-2xl border border-blue-100 text-xs flex gap-3">
                  <MapPin className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-blue-900 block">Geolocation Consent</span>
                    <p className="text-blue-700/90 mt-0.5 leading-relaxed">
                      We'll auto-detect your physical GPS location on sign-up to display relevant hyperlocal aid requests near you.
                    </p>
                  </div>
                </div>

                {error && (
                  <div className="p-4 bg-red-50 text-red-800 text-xs rounded-xl border border-red-200 text-left space-y-2">
                    <div className="font-bold text-red-900">{error}</div>
                    {isOperationNotAllowed && (
                      <div className="text-[11px] font-normal leading-relaxed text-red-700 space-y-1">
                        <p>To fix this, you must enable the <strong>Email/Password</strong> sign-in method in your Firebase console:</p>
                        <ol className="list-decimal list-inside space-y-0.5 font-medium ml-1">
                          <li>
                            Go to the {" "}
                            <a 
                              href="https://console.firebase.google.com/project/ai-studio-0230ebf2-fd3a-4328-a8c8-0984738b62c3/authentication/providers" 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              className="underline text-indigo-700 hover:text-indigo-900 font-bold"
                            >
                              Firebase Auth Providers Console
                            </a>
                          </li>
                          <li>Click on <strong>Add new provider</strong></li>
                          <li>Select <strong>Email/Password</strong></li>
                          <li>Toggle <strong>Enable</strong> and click <strong>Save</strong></li>
                        </ol>
                        <p className="mt-1 text-slate-600 font-medium">Alternatively, you can sign in instantly using Google Sign-In on the Login page!</p>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  <Button variant="outline" className="flex-1" onClick={() => setStep(2)}>
                    Back
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1 text-center"
                    isLoading={loading}
                    leftIcon={<ShieldCheck className="h-4 w-4" />}
                  >
                    Finish Registration
                  </Button>
                </div>
              </form>
            )}
          </Card>

          <p className="text-center text-xs font-semibold text-slate-500">
            Already have an account?{" "}
            <Link to="/login" className="text-blue-600 hover:underline">
              Sign In
            </Link>
          </p>
        </motion.div>
      </div>

    </div>
  );
};
