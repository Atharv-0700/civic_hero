import React, { useState } from "react";
import { X, MapPin, Phone, ShieldAlert, Navigation, Home, Cross, Utensils, AlertTriangle } from "lucide-react";
import { DisasterDocument, DisasterLocation } from "../../types/advanced.types";
import { useApp } from "../../contexts/AppContext";
import { doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../../lib/firebase/config";
import { Button } from "../ui/Kit";

interface DisasterDashboardProps {
  disaster: DisasterDocument;
  onClose: () => void;
}

export const DisasterDashboard: React.FC<DisasterDashboardProps> = ({ disaster, onClose }) => {
  const { userDoc } = useApp();
  const [activeTab, setActiveTab] = useState<"shelters" | "relief" | "medical" | "food" | "danger" | "safe" | "evacuation">("shelters");

  const isAdmin = userDoc?.role === "admin";

  const handleDeactivate = async () => {
    if (confirm("Are you sure you want to deactivate Disaster Mode?")) {
      try {
        await updateDoc(doc(db, "disasters", disaster.id), {
          isActive: false,
          deactivatedAt: serverTimestamp()
        });
        onClose();
      } catch (err) {
        console.error("Failed to deactivate", err);
      }
    }
  };

  const LocationCard: React.FC<{ loc: DisasterLocation }> = ({ loc }) => (
    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
      <div className="flex justify-between items-start mb-2">
        <h4 className="font-bold text-slate-800">{loc.name}</h4>
        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
          loc.isOperational ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
        }`}>
          {loc.isOperational ? "Operational" : "Closed"}
        </span>
      </div>
      <p className="text-xs text-slate-500 mb-3 flex items-start gap-1">
        <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5" /> {loc.address}
      </p>
      
      <div className="space-y-3">
        <div className="bg-slate-50 p-2 rounded-lg">
          <div className="flex justify-between text-[10px] font-bold text-slate-500 mb-1">
            <span>Capacity</span>
            <span>{loc.currentOccupancy} / {loc.capacity}</span>
          </div>
          <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
            <div 
              className={`h-full ${loc.currentOccupancy / loc.capacity > 0.9 ? "bg-red-500" : "bg-blue-500"}`}
              style={{ width: `${Math.min(100, (loc.currentOccupancy / loc.capacity) * 100)}%` }}
            />
          </div>
        </div>

        <div className="flex gap-2">
          <a 
            href={`tel:${loc.contactPhone}`}
            className="flex-1 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
          >
            <Phone className="h-3.5 w-3.5" /> Call
          </a>
          <a 
            href={`https://www.google.com/maps/dir/?api=1&destination=${loc.latitude},${loc.longitude}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
          >
            <Navigation className="h-3.5 w-3.5" /> Directions
          </a>
        </div>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-100 overflow-hidden">
      {/* Header */}
      <div className="bg-red-600 text-white px-4 py-6 shadow-md relative shrink-0">
        <button onClick={onClose} className="absolute top-4 right-4 p-2 bg-black/20 hover:bg-black/30 rounded-full transition-colors">
          <X className="h-5 w-5" />
        </button>
        <div className="max-w-7xl mx-auto flex items-center gap-4">
          <div className="h-12 w-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
            <ShieldAlert className="h-7 w-7 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-red-900/50 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">
                {disaster.severity} Severity
              </span>
              <span className="text-red-200 text-xs">
                Active since {disaster.activatedAt?.toDate?.().toLocaleDateString() || "recently"}
              </span>
            </div>
            <h1 className="text-2xl font-black tracking-tight">{disaster.title}</h1>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="bg-white border-b border-slate-200 shrink-0 overflow-x-auto hide-scrollbar">
        <div className="max-w-7xl mx-auto flex px-4">
          {[
            { id: "shelters", label: "Shelters", icon: Home },
            { id: "relief", label: "Relief Camps", icon: ShieldAlert },
            { id: "medical", label: "Medical", icon: Cross },
            { id: "food", label: "Food Camps", icon: Utensils },
            { id: "danger", label: "Danger Zones", icon: ShieldAlert },
            { id: "safe", label: "Safe Zones", icon: ShieldAlert },
            { id: "evacuation", label: "Evacuation", icon: Navigation },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-bold border-b-2 whitespace-nowrap transition-colors ${
                activeTab === tab.id ? "border-red-600 text-red-600" : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <tab.icon className="h-4 w-4" /> {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          
          {activeTab === "shelters" && disaster.shelters?.map((loc) => <LocationCard key={loc.id} loc={loc} />)}
          {activeTab === "relief" && disaster.reliefCamps?.map((loc) => <LocationCard key={loc.id} loc={loc} />)}
          {activeTab === "medical" && disaster.medicalCamps?.map((loc) => <LocationCard key={loc.id} loc={loc} />)}
          {activeTab === "food" && disaster.foodCamps?.map((loc) => <LocationCard key={loc.id} loc={loc} />)}
          
          {activeTab === "danger" && disaster.dangerZones?.map((zone) => (
            <div key={zone.id} className="bg-red-50 p-4 rounded-xl border border-red-200">
              <h4 className="font-bold text-red-800 mb-1 flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4" /> AVOID THIS AREA
              </h4>
              <p className="text-red-700 font-medium text-sm mb-2">{zone.label}</p>
              <p className="text-red-600/80 text-xs">{zone.reason}</p>
            </div>
          ))}

          {activeTab === "safe" && disaster.safeZones?.map((zone) => (
            <div key={zone.id} className="bg-green-50 p-4 rounded-xl border border-green-200">
              <h4 className="font-bold text-green-800 mb-1 flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4" /> Safe Zone
              </h4>
              <p className="text-green-700 font-medium text-sm mb-2">{zone.label}</p>
              <p className="text-green-600/80 text-xs">{zone.reason}</p>
            </div>
          ))}

          {activeTab === "evacuation" && disaster.evacuationRoutes?.map((route) => (
            <div key={route.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <h4 className="font-bold text-slate-800 mb-1">{route.name}</h4>
              <div className="flex justify-between text-xs text-slate-500 mb-3 pb-3 border-b border-slate-100">
                <span>Dest: {route.destination}</span>
                <span>{route.estimatedTime}</span>
              </div>
              <a 
                href={`https://www.google.com/maps/dir/?api=1&destination=${route.waypoints[route.waypoints.length-1].lat},${route.waypoints[route.waypoints.length-1].lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
              >
                <Navigation className="h-4 w-4" /> Start Navigation
              </a>
            </div>
          ))}

          {((activeTab === "shelters" && !disaster.shelters?.length) ||
            (activeTab === "relief" && !disaster.reliefCamps?.length) ||
            (activeTab === "medical" && !disaster.medicalCamps?.length) ||
            (activeTab === "food" && !disaster.foodCamps?.length) ||
            (activeTab === "danger" && !disaster.dangerZones?.length) ||
            (activeTab === "safe" && !disaster.safeZones?.length) ||
            (activeTab === "evacuation" && !disaster.evacuationRoutes?.length)) && (
            <div className="col-span-full py-12 text-center text-slate-400">
              <p>No locations registered for this category.</p>
            </div>
          )}

        </div>
      </div>

      {isAdmin && (
        <div className="bg-white border-t border-slate-200 p-4 shrink-0">
          <div className="max-w-7xl mx-auto flex justify-end">
            <Button variant="danger" onClick={handleDeactivate}>
              Deactivate Disaster Mode
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
