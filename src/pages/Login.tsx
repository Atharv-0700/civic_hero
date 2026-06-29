import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useApp } from "../contexts/AppContext";
import { Button, Input, Card } from "../components/ui/Kit";
import { ShieldAlert, Mail, Lock, Eye, EyeOff, Sparkles, Heart } from "lucide-react";
import { motion } from "motion/react";
import { fadeInUp, staggerContainer } from "../lib/animations";

export const Login: React.FC = () => {
  const { login, loginWithGoogle, showToast } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isOperationNotAllowed, setIsOperationNotAllowed] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please fill in all credentials.");
      showToast("Credentials required.", "warning");
      return;
    }

    setLoading(true);
    setError("");
    setIsOperationNotAllowed(false);

    try {
      await login(email, password, rememberMe);
      navigate("/dashboard");
    } catch (err: any) {
      console.error(err);
      if (err.code === "auth/operation-not-allowed" || (err.message && err.message.includes("operation-not-allowed"))) {
        setIsOperationNotAllowed(true);
        setError("Email/Password Sign-In is not enabled in Firebase Console.");
      } else if (err.code === "auth/invalid-credential" || err.code === "auth/wrong-password" || err.code === "auth/user-not-found" || (err.message && err.message.includes("invalid-credential"))) {
        setIsOperationNotAllowed(false);
        setError("Incorrect email or password. Please verify your credentials and try again.");
      } else if (err.code === "auth/network-request-failed" || (err.message && err.message.includes("network-request-failed"))) {
        setIsOperationNotAllowed(false);
        setError("A network connection issue occurred. Please check your internet connection or proxy settings and try again.");
      } else {
        setIsOperationNotAllowed(false);
        setError(err.message || "Invalid email or password.");
      }
      showToast("Authentication failed.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      await loginWithGoogle();
      navigate("/dashboard");
    } catch (err: any) {
      console.error(err);
      showToast("Google Authentication cancelled or failed.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row antialiased">
      
      {/* --- LEFT PANEL: BRAND AND ILLUSTRATION --- */}
      <div className="hidden md:flex flex-col md:w-1/2 bg-linear-to-br from-blue-600 to-indigo-800 text-white p-12 justify-between relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-blue-500/30 to-transparent pointer-events-none" />
        
        {/* Top Header */}
        <div className="flex items-center gap-3 relative z-10">
          <div className="h-10 w-10 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center text-white">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold font-display tracking-tight">Civic Hero</h1>
            <span className="block text-[10px] text-blue-200 uppercase tracking-widest -mt-1 font-bold">Mutual Aid Network</span>
          </div>
        </div>

        {/* Dynamic Graphic Mockup */}
        <div className="max-w-md space-y-6 relative z-10 my-auto text-left">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs text-blue-100 font-semibold border border-white/10">
            <Sparkles className="h-3.5 w-3.5" />
            Empowering neighbors daily
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight font-display leading-tight">
            Every community deserves a Hero.
          </h2>
          <p className="text-blue-100/90 text-sm leading-relaxed">
            Log in to claim active requests, navigate emergency locations, and chat directly with community members who need your aid today.
          </p>
        </div>

        {/* Floating review snippet */}
        <div className="p-4 bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl flex gap-3 relative z-10 text-left max-w-sm">
          <Heart className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs text-blue-50/90 italic font-medium">
              "The hero arrived with medicine just 15 minutes after I requested help. This platform is a lifesaver for our family."
            </p>
            <span className="block mt-2 text-[10px] font-bold text-blue-200">Martha S. • Citizen</span>
          </div>
        </div>
      </div>

      {/* --- RIGHT PANEL: FORM --- */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <motion.div
          variants={staggerContainer}
          initial="initial"
          animate="animate"
          className="w-full max-w-md space-y-6"
        >
          <div className="text-left">
            <h3 className="text-2xl font-bold font-display text-slate-900 tracking-tight">
              Welcome back
            </h3>
            <p className="text-sm text-slate-500 mt-1">
              Please enter your credentials to log in.
            </p>
          </div>

          <Card className="p-6 border border-slate-100 shadow-xl">
            <form onSubmit={handleLogin} className="space-y-4">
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
                label="Password"
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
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
                      <p className="mt-1 text-slate-600 font-medium">Or, you can simply use the <strong className="text-indigo-600">Google Sign-In</strong> button below, which is pre-configured and enabled by default!</p>
                    </div>
                  )}
                </div>
              )}

              {/* Remember Me and Forgot Password */}
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded-sm border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                  Remember me
                </label>
                <Link
                  to="/reset-password"
                  className="text-blue-600 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>

              <Button
                type="submit"
                className="w-full text-center"
                isLoading={loading}
              >
                Sign In
              </Button>
            </form>

            <div className="relative my-6 text-center">
              <div className="absolute inset-y-0 left-0 right-0 flex items-center">
                <div className="w-full border-t border-slate-100" />
              </div>
              <span className="relative px-3 bg-white text-xs font-bold text-slate-400 uppercase tracking-widest">
                or
              </span>
            </div>

            {/* Google Login Button */}
            <Button
              type="button"
              variant="outline"
              className="w-full text-center flex items-center justify-center gap-2.5"
              onClick={handleGoogleLogin}
              disabled={loading}
            >
              <svg className="h-4.5 w-4.5" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v3.92h6.69c-.29 1.5-.1.3-1.14 2.18l3.1 2.4c1.82-1.68 2.87-4.15 2.87-6.83z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.1-2.4c-.86.58-1.97.92-3.23.92-2.48 0-4.58-1.68-5.33-3.92H1.93v2.48C3.91 20.01 7.74 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M6.67 15.69A7.2 7.2 0 0 1 6.25 12c0-.64.11-1.27.32-1.87V7.65H1.93A11.94 11.94 0 0 0 0 12c0 1.62.32 3.16.88 4.58l4.79-3.7z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.94 1.19 15.24 0 12 0 7.74 0 3.91 3.99 1.93 7.65l4.74 3.67c.75-2.24 2.85-3.92 5.33-3.92z"
                />
              </svg>
              Continue with Google
            </Button>
          </Card>

          <p className="text-center text-xs font-semibold text-slate-500">
            Don't have an account?{" "}
            <Link to="/signup" className="text-blue-600 hover:underline">
              Create an account
            </Link>
          </p>
        </motion.div>
      </div>

    </div>
  );
};
