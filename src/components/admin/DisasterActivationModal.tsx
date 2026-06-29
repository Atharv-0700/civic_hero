import React, { useState } from "react";
import { X, ShieldAlert, AlertTriangle } from "lucide-react";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../../lib/firebase/config";
import { Button } from "../ui/Kit";
import { DisasterType } from "../../types/advanced.types";
import { useApp } from "../../contexts/AppContext";

interface DisasterActivationModalProps {
  onClose: () => void;
}

export const DisasterActivationModal: React.FC<DisasterActivationModalProps> = ({ onClose }) => {
  const { userDoc } = useApp();
  const [type, setType] = useState<DisasterType>("earthquake");
  const [title, setTitle] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleActivate = async () => {
    if (!title) return alert("Please enter a title");
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, "disasters"), {
        title,
        type,
        description: `${title} response coordination is active.`,
        severity: "emergency",
        affectedAreas: ["Primary response sector"],
        centerLatitude: 28.6139,
        centerLongitude: 77.2090,
        radiusKm: 12,
        isActive: true,
        activatedBy: userDoc?.uid || "system",
        activatedAt: serverTimestamp(),
        deactivatedAt: null,
        dangerZones: [
          {
            id: "z1",
            type: "danger",
            label: "Primary Impact Zone",
            reason: "Structural instability",
            coordinates: [
              { lat: 1.352, lng: 103.819 },
              { lat: 1.355, lng: 103.821 },
              { lat: 1.351, lng: 103.825 }
            ]
          }
        ],
        safeZones: [
          {
            id: "s1",
            type: "safe",
            label: "North Safe Camp",
            reason: "Cleared by emergency services",
            coordinates: [
              { lat: 1.362, lng: 103.810 },
              { lat: 1.365, lng: 103.815 },
              { lat: 1.361, lng: 103.818 }
            ]
          }
        ],
        shelters: [
          {
            id: "sh1",
            type: "shelter",
            name: "Community Hall Shelter",
            address: "123 Safe St",
            latitude: 1.363,
            longitude: 103.814,
            capacity: 500,
            currentOccupancy: 120,
            contactPhone: "911",
            isOperational: true,
            facilities: ["beds", "water", "electricity"]
          }
        ],
        reliefCamps: [
          {
            id: "rc1",
            type: "relief_camp",
            name: "Central Relief Camp",
            address: "Civic Center Annex",
            latitude: 28.621,
            longitude: 77.216,
            capacity: 800,
            currentOccupancy: 210,
            contactPhone: "108",
            isOperational: true,
            facilities: ["blankets", "charging", "registration"]
          }
        ],
        medicalCamps: [
          {
            id: "mc1",
            type: "medical_camp",
            name: "Mobile Medical Camp",
            address: "Sector Medical Ground",
            latitude: 28.619,
            longitude: 77.221,
            capacity: 120,
            currentOccupancy: 25,
            contactPhone: "108",
            isOperational: true,
            facilities: ["first aid", "triage", "ambulance"]
          }
        ],
        foodCamps: [
          {
            id: "fc1",
            type: "food_camp",
            name: "Community Food Camp",
            address: "North School Kitchen",
            latitude: 28.626,
            longitude: 77.212,
            capacity: 600,
            currentOccupancy: 180,
            contactPhone: "108",
            isOperational: true,
            facilities: ["meals", "water", "infant supplies"]
          }
        ],
        evacuationRoutes: [
          {
            id: "ev1",
            name: "Highway 1 Northbound",
            destination: "North Safe Camp",
            estimatedTime: "45 mins",
            waypoints: [
              { lat: 1.353, lng: 103.820 },
              { lat: 1.363, lng: 103.814 }
            ]
          }
        ],
        updatedAt: serverTimestamp()
      });
      onClose();
    } catch (e) {
      console.error(e);
      alert("Failed to activate disaster mode");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl relative">
        <button onClick={onClose} className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600">
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="h-12 w-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800">Activate Disaster Mode</h2>
            <p className="text-xs text-slate-500">Initiate global protocol across all nodes.</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Disaster Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as DisasterType)}
              className="w-full border-2 border-slate-100 rounded-xl px-4 py-3 text-sm focus:border-red-500 outline-none transition-colors"
            >
              <option value="earthquake">Earthquake</option>
              <option value="flood">Flood</option>
              <option value="fire">Fire</option>
              <option value="cyclone">Cyclone</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Disaster Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Magnitude 7.2 Earthquake - Sector C"
              className="w-full border-2 border-slate-100 rounded-xl px-4 py-3 text-sm focus:border-red-500 outline-none transition-colors"
            />
          </div>

          <div className="bg-red-50 p-4 rounded-xl border border-red-100 text-xs text-red-800 leading-relaxed">
            <strong className="mb-1 flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5" /> Emergency broadcast
            </strong>
            Activating this mode will trigger loud push notifications to all users, alter routing engines to avoid danger zones, and expose shelter coordinate vectors.
          </div>

          <Button
            onClick={handleActivate}
            isLoading={isSubmitting}
            variant="danger"
            className="w-full py-4 text-sm uppercase tracking-wider"
          >
            CONFIRM & ACTIVATE PROTOCOL
          </Button>
        </div>
      </div>
    </div>
  );
};
