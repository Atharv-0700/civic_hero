import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useApp } from "../../contexts/AppContext";
import { Avatar, Badge, Button } from "../ui/Kit";
import {
  Home,
  PlusCircle,
  MapPin,
  MessageSquare,
  Trophy,
  User,
  Bell,
  LogOut,
  ShieldAlert,
  Menu,
  X,
  Compass,
  CheckCircle,
  AlertTriangle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { rotateWiggle, scaleIn, fadeInUp } from "../../lib/animations";
import { useDisasterMode } from "../../hooks/useDisasterMode";
import { DisasterBanner } from "../disaster/DisasterBanner";
import { OfflineBanner } from "./OfflineBanner";

export const DashboardLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { userDoc, logout, notifications, unreadNotificationsCount, markNotificationRead, markAllNotificationsRead } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  const { isActive: isDisasterActive, activeDisaster } = useDisasterMode();

  if (!userDoc) return null;

  const role = userDoc.role;

  // Define navigation menus based on role
  const citizenMenu = [
    { name: "Dashboard", path: "/dashboard", icon: Home },
    { name: "Request Help", path: "/create-request", icon: PlusCircle },
    { name: "My Requests", path: "/dashboard?tab=requests", icon: CheckCircle },
    { name: "Community Map", path: "/map", icon: MapPin },
    { name: "Ranks & Badges", path: "/leaderboard", icon: Trophy },
    { name: "My Profile", path: "/profile", icon: User }
  ];

  const heroMenu = [
    { name: "Hero Dashboard", path: "/dashboard", icon: Home },
    { name: "Nearby Requests", path: "/nearby-requests", icon: Compass },
    { name: "Community Map", path: "/map", icon: MapPin },
    { name: "Hero Leaderboard", path: "/leaderboard", icon: Trophy },
    { name: "My Profile", path: "/profile", icon: User }
  ];

  const adminMenu = [
    { name: "Admin Home", path: "/dashboard", icon: Home },
    { name: "All Requests", path: "/nearby-requests", icon: Compass },
    { name: "Platform Map", path: "/map", icon: MapPin },
    { name: "Global Ranks", path: "/leaderboard", icon: Trophy },
    { name: "User Base", path: "/profile", icon: User }
  ];

  const activeMenu = role === "admin" ? adminMenu : role === "hero" ? heroMenu : citizenMenu;

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-slate-50/50 text-slate-800 flex flex-col md:flex-row antialiased">
      {/* --- DESKTOP SIDEBAR --- */}
      <aside className="hidden md:flex flex-col w-64 bg-slate-900 text-slate-300 shrink-0 sticky top-0 h-screen z-20 shadow-lg">
        <div className="p-6 flex items-center gap-3 border-b border-slate-800 mb-6">
          <div className="h-9 w-9 rounded-xl bg-indigo-500 flex items-center justify-center text-white font-bold shadow-md shadow-indigo-500/20">
            <ShieldAlert className="h-4.5 w-4.5" />
          </div>
          <div>
            <h1 className="text-md font-bold tracking-tight text-white font-display">
              Civic Hero
            </h1>
            <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest block leading-none mt-0.5">
              SENTINELOS CORE
            </span>
          </div>
        </div>

        {/* User Card inside Sidebar */}
        <div className="bg-slate-800/40 p-3 rounded-2xl flex items-center gap-3 mb-6 border border-slate-800/50 mx-4">
          <Avatar src={userDoc.photoURL} name={userDoc.name} size="sm" />
          <div className="min-w-0 flex-1 text-left">
            <h4 className="text-xs font-bold text-white truncate leading-tight">
              {userDoc.name}
            </h4>
            <span className="text-[10px] font-semibold text-slate-400 capitalize">
              {userDoc.role === "hero" ? "Community Hero" : userDoc.role}
            </span>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-4 space-y-1">
          {activeMenu.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path || (item.path !== "/dashboard" && location.pathname.startsWith(item.path));
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
                  isActive
                    ? "bg-slate-800 text-white font-bold"
                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${isActive ? "bg-indigo-400" : "bg-transparent"}`} />
                <Icon className={`h-4 w-4 shrink-0 ${isActive ? "text-indigo-400" : "text-slate-500"}`} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* Sidebar Status Footer */}
        <div className="px-6 py-4 border-t border-slate-800 text-left">
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">System Integrity</div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">Response Node</span>
            <span className="text-emerald-400 font-bold flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              100% Active
            </span>
          </div>
        </div>

        {/* Footer Log out */}
        <div className="p-4 border-t border-slate-800">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-400 hover:bg-red-950/40 hover:text-red-400 transition-all duration-150 w-full cursor-pointer"
          >
            <LogOut className="h-4 w-4 shrink-0 text-slate-500" />
            Log Out
          </button>
        </div>
      </aside>

      {/* --- MAIN INTERFACE VIEW WRAPPER --- */}
      <div className="flex-1 flex flex-col min-w-0 relative">
        <OfflineBanner />
        
        {isDisasterActive && activeDisaster && (
          <DisasterBanner disaster={activeDisaster} />
        )}
        
        {/* --- STICKY TOP NAVBAR --- */}
        <header className="bg-white border-b border-slate-200 h-16 px-4 md:px-8 flex items-center justify-between sticky top-0 z-30 shadow-xs">
          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>

          {/* Page Title or Brand Label on Mobile */}
          <div className="flex items-center gap-2 md:hidden">
            <div className="h-8 w-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
              <ShieldAlert className="h-4 w-4" />
            </div>
            <span className="text-sm font-bold tracking-tight text-slate-900 font-display">
              Civic Hero
            </span>
          </div>

          <div className="hidden md:flex items-center gap-4">
            <div className="text-left">
              <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider leading-none">OPERATION RADAR</span>
              <h2 className="text-sm font-bold text-slate-800 font-display mt-0.5">
                {role === "admin" && "Platform Administration Hub"}
                {role === "hero" && "Hero Response Console"}
                {role === "citizen" && "Citizen Control Dashboard"}
              </h2>
            </div>
            <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[9px] font-bold rounded border border-emerald-100 tracking-wider">
              ONLINE
            </span>
          </div>

          {/* Action controls (Bell icon & Dropdowns) */}
          <div className="flex items-center gap-3.5 relative">
            <div className="hidden lg:block text-right pr-2">
              <div className="text-[9px] text-slate-400 font-bold uppercase tracking-wider leading-none">LAST SYSTEM SYNC</div>
              <div className="text-[10px] font-mono font-medium text-slate-600 mt-1">
                {new Date().toISOString().replace('T', ' ').substring(0, 19)} UTC
              </div>
            </div>
            
            {/* Quick Urgent Beacon for Citizens */}
            {role === "citizen" && (
              <Button
                variant="danger"
                size="sm"
                className="font-bold tracking-tight hidden sm:flex shadow-xs shadow-red-100"
                onClick={() => navigate("/create-request")}
                leftIcon={<AlertTriangle className="h-3.5 w-3.5" />}
              >
                Post Urgent Help
              </Button>
            )}

            {/* Notifications Bell */}
            <div className="relative">
              <motion.button
                onClick={() => setNotifOpen(!notifOpen)}
                animate={unreadNotificationsCount > 0 ? "animate" : ""}
                variants={rotateWiggle}
                className="p-2.5 rounded-xl hover:bg-slate-50 text-slate-500 cursor-pointer transition-colors relative"
              >
                <Bell className="h-5 w-5" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute top-1 right-1 h-4.5 min-w-4.5 px-1 bg-red-500 border-2 border-white text-[10px] text-white font-extrabold rounded-full flex items-center justify-center">
                    {unreadNotificationsCount}
                  </span>
                )}
              </motion.button>

              {/* Notification dropdown overlay */}
              <AnimatePresence>
                {notifOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                    <motion.div
                      variants={scaleIn}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      className="absolute right-0 mt-2 w-80 bg-white border border-slate-100 rounded-2xl shadow-xl z-50 p-4 max-h-[400px] overflow-y-auto"
                    >
                      <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
                        <span className="text-xs font-bold text-slate-900">Notifications</span>
                        <button
                          onClick={markAllNotificationsRead}
                          className="text-[10px] text-indigo-600 hover:underline font-semibold cursor-pointer"
                        >
                          Mark all read
                        </button>
                      </div>

                      <div className="space-y-3">
                        {notifications.length === 0 ? (
                          <div className="text-center py-6 text-slate-400 text-xs">
                            No notifications yet.
                          </div>
                        ) : (
                          notifications.map((n) => (
                            <div
                              key={n.id}
                              onClick={() => {
                                markNotificationRead(n.id);
                                setNotifOpen(false);
                                if (n.relatedId) {
                                  if (n.type === "new_message") {
                                    navigate(`/chat/${n.relatedId}`);
                                  } else {
                                    navigate(`/request/${n.relatedId}`);
                                  }
                                }
                              }}
                              className={`p-2.5 rounded-xl transition-all hover:bg-slate-50 cursor-pointer text-xs ${
                                !n.isRead ? "bg-indigo-50/50 border-l-3 border-indigo-500" : ""
                              }`}
                            >
                              <div className="flex justify-between items-start gap-2 mb-1">
                                <span className="font-bold text-slate-800">{n.title}</span>
                                {!n.isRead && <span className="h-1.5 w-1.5 bg-indigo-600 rounded-full shrink-0" />}
                              </div>
                              <p className="text-slate-500 leading-normal">{n.body}</p>
                            </div>
                          ))
                        )}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            <Link to="/profile">
              <Avatar src={userDoc.photoURL} name={userDoc.name} size="sm" className="hover:scale-105 transition-transform" />
            </Link>
          </div>
        </header>

        {/* --- MOBILE COLLAPSED MENU --- */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <>
              <div className="fixed inset-0 bg-slate-900/40 z-40 md:hidden" onClick={() => setMobileMenuOpen(false)} />
              <motion.div
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                className="fixed inset-y-0 left-0 w-64 bg-white z-50 p-5 flex flex-col md:hidden border-r border-slate-100"
              >
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white">
                      <ShieldAlert className="h-4.5 w-4.5" />
                    </div>
                    <span className="text-md font-bold tracking-tight text-slate-900 font-display">
                      Civic Hero
                    </span>
                  </div>
                  <button onClick={() => setMobileMenuOpen(false)} className="p-1 rounded-lg hover:bg-slate-100">
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <nav className="flex-1 space-y-1">
                  {activeMenu.map((item) => {
                    const Icon = item.icon;
                    const isActive = location.pathname === item.path;
                    return (
                      <Link
                        key={item.name}
                        to={item.path}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold transition-all duration-150 ${
                          isActive
                            ? "bg-indigo-50 text-indigo-700 font-bold"
                            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                        }`}
                      >
                        <Icon className={`h-4.5 w-4.5 ${isActive ? "text-indigo-600" : "text-slate-400"}`} />
                        {item.name}
                      </Link>
                    );
                  })}
                </nav>

                <button
                  onClick={handleLogout}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold text-slate-500 hover:bg-red-50 hover:text-red-600 transition-all duration-150 w-full mt-auto cursor-pointer"
                >
                  <LogOut className="h-4.5 w-4.5 shrink-0" />
                  Log Out
                </button>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* --- MAIN ROUTE CONTENT CONTAINER --- */}
        <main className="flex-grow p-4 md:p-8 overflow-y-auto pb-24 md:pb-8">
          <motion.div
            key={location.pathname}
            variants={fadeInUp}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            {children}
          </motion.div>
        </main>

        {/* --- MOBILE BOTTOM TAB NAV --- */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-slate-100 flex items-center justify-around px-2 z-40 shadow-lg">
          {activeMenu.slice(0, 5).map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path || (item.path !== "/dashboard" && location.pathname.startsWith(item.path));
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-3 rounded-lg text-slate-500 transition-all ${
                  isActive ? "text-indigo-600 font-bold" : "text-slate-400 hover:text-slate-600"
                }`}
              >
                <Icon className={`h-5 w-5 ${isActive ? "text-indigo-600" : "text-slate-400"}`} />
                <span className="text-[9px] font-medium tracking-tight truncate max-w-[60px]">
                  {item.name.split(" ")[0]}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
