import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../contexts/AppContext";
import { calculateDistance } from "../utils/distance";
import { Card, Badge, Button, Input } from "../components/ui/Kit";
import {
  Compass,
  MapPin,
  Flame,
  Search,
  Filter,
  SlidersHorizontal,
  Clock,
  ChevronRight,
  Heart
} from "lucide-react";
import { motion } from "motion/react";
import { fadeInUp, staggerContainer } from "../lib/animations";

export const NearbyRequests: React.FC = () => {
  const { requests, userDoc, userLocation } = useApp();
  const navigate = useNavigate();

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedUrgency, setSelectedUrgency] = useState<string>("all");
  const [maxDistance, setMaxDistance] = useState<number>(25); // Default max 25km radius
  const [sortBy, setSortBy] = useState<"distance" | "newest" | "urgency">("distance");

  if (!userDoc) return null;

  // Hero's location
  const heroLat = userLocation?.latitude || userDoc.latitude || 28.6139;
  const heroLon = userLocation?.longitude || userDoc.longitude || 77.2090;

  // Categories list for filter chips
  const categories = [
    { label: "All Categories", value: "all" },
    { label: "Blood Donation", value: "blood_donation" },
    { label: "Medicine Pickup", value: "medicine" },
    { label: "Elderly Care", value: "elderly_care" },
    { label: "Emergency Distress", value: "emergency" },
    { label: "Civic Reporting", value: "civic_issue" },
    { label: "Disaster Relief", value: "disaster_relief" }
  ];

  // Map requests, calculate distance, filter, and sort
  const processedRequests = requests
    .filter((r) => r.status === "pending" || r.status === "accepted" || r.status === "in_progress")
    .map((r) => {
      const distance = calculateDistance(heroLat, heroLon, r.latitude, r.longitude);
      return { ...r, distance };
    })
    .filter((r) => {
      // 1. Search term
      const matchesSearch =
        r.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.description.toLowerCase().includes(searchTerm.toLowerCase());
      
      // 2. Category
      const matchesCategory = selectedCategory === "all" || r.category === selectedCategory;

      // 3. Urgency
      const matchesUrgency = selectedUrgency === "all" || r.urgency === selectedUrgency;

      // 4. Distance radius boundary
      const matchesDistance = r.distance <= maxDistance;

      return matchesSearch && matchesCategory && matchesUrgency && matchesDistance;
    });

  // Sort logic
  const sortedRequests = [...processedRequests].sort((a, b) => {
    // SOS / Critical requests are ALWAYS pinned at the absolute top regardless of selected sort
    if (a.urgency === "critical" && b.urgency !== "critical") return -1;
    if (b.urgency === "critical" && a.urgency !== "critical") return 1;

    if (sortBy === "distance") {
      return a.distance - b.distance;
    } else if (sortBy === "newest") {
      return b.createdAt?.seconds - a.createdAt?.seconds || 0;
    } else if (sortBy === "urgency") {
      const urgencyPriority: { [key: string]: number } = { critical: 4, high: 3, medium: 2, low: 1 };
      return (urgencyPriority[b.urgency] || 0) - (urgencyPriority[a.urgency] || 0);
    }
    return 0;
  });

  return (
    <div className="max-w-5xl mx-auto space-y-6 text-left">
      <div>
        <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest block">Response center</span>
        <h2 className="text-2xl font-black text-slate-900 font-display tracking-tight leading-none">
          Browse Nearby Requests
        </h2>
      </div>

      {/* Filter / Sort bar */}
      <Card className="p-5 border border-slate-100 shadow-sm space-y-4">
        {/* Search */}
        <div className="relative">
          <Input
            id="search"
            type="text"
            placeholder="Search aid requests by title, keyword, or community description..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            leftIcon={<Search className="h-4.5 w-4.5 text-slate-400" />}
          />
        </div>

        {/* Sliders and Filters Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
          {/* Distance Slider */}
          <div className="space-y-1.5 text-left">
            <span className="text-xs font-bold text-slate-600 flex justify-between">
              <span>Hyperlocal Radius Limit</span>
              <span className="text-blue-600 font-black">{maxDistance} km</span>
            </span>
            <input
              type="range"
              min="1"
              max="50"
              value={maxDistance}
              onChange={(e) => setMaxDistance(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-blue-600"
            />
          </div>

          {/* Urgency selection */}
          <div className="space-y-1 text-left">
            <span className="text-xs font-bold text-slate-600">Urgency Level</span>
            <select
              value={selectedUrgency}
              onChange={(e) => setSelectedUrgency(e.target.value)}
              className="block w-full rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 cursor-pointer"
            >
              <option value="all">All Priorities</option>
              <option value="critical">Critical / SOS Only</option>
              <option value="high">High Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="low">Low Priority</option>
            </select>
          </div>

          {/* Sorter selection */}
          <div className="space-y-1 text-left">
            <span className="text-xs font-bold text-slate-600">Sort By</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="block w-full rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 cursor-pointer"
            >
              <option value="distance">Proximity (Closest First)</option>
              <option value="newest">Chronology (Newest First)</option>
              <option value="urgency">Urgency (Most Severe First)</option>
            </select>
          </div>
        </div>

        {/* Category Horizontal scroll pills */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide pt-2">
          {categories.map((cat) => (
            <button
              key={cat.value}
              onClick={() => setSelectedCategory(cat.value)}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                selectedCategory === cat.value
                  ? "bg-blue-600 text-white shadow-xs"
                  : "bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </Card>

      {/* Main Stream list */}
      <div className="space-y-4">
        {sortedRequests.length === 0 ? (
          <div className="text-center py-20 bg-white border border-slate-100 rounded-3xl p-6">
            <Compass className="h-16 w-16 text-slate-300 mx-auto mb-3 animate-spin" />
            <h3 className="text-base font-bold text-slate-800">No matching requests nearby</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 leading-normal">
              Try adjusting your radius limit, clearing active search phrases, or toggling priorities to view further away aid requests.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sortedRequests.map((req) => {
              const isCritical = req.urgency === "critical";
              return (
                <Card
                  key={req.id}
                  hoverable
                  onClick={() => navigate(`/request/${req.id}`)}
                  className={`p-5 border text-left flex flex-col justify-between cursor-pointer relative overflow-hidden h-60 ${
                    isCritical
                      ? "border-red-200 shadow-lg shadow-red-50/40"
                      : "border-slate-100"
                  }`}
                >
                  {isCritical && (
                    <div className="absolute top-0 left-0 right-0 h-1 bg-linear-to-r from-red-500 via-pink-500 to-red-500 animate-pulse" />
                  )}

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <Badge variant={isCritical ? "danger" : "purple"} className="capitalize font-bold">
                        {req.category?.replace("_", " ")}
                      </Badge>

                      <div className="flex gap-1.5 items-center">
                        {isCritical && (
                          <span className="flex h-2 w-2 relative">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
                          </span>
                        )}
                        <Badge
                          variant={
                            isCritical
                              ? "danger"
                              : req.urgency === "high"
                              ? "warning"
                              : req.urgency === "medium"
                              ? "primary"
                              : "neutral"
                          }
                          className="capitalize font-extrabold"
                        >
                          {req.urgency}
                        </Badge>
                      </div>
                    </div>

                    <h3 className="text-sm font-bold text-slate-900 line-clamp-1 mb-1 font-display">
                      {req.title}
                    </h3>
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mb-4">
                      {req.description}
                    </p>
                  </div>

                  <div className="pt-3.5 border-t border-slate-50/80 flex items-center justify-between text-[11px] font-bold text-slate-400">
                    <span className="flex items-center gap-1 text-slate-500">
                      <MapPin className="h-3.5 w-3.5 text-blue-600" />
                      {req.distance} km away
                    </span>
                    <Badge variant={req.status === "pending" ? "neutral" : "success"} className="capitalize">
                      {req.status?.replace("_", " ")}
                    </Badge>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
