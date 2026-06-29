import React, { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle, Navigation } from "lucide-react";
import { usePanicAlert } from "../../hooks/usePanicAlert";
import { useApp } from "../../contexts/AppContext";
import { Badge, Button } from "../ui/Kit";

export const PanicAlertsAdminWidget: React.FC = () => {
  const { activeAlerts, subscribeToPanicAlerts, acknowledgePanic } = usePanicAlert();
  const { userDoc } = useApp();

  useEffect(() => {
    const unsub = subscribeToPanicAlerts();
    return () => unsub();
  }, []);

  if (activeAlerts.length === 0) {
    return (
      <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600">
            <CheckCircle className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-emerald-900">Zero Active Panic Alerts</h4>
            <p className="text-xs text-emerald-700">All heroes are currently safe in the field.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-red-200 rounded-3xl overflow-hidden shadow-sm">
      <div className="bg-red-600 px-5 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-white">
          <AlertTriangle className="h-5 w-5 animate-pulse" />
          <h3 className="text-sm font-bold uppercase tracking-wider">Active Hero Panic Alerts</h3>
        </div>
        <span className="bg-white text-red-600 font-bold px-2 py-0.5 rounded text-[10px]">
          {activeAlerts.length} CRITICAL
        </span>
      </div>

      <div className="divide-y divide-slate-100">
        {activeAlerts.map(alert => (
          <div key={alert.id} className="p-4 hover:bg-slate-50 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h4 className="text-sm font-bold text-slate-800">{alert.heroName}</h4>
                <Badge variant={alert.status === "active" ? "danger" : "warning"} className="text-[9px] uppercase">
                  {alert.status}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 flex items-center gap-1.5 font-mono">
                <Navigation className="h-3 w-3" /> {alert.address}
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              <a 
                href={`https://www.google.com/maps/search/?api=1&query=${alert.latitude},${alert.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-colors"
              >
                Track
              </a>
              {alert.status === "active" && (
                <Button 
                  size="sm" 
                  variant="primary"
                  onClick={() => userDoc && acknowledgePanic(alert.id, userDoc.uid)}
                >
                  Acknowledge
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
