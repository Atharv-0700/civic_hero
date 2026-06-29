import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../contexts/AppContext";
import { calculateDistance } from "../utils/distance";
import { Card, Badge, Button, Modal } from "../components/ui/Kit";
import {
  Search,
  Bell,
  ChevronDown,
  Navigation,
  Droplet,
  Pill,
  Heart,
  AlertTriangle,
  GraduationCap,
  Wrench,
  PawPrint,
  HandHelping,
  MapPin,
  Clock,
  Compass,
  Plus,
  Sparkles,
  Info
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { fadeInUp, scaleIn } from "../lib/animations";
import { APIProvider, Map as GoogleMap, AdvancedMarker, useApiLoadingStatus, APILoadingStatus } from "@vis.gl/react-google-maps";
import { useDisasterMode } from "../hooks/useDisasterMode";
import { DisasterMapLayer } from "../components/disaster/DisasterMapLayer";

const API_KEY =
  (import.meta as any).env?.VITE_GOOGLE_MAPS_PLATFORM_KEY ||
  process.env.GOOGLE_MAPS_PLATFORM_KEY ||
  "AIzaSyC-V00QZfT2RTVKgbPBa1eBcEqraM9FcZY";
const hasValidKey = Boolean(API_KEY) && API_KEY !== "YOUR_API_KEY";

const MapStatusChecker = ({ onError }: { onError: (err: string) => void }) => {
  const status = useApiLoadingStatus();
  useEffect(() => {
    if (status === APILoadingStatus.FAILED) {
      onError("Failed to load Google Maps script. Check your API key or connectivity.");
    }
  }, [status, onError]);
  return null;
};


interface MapMarker {
  id: string;
  type: "request" | "hero" | "you";
  nameOrTitle: string;
  category: string;
  urgency?: "low" | "medium" | "high" | "critical";
  address: string;
  distance: number;
  latitude: number;
  longitude: number;
  photoURL?: string;
  status?: string;
  left?: string; // CSS percentage for simulated positioning
  top?: string; // CSS percentage for simulated positioning
  description?: string;
  phone?: string;
}

export const Map: React.FC = () => {
  const { requests, userDoc, userLocation, detectUserLocation, notifications, unreadNotificationsCount, markNotificationRead, markAllNotificationsRead } = useApp();
  const navigate = useNavigate();

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [activeMarker, setActiveMarker] = useState<MapMarker | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [useMockMap, setUseMockMap] = useState<boolean>(false);

  const { isActive: isDisasterActive, activeDisaster } = useDisasterMode();

  // Track Google Maps authentication failures (like InvalidKeyMapError)
  useEffect(() => {
    (window as any).gm_authFailure = () => {
      console.warn("Google Maps API Authentication Failure (gm_authFailure triggered). Switching to fallback mock radar map.");
      setMapError("Invalid API Key, missing billing, or disabled Maps JavaScript API on Google Cloud Console.");
      setUseMockMap(true);
    };
    return () => {
      delete (window as any).gm_authFailure;
    };
  }, []);

  // Center coordinate state
  const centerLat = userLocation?.latitude || userDoc?.latitude || 28.6139;
  const centerLon = userLocation?.longitude || userDoc?.longitude || 77.2090;

  const [mapCenter, setMapCenter] = useState({ lat: centerLat, lng: centerLon });

  // Sync map center when user location or profile coords load
  useEffect(() => {
    setMapCenter({ lat: centerLat, lng: centerLon });
  }, [centerLat, centerLon]);

  useEffect(() => {
    detectUserLocation();
  }, []);

  // Category tags mapping
  const filterCategories = [
    { id: "all", label: "All", icon: null },
    { id: "blood_donation", label: "Blood Donation", icon: Droplet },
    { id: "medicine", label: "Medicine", icon: Pill },
    { id: "elderly_care", label: "Elderly Care", icon: Heart },
    { id: "emergency", label: "Emergency", icon: AlertTriangle },
    { id: "student_support", label: "Student Support", icon: GraduationCap },
    { id: "civic_issue", label: "Civic Issue", icon: Wrench },
    { id: "lost_found", label: "Lost & Found", icon: PawPrint },
    { id: "volunteering", label: "Volunteering", icon: HandHelping }
  ];

  // Default simulated markers designed to look exactly like the screenshot
  const simulatedMarkers: MapMarker[] = [
    {
      id: "sim_hero_1",
      type: "hero",
      nameOrTitle: "Ronald Weasley",
      category: "hero",
      address: "Gryffindor Quarters • Patrol Route 1",
      distance: 0.8,
      latitude: centerLat + 0.003,
      longitude: centerLon - 0.005,
      photoURL: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80",
      status: "Active & Available",
      left: "35%",
      top: "52%"
    },
    {
      id: "sim_hero_2",
      type: "hero",
      nameOrTitle: "Harry Potter",
      category: "hero",
      address: "Auror Command • Near Center Grid",
      distance: 0.3,
      latitude: centerLat - 0.001,
      longitude: centerLon - 0.001,
      photoURL: "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=150&q=80",
      status: "On Case Response",
      left: "49%",
      top: "57%"
    },
    {
      id: "sim_hero_3",
      type: "hero",
      nameOrTitle: "Hermione Granger",
      category: "hero",
      address: "Ministry Dept • Sector East",
      distance: 1.2,
      latitude: centerLat - 0.004,
      longitude: centerLon + 0.006,
      photoURL: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80",
      status: "Available - Dispatch Ready",
      left: "69%",
      top: "68%"
    },
    {
      id: "sim_request_lost",
      type: "request",
      nameOrTitle: "Golden Retriever - Buddy Lost",
      category: "lost_found",
      urgency: "medium",
      address: "Oakwood Gardens & Dog Park",
      distance: 0.5,
      latitude: centerLat + 0.005,
      longitude: centerLon + 0.002,
      left: "54%",
      top: "45%",
      description: "Buddy wandered off near the local dog park at noon. Friendly, wearing a blue harness with silver ID tag."
    },
    {
      id: "sim_request_blood",
      type: "request",
      nameOrTitle: "Critical A+ Blood Need at City Gen",
      category: "blood_donation",
      urgency: "critical",
      address: "City General Hospital • ICU Wing",
      distance: 0.9,
      latitude: centerLat + 0.004,
      longitude: centerLon + 0.005,
      left: "64%",
      top: "47%",
      description: "Emergency bypass surgery scheduled for late afternoon. Family seeking 2 donors of A+ Blood class urgently."
    }
  ];

  // Map database requests to MapMarkers
  const dbMarkers: MapMarker[] = requests.map((req) => {
    const distance = calculateDistance(centerLat, centerLon, req.latitude, req.longitude);
    
    // Convert real GPS coordinates into local percentage values dynamically
    const deltaLat = req.latitude - centerLat;
    const deltaLon = req.longitude - centerLon;
    
    // Standard scale coordinates distribution on 2D plane
    const scaleFactor = 1500;
    const offsetLeft = 50 + (deltaLon * scaleFactor);
    const offsetTop = 50 - (deltaLat * scaleFactor);
    
    // Clamp coordinates safely within the styled canvas
    const leftPercent = `${Math.max(10, Math.min(90, offsetLeft))}%`;
    const topPercent = `${Math.max(10, Math.min(90, offsetTop))}%`;

    return {
      id: req.id,
      type: "request",
      nameOrTitle: req.title,
      category: req.category,
      urgency: req.urgency,
      address: req.address,
      distance: Number(distance.toFixed(1)),
      latitude: req.latitude,
      longitude: req.longitude,
      left: leftPercent,
      top: topPercent,
      description: req.description
    };
  });

  // Combine real database markers and simulated mock markers
  const allMarkers = [...simulatedMarkers, ...dbMarkers];

  // Filter markers by Category & Search query
  const filteredMarkers = allMarkers.filter((m) => {
    // 1. Category Filter
    const matchesCategory = selectedCategory === "all" || m.category === selectedCategory;
    
    // 2. Search Query Filter
    const query = searchQuery.toLowerCase().trim();
    const matchesSearch =
      query === "" ||
      m.nameOrTitle.toLowerCase().includes(query) ||
      m.address.toLowerCase().includes(query) ||
      m.category.toLowerCase().includes(query) ||
      (m.description && m.description.toLowerCase().includes(query));

    return matchesCategory && matchesSearch;
  });

  // Custom marker renderer helper
  const renderMarker = (m: MapMarker) => {
    const isActive = activeMarker?.id === m.id;
    const position = { lat: m.latitude, lng: m.longitude };

    if (m.type === "hero") {
      return (
        <AdvancedMarker
          key={m.id}
          position={position}
          onClick={() => setActiveMarker(m)}
          title={m.nameOrTitle}
        >
          <div className="w-10 h-10 flex items-center justify-center">
            <div className={`relative p-0.5 rounded-full border-[3px] border-violet-500 bg-white shadow-md shadow-violet-100 transition-all duration-200 hover:scale-110 cursor-pointer ${
              isActive ? "scale-115 z-30" : ""
            }`}>
              <img src={m.photoURL} alt={m.nameOrTitle} className="h-8 w-8 rounded-full object-cover" />
              <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 border-2 border-white" />
            </div>
          </div>
        </AdvancedMarker>
      );
    }

    // Requests Category Specific UI matching the screenshot
    const isCritical = m.urgency === "critical";
    const categoryId = m.category;

    // Blood Donation specific styling
    if (categoryId === "blood_donation") {
      return (
        <AdvancedMarker
          key={m.id}
          position={position}
          onClick={() => setActiveMarker(m)}
          title={m.nameOrTitle}
        >
          <div className="w-14 h-14 flex items-center justify-center cursor-pointer">
            <div className={`relative flex items-center justify-center transition-all duration-300 ${
              isActive ? "scale-115" : "hover:scale-110"
            }`}>
              {/* Soft concentric transparent ripple auras */}
              <div className="absolute h-14 w-14 rounded-full bg-rose-500/10 animate-pulse" />
              <div className="absolute h-10 w-10 rounded-full bg-rose-500/20" />
              
              <div className="h-8 w-8 rounded-full bg-rose-500 border border-white flex items-center justify-center text-white shadow-md shadow-rose-200">
                <Droplet className="h-4.5 w-4.5 fill-white" />
              </div>
            </div>
          </div>
        </AdvancedMarker>
      );
    }

    // Lost & Found specific styling
    if (categoryId === "lost_found") {
      return (
        <AdvancedMarker
          key={m.id}
          position={position}
          onClick={() => setActiveMarker(m)}
          title={m.nameOrTitle}
        >
          <div className="w-10 h-10 flex items-center justify-center cursor-pointer">
            <div className={`relative p-0.5 rounded-full border-2 border-amber-500 bg-amber-50 shadow-md transition-all duration-200 ${
              isActive ? "scale-115" : "hover:scale-110"
            }`}>
              <div className="h-7 w-7 rounded-full bg-amber-500 text-white flex items-center justify-center shadow-inner">
                <PawPrint className="h-4 w-4" />
              </div>
            </div>
          </div>
        </AdvancedMarker>
      );
    }

    // General categories styles
    let markerBg = "bg-blue-500";
    let markerIcon = Compass;

    if (categoryId === "medicine") {
      markerBg = "bg-amber-500";
      markerIcon = Pill;
    } else if (categoryId === "elderly_care") {
      markerBg = "bg-orange-500";
      markerIcon = Heart;
    } else if (categoryId === "emergency") {
      markerBg = "bg-red-600";
      markerIcon = AlertTriangle;
    } else if (categoryId === "student_support") {
      markerBg = "bg-indigo-500";
      markerIcon = GraduationCap;
    } else if (categoryId === "civic_issue") {
      markerBg = "bg-slate-600";
      markerIcon = Wrench;
    } else if (categoryId === "volunteering") {
      markerBg = "bg-emerald-500";
      markerIcon = HandHelping;
    }

    const GeneralIcon = markerIcon;

    return (
      <AdvancedMarker
        key={m.id}
        position={position}
        onClick={() => setActiveMarker(m)}
        title={m.nameOrTitle}
      >
        <div className="w-10 h-10 flex items-center justify-center cursor-pointer">
          <div className={`relative flex items-center justify-center transition-all duration-200 ${
            isActive ? "scale-115" : "hover:scale-110"
          }`}>
            {isCritical && (
              <div className="absolute h-10 w-10 rounded-full bg-red-500/20 animate-ping" />
            )}
            <div className={`h-8 w-8 rounded-full ${markerBg} border-2 border-white flex items-center justify-center text-white shadow-md`}>
              <GeneralIcon className="h-4 w-4" />
            </div>
          </div>
        </div>
      </AdvancedMarker>
    );
  };

  // Custom mock marker renderer helper (for the sandbox map mode)
  const renderMockMarker = (m: MapMarker) => {
    const isActive = activeMarker?.id === m.id;
    const style = { left: m.left || "50%", top: m.top || "50%" };

    if (m.type === "hero") {
      return (
        <button
          key={m.id}
          onClick={() => setActiveMarker(m)}
          className={`absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-all duration-200 hover:scale-110 z-20 ${
            isActive ? "scale-115 z-30" : ""
          }`}
          style={style}
        >
          <div className="relative p-0.5 rounded-full border-[3px] border-violet-500 bg-white shadow-md shadow-violet-100">
            <img src={m.photoURL} alt={m.nameOrTitle} className="h-8 w-8 rounded-full object-cover" />
            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 border-2 border-white" />
          </div>
        </button>
      );
    }

    // Requests Category Specific UI matching the screenshot
    const isCritical = m.urgency === "critical";
    const categoryId = m.category;

    // Blood Donation specific styling
    if (categoryId === "blood_donation") {
      return (
        <button
          key={m.id}
          onClick={() => setActiveMarker(m)}
          className={`absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-all duration-300 z-20 ${
            isActive ? "scale-115 z-30" : "hover:scale-110"
          }`}
          style={style}
        >
          <div className="relative flex items-center justify-center">
            {/* Soft concentric transparent ripple auras */}
            <div className="absolute h-14 w-14 rounded-full bg-rose-500/10 animate-pulse" />
            <div className="absolute h-10 w-10 rounded-full bg-rose-500/20" />
            
            <div className="h-8 w-8 rounded-full bg-rose-500 border border-white flex items-center justify-center text-white shadow-md shadow-rose-200">
              <Droplet className="h-4.5 w-4.5 fill-white" />
            </div>
          </div>
        </button>
      );
    }

    // Lost & Found specific styling
    if (categoryId === "lost_found") {
      return (
        <button
          key={m.id}
          onClick={() => setActiveMarker(m)}
          className={`absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-all duration-200 z-20 ${
            isActive ? "scale-115 z-30" : "hover:scale-110"
          }`}
          style={style}
        >
          <div className="relative p-0.5 rounded-full border-2 border-amber-500 bg-amber-50 shadow-md">
            <div className="h-7 w-7 rounded-full bg-amber-500 text-white flex items-center justify-center shadow-inner">
              <PawPrint className="h-4 w-4" />
            </div>
          </div>
        </button>
      );
    }

    // General categories styles
    let markerBg = "bg-blue-500";
    let markerIcon = Compass;

    if (categoryId === "medicine") {
      markerBg = "bg-amber-500";
      markerIcon = Pill;
    } else if (categoryId === "elderly_care") {
      markerBg = "bg-orange-500";
      markerIcon = Heart;
    } else if (categoryId === "emergency") {
      markerBg = "bg-red-600";
      markerIcon = AlertTriangle;
    } else if (categoryId === "student_support") {
      markerBg = "bg-indigo-500";
      markerIcon = GraduationCap;
    } else if (categoryId === "civic_issue") {
      markerBg = "bg-slate-600";
      markerIcon = Wrench;
    } else if (categoryId === "volunteering") {
      markerBg = "bg-emerald-500";
      markerIcon = HandHelping;
    }

    const GeneralIcon = markerIcon;

    return (
      <button
        key={m.id}
        onClick={() => setActiveMarker(m)}
        className={`absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-all duration-200 z-20 ${
          isActive ? "scale-115 z-30" : "hover:scale-110"
        }`}
        style={style}
      >
        <div className="relative flex items-center justify-center">
          {isCritical && (
            <div className="absolute h-10 w-10 rounded-full bg-red-500/20 animate-ping" />
          )}
          <div className={`h-8 w-8 rounded-full ${markerBg} border-2 border-white flex items-center justify-center text-white shadow-md`}>
            <GeneralIcon className="h-4 w-4" />
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 text-left">
      
      {/* HEADER SECTION WITH SEARCH AND NOTIFICATION PROFILE */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white p-4 rounded-3xl border border-slate-100/80 shadow-xs">
        
        {/* Search Input */}
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search requests, heroes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-xs font-medium rounded-full bg-slate-50 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800 placeholder-slate-400"
          />
        </div>

        {/* Right Info Section */}
        <div className="flex items-center gap-4 ml-auto w-full md:w-auto justify-between md:justify-end">
          
          {/* Notification Icon */}
          <div className="relative">
            <button
              onClick={() => setNotifOpen(!notifOpen)}
              className="relative p-2.5 rounded-full bg-slate-50 border border-slate-100 hover:bg-slate-100 transition-all cursor-pointer group"
            >
              <Bell className="h-4 w-4 text-slate-600 group-hover:scale-105 transition-transform" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-1 -right-1 h-5 min-w-[20px] px-1 rounded-full bg-red-500 text-white text-[9px] font-black flex items-center justify-center border-2 border-white animate-pulse">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>

            {/* Notification Dropdown */}
            <AnimatePresence>
              {notifOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute right-0 mt-3 w-80 bg-white rounded-2xl border border-slate-100 shadow-xl z-50 p-4 text-left"
                >
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="text-xs font-bold text-slate-800">Alerts & Dispatch</h4>
                    {unreadNotificationsCount > 0 && (
                      <button
                        onClick={() => markAllNotificationsRead()}
                        className="text-[10px] font-bold text-blue-600 hover:underline cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                    {notifications.length === 0 ? (
                      <div className="text-center py-6 text-[10px] text-slate-400 font-medium">
                        No active dispatch logs.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => {
                            markNotificationRead(n.id);
                            if (n.relatedId) navigate(`/request/${n.relatedId}`);
                            setNotifOpen(false);
                          }}
                          className={`p-2.5 rounded-xl border transition-colors cursor-pointer text-left ${
                            n.isRead ? "bg-slate-50/50 border-slate-100" : "bg-blue-50/30 border-blue-100"
                          }`}
                        >
                          <p className="text-[11px] font-bold text-slate-800">{n.title}</p>
                          <p className="text-[9px] text-slate-500 mt-0.5 leading-relaxed">{n.body}</p>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* User Profile dropdown */}
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-50 border border-slate-100">
            <img
              src={userDoc?.photoURL || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80"}
              alt="User Profile"
              className="h-7 w-7 rounded-full object-cover border border-white shadow-xs"
            />
            <div className="text-left hidden sm:block">
              <p className="text-[11px] font-black text-slate-800 leading-none">{userDoc?.name || "Priya"}</p>
              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wide leading-none mt-1 block">
                {userDoc?.role === "hero" ? "Hero" : userDoc?.role === "admin" ? "Admin" : "Citizen"}
              </span>
            </div>
            <ChevronDown className="h-3 w-3 text-slate-400 shrink-0 ml-1" />
          </div>

        </div>
      </div>

      {/* CATEGORIES HORIZONTAL SLIDER */}
      <div className="w-full overflow-x-auto scrollbar-none border-b border-slate-100/80 pb-3 mb-6">
        <div className="flex gap-2.5 min-w-max px-1">
          {filterCategories.map((cat) => {
            const Icon = cat.icon;
            const isActive = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => {
                  setSelectedCategory(cat.id);
                  setActiveMarker(null);
                }}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold border transition-all duration-200 cursor-pointer ${
                  isActive
                    ? "bg-blue-600 text-white border-blue-600 shadow-sm scale-102"
                    : "bg-white text-slate-500 border-slate-100 hover:bg-slate-50 hover:text-slate-700"
                }`}
              >
                {Icon && (
                  <Icon className={`h-3.5 w-3.5 ${
                    isActive 
                      ? "text-white" 
                      : cat.id === "blood_donation" 
                      ? "text-rose-500" 
                      : cat.id === "medicine" 
                      ? "text-amber-500" 
                      : cat.id === "elderly_care" 
                      ? "text-orange-500" 
                      : cat.id === "emergency" 
                      ? "text-red-500" 
                      : cat.id === "student_support" 
                      ? "text-indigo-500" 
                      : cat.id === "civic_issue" 
                      ? "text-slate-500" 
                      : cat.id === "lost_found" 
                      ? "text-amber-600" 
                      : "text-emerald-500"
                  }`} />
                )}
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* STYLISH MAP VIEWPORT */}
      <Card className="p-0 border border-slate-100/80 shadow-2xl overflow-hidden relative min-h-[500px] h-[500px] rounded-3xl w-full">
        
        {useMockMap ? (
          <>
            {/* Custom radar gradient and grid background lines */}
            <div
              className="absolute inset-0 transition-all duration-300"
              style={{
                background: "radial-gradient(circle at 10% 20%, rgba(224, 247, 250, 0.4) 0%, rgba(255, 253, 231, 0.4) 45%, rgba(252, 228, 236, 0.4) 100%)",
                backgroundImage: `
                  linear-gradient(rgba(0, 0, 0, 0.04) 1px, transparent 1px),
                  linear-gradient(90deg, rgba(0, 0, 0, 0.04) 1px, transparent 1px)
                `,
                backgroundSize: "24px 24px",
              }}
            >
              {/* Central thicker cross-hair coordinate axes */}
              <div className="absolute left-1/2 top-0 bottom-0 w-[2px] bg-slate-400/20 pointer-events-none" />
              <div className="absolute top-1/2 left-0 right-0 h-[2px] bg-slate-400/20 pointer-events-none" />
            </div>

            {/* YOU ARE HERE PIN */}
            <div className="absolute left-[51%] top-[61%] transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center z-20 pointer-events-none">
              <span className="flex h-3 w-3 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-600 border border-white shadow-md shadow-blue-200" />
              </span>
              <span className="mt-1.5 px-2 py-0.5 text-[8px] font-black bg-blue-600 text-white rounded-md whitespace-nowrap shadow-md tracking-wider">
                YOU
              </span>
            </div>

            {/* Render interactive mock markers */}
            {filteredMarkers.map((marker) => renderMockMarker(marker))}
          </>
        ) : (
          <APIProvider apiKey={API_KEY} version="weekly">
            <MapStatusChecker onError={(err) => {
              console.error(err);
              setMapError(err);
              setUseMockMap(true);
            }} />
            <GoogleMap
              center={mapCenter}
              onCenterChanged={(ev) => {
                if (ev.detail.center) {
                  setMapCenter(ev.detail.center);
                }
              }}
              defaultZoom={14}
              mapId="DEMO_MAP_ID"
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{ width: '100%', height: '100%' }}
              disableDefaultUI={true}
              gestureHandling="greedy"
            >
              {/* Render interactive markers */}
              {filteredMarkers.map((marker) => renderMarker(marker))}

              {/* YOU ARE HERE PIN */}
              <AdvancedMarker
                position={{ lat: centerLat, lng: centerLon }}
                title="Your Location"
              >
                <div className="w-16 h-16 flex flex-col items-center justify-center pointer-events-none">
                  <span className="flex h-3 w-3 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-600 border border-white shadow-md shadow-blue-200" />
                  </span>
                  <span className="mt-1 px-1.5 py-0.5 text-[8px] font-black bg-blue-600 text-white rounded-md whitespace-nowrap shadow-md tracking-wider animate-bounce">
                    YOU
                  </span>
                </div>
              </AdvancedMarker>

              {isDisasterActive && activeDisaster && (
                <DisasterMapLayer disaster={activeDisaster} />
              )}
            </GoogleMap>
          </APIProvider>
        )}

        {/* Sandbox Notice Banner */}
        {useMockMap && (
          <div className="absolute top-16 left-4 right-4 z-30 bg-amber-50/95 backdrop-blur-xs border border-amber-200 rounded-xl p-2.5 flex items-start gap-2 shadow-md">
            <Info className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="flex-1 text-left">
              <p className="text-[10px] font-bold text-amber-800">
                Sandbox Interactive Map Active
              </p>
              <p className="text-[9px] text-amber-700 font-medium leading-normal">
                Google Maps failed to authenticate with the provided API key (InvalidKeyMapError). Using beautiful mock coordinate grid instead. To use real Google Maps, configure a valid API key in your GCP console.
              </p>
            </div>
            <button
              onClick={() => {
                setMapError(null);
                setUseMockMap(false);
              }}
              className="text-[9px] font-extrabold text-amber-800 bg-amber-100 hover:bg-amber-200 px-2 py-1 rounded cursor-pointer shrink-0 transition-all self-center"
            >
              Retry Real Map
            </button>
          </div>
        )}

        {/* Center GPS coordinate tags */}
        <div className="absolute bottom-4 right-4 text-[9px] font-mono text-slate-400 space-y-0.5 pointer-events-none bg-white/60 backdrop-blur-xs px-2 py-1 rounded-md border border-slate-100 z-30">
          <span className="block">LAT_COORD: {centerLat.toFixed(5)}</span>
          <span className="block">LON_COORD: {centerLon.toFixed(5)}</span>
        </div>

        {/* Floating locator and create request buttons top right */}
        <div className="absolute top-4 right-4 flex items-center gap-2.5 z-30">
          <Button
            onClick={() => navigate("/create-request")}
            className="h-10 px-4 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-black text-[11px] uppercase tracking-wider flex items-center gap-1.5 shadow-lg border border-blue-500/10 cursor-pointer transition-all duration-200 hover:scale-105 active:scale-95 shrink-0"
            leftIcon={<Plus className="h-4 w-4 text-white" />}
          >
            Create Request
          </Button>

          <button
            onClick={() => {
              detectUserLocation();
              setActiveMarker(null);
            }}
            title="Recenter Map"
            className="h-10 w-10 rounded-full bg-white border border-slate-100 flex items-center justify-center text-slate-600 shadow-md hover:bg-slate-50 transition-colors cursor-pointer group shrink-0"
          >
            <Navigation className="h-4.5 w-4.5 text-blue-600 transform rotate-45 group-hover:scale-105 transition-transform" />
          </button>
        </div>

        {/* Map Legend card bottom left */}
        <div className="absolute bottom-4 left-4 bg-white/95 backdrop-blur-md p-3.5 rounded-2xl border border-slate-100 shadow-lg z-30 w-36 text-left">
          <h4 className="text-[10px] font-bold text-slate-800 uppercase tracking-widest border-b border-slate-50 pb-1.5 mb-2">
            Legend
          </h4>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-blue-600 border border-white shadow-xs" />
              <span className="text-[11px] font-bold text-slate-600">You</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500 border border-white" />
              </span>
              <span className="text-[11px] font-bold text-slate-600">Critical</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-violet-500 border border-white shadow-xs" />
              <span className="text-[11px] font-bold text-slate-600">Hero</span>
            </div>
          </div>
        </div>

        {/* Marker Popup details on active selection */}
        <AnimatePresence>
          {activeMarker && (
            <motion.div
              variants={fadeInUp}
              initial="initial"
              animate="animate"
              exit="exit"
              className="absolute bottom-4 right-4 left-4 md:left-auto md:w-80 bg-white/95 backdrop-blur-md rounded-2xl p-4 shadow-2xl z-40 border border-slate-100 text-left"
            >
              <div className="flex justify-between items-start mb-2">
                <div className="flex gap-1.5">
                  {activeMarker.type === "hero" ? (
                    <Badge variant="purple">Available Hero</Badge>
                  ) : (
                    <>
                      <Badge variant="neutral" className="capitalize text-[10px]">
                        {activeMarker.category?.replace("_", " ")}
                      </Badge>
                      <Badge
                        variant={activeMarker.urgency === "critical" ? "danger" : activeMarker.urgency === "high" ? "warning" : "neutral"}
                        className="capitalize text-[10px]"
                      >
                        {activeMarker.urgency || "Low"}
                      </Badge>
                    </>
                  )}
                </div>
                <button
                  onClick={() => setActiveMarker(null)}
                  className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {activeMarker.type === "hero" ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <img src={activeMarker.photoURL} className="h-10 w-10 rounded-full object-cover border border-violet-100 shadow-sm" />
                    <div>
                      <h4 className="text-xs font-black text-slate-800">{activeMarker.nameOrTitle}</h4>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{activeMarker.status}</p>
                    </div>
                  </div>
                  <p className="text-[10px] text-slate-500 font-semibold flex items-center gap-1">
                    <Compass className="h-3 w-3 text-violet-500" /> {activeMarker.address}
                  </p>
                  <div className="flex justify-between text-[11px] font-bold text-slate-600 pt-1 border-t border-slate-50">
                    <span>Distance</span>
                    <span>{activeMarker.distance} km</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <h4 className="text-xs font-black text-slate-800 line-clamp-1">{activeMarker.nameOrTitle}</h4>
                    {activeMarker.description && (
                      <p className="text-[10px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                        {activeMarker.description}
                      </p>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400 flex items-center gap-1 font-semibold">
                    <MapPin className="h-3 w-3 text-blue-600" />
                    {activeMarker.address} • {activeMarker.distance} km away
                  </p>
                  
                  {/* Action Button to inspect or assist */}
                  {!activeMarker.id.startsWith("sim_") ? (
                    <Button
                      onClick={() => navigate(`/request/${activeMarker.id}`)}
                      className="w-full text-center text-[10px] py-2 cursor-pointer font-bold"
                      size="sm"
                    >
                      Inspect Live Help Beacon
                    </Button>
                  ) : (
                    <div className="p-2 bg-blue-50/50 rounded-xl border border-blue-100/50 flex gap-2 text-blue-700 text-[10px] font-bold">
                      <Info className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />
                      <span>This is a simulated demo aid beacon in your area. Select or create active requests to inspect live.</span>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Empty State Overlay */}
        {filteredMarkers.length === 0 && (
          <div className="absolute inset-0 bg-white/80 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center z-40">
            <Compass className="h-10 w-10 text-slate-300 animate-spin mb-3" />
            <h3 className="text-sm font-bold text-slate-800">No matching beacons or heroes</h3>
            <p className="text-xs text-slate-500 max-w-xs mt-1 leading-normal">
              Try updating your search query or selecting a different category from the control bar above.
            </p>
          </div>
        )}

      </Card>

    </div>
  );
};
