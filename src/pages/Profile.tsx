import React, { useState } from "react";
import { useApp } from "../contexts/AppContext";
import { Button, Card, Badge, Avatar, Input } from "../components/ui/Kit";
import {
  User,
  Heart,
  Shield,
  Star,
  Award,
  PlusCircle,
  X,
  CheckCircle,
  MapPin,
  Calendar,
  Lock,
  MessageSquare
} from "lucide-react";
import { motion } from "motion/react";
import { fadeInUp, scaleIn } from "../lib/animations";

export const Profile: React.FC = () => {
  const { userDoc, updateProfile, showToast } = useApp();

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(userDoc?.name || "");
  const [phone, setPhone] = useState(userDoc?.phone || "");
  const [bio, setBio] = useState(userDoc?.bio || "");
  const [newSkill, setNewSkill] = useState("");
  const [skills, setSkills] = useState<string[]>(userDoc?.skills || []);
  const [saving, setSaving] = useState(false);

  if (!userDoc) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({
        name,
        phone,
        bio,
        skills
      });
      setEditing(false);
      showToast("Profile details updated!", "success");
    } catch (err) {
      console.error(err);
      showToast("Failed to save updates.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleAddSkill = () => {
    if (!newSkill.trim()) return;
    if (skills.includes(newSkill.trim())) {
      showToast("Skill already added.", "warning");
      return;
    }
    setSkills([...skills, newSkill.trim()]);
    setNewSkill("");
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setSkills(skills.filter((s) => s !== skillToRemove));
  };

  // Mock previous feedback left for hero
  const mockReviews = [
    { reviewer: "Alice G.", rating: 5, text: "Picked up groceries for me and was incredibly polite." },
    { reviewer: "Michael D.", rating: 5, text: "Assisted with road hazard clearing at late hours. Real hero." }
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6 text-left">
      <div>
        <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest block">User Identity</span>
        <h2 className="text-2xl font-black text-slate-900 font-display tracking-tight leading-none">
          My Account Profile
        </h2>
      </div>

      {/* Profile banner & main details */}
      <Card className="p-0 border border-slate-100 shadow-sm overflow-hidden relative">
        <div className="h-32 bg-linear-to-r from-blue-600 via-sky-600 to-indigo-700 w-full" />

        <div className="p-6 relative">
          <div className="absolute -top-16 left-6">
            <Avatar src={userDoc.photoURL} name={userDoc.name} size="xl" className="border-4 border-white" />
          </div>

          <div className="pl-32 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 min-h-[64px]">
            <div>
              <h3 className="text-xl font-bold text-slate-900 font-display flex items-center gap-2">
                {userDoc.name}
                {userDoc.isVerified && (
                  <CheckCircle className="h-5 w-5 text-emerald-500 fill-emerald-50" />
                )}
              </h3>
              <div className="flex gap-2 items-center mt-1">
                <Badge variant={userDoc.role === "hero" ? "purple" : "primary"} className="capitalize font-bold text-[10px]">
                  {userDoc.role === "hero" ? "Community Hero" : userDoc.role}
                </Badge>
                <span className="text-xs text-slate-400 font-semibold flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  India
                </span>
              </div>
            </div>

            {!editing && (
              <Button onClick={() => setEditing(true)} size="sm">
                Edit Profile
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Main grids */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Statistics panel */}
        <div className="space-y-4 col-span-1">
          <Card className="p-5 border border-slate-100 text-left space-y-4">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider pb-2 border-b border-slate-50">
              Contribution Stats
            </h4>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100/50">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Points</span>
                <span className="text-lg font-black text-slate-800 font-display">{userDoc.heroPoints || 0}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100/50">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Trust Score</span>
                <span className="text-lg font-black text-slate-800 font-display flex items-center gap-1">
                  {userDoc.trustScore || "5.0"} <Star className="h-4.5 w-4.5 text-amber-500 fill-amber-500" />
                </span>
              </div>
            </div>

            <div className="pt-2 text-xs text-slate-400 font-semibold flex items-center gap-2">
              <Calendar className="h-4 w-4 text-blue-600" />
              <span>Enrolled: June 2026</span>
            </div>
          </Card>

          {/* Verification Badges */}
          <Card className="p-5 border border-slate-100 space-y-3">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider pb-2 border-b border-slate-50">
              Identity Seals
            </h4>
            <div className="flex gap-2">
              <Badge variant="success" className="text-[9px] font-extrabold flex gap-1 items-center">
                <CheckCircle className="h-3 w-3" /> EMAIL VERIFIED
              </Badge>
              {userDoc.verificationType && (
                <Badge variant="purple" className="text-[9px] font-extrabold flex gap-1 items-center capitalize">
                  <Award className="h-3 w-3" /> {userDoc.verificationType.replace("_", " ")}
                </Badge>
              )}
            </div>
          </Card>

          {/* Gamification Badges (Feature 15) */}
          {userDoc.role === "hero" && (
            <Card className="p-5 border border-slate-100 space-y-3">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider pb-2 border-b border-slate-50">
                Hero Achievements
              </h4>
              <div className="flex flex-wrap gap-2">
                {userDoc.badges && userDoc.badges.length > 0 ? (
                  userDoc.badges.map((badgeId: string) => (
                    <Badge key={badgeId} variant="primary" className="text-[9px] font-extrabold flex gap-1 items-center capitalize">
                      <Star className="h-3 w-3" /> {badgeId.replace("_", " ")}
                    </Badge>
                  ))
                ) : (
                  <span className="text-xs text-slate-400">No badges yet. Start rescuing!</span>
                )}
              </div>
            </Card>
          )}
        </div>

        {/* Edit Form or Bio display */}
        <div className="col-span-1 md:col-span-2">
          {editing ? (
            <Card className="p-6 border border-slate-100 shadow-xl text-left">
              <form onSubmit={handleSave} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Edit Name"
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                  <Input
                    label="Phone Number"
                    id="phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-slate-700">Bio Statement</label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Provide a short intro about yourself"
                    className="w-full h-24 p-3 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 resize-none transition-all"
                  />
                </div>

                {/* Hero Skills Setup */}
                {userDoc.role === "hero" && (
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-slate-700">
                      My Capabilities / Specialties
                    </label>
                    <div className="flex gap-2">
                      <Input
                        id="newSkill"
                        value={newSkill}
                        onChange={(e) => setNewSkill(e.target.value)}
                        placeholder="E.g., First Aid, CPR, Medical Delivery..."
                      />
                      <Button type="button" onClick={handleAddSkill} size="sm" className="shrink-0 h-11 self-end">
                        Add
                      </Button>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-2">
                      {skills.map((skill) => (
                        <span
                          key={skill}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold"
                        >
                          {skill}
                          <button
                            type="button"
                            onClick={() => handleRemoveSkill(skill)}
                            className="text-slate-400 hover:text-slate-600 transition-colors"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-slate-50 flex justify-end gap-3">
                  <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" isLoading={saving}>
                    Save Details
                  </Button>
                </div>
              </form>
            </Card>
          ) : (
            <Card className="p-6 border border-slate-100 space-y-6 text-left">
              <div>
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider pb-1 border-b border-slate-50">
                  Bio / Identity statement
                </h4>
                <p className="text-xs text-slate-500 mt-3 leading-relaxed font-semibold">
                  {userDoc.bio || "No biography statement added yet."}
                </p>
              </div>

              {/* Skills Tags List */}
              {userDoc.role === "hero" && (
                <div>
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider pb-1 border-b border-slate-50">
                    Specialist capabilities
                  </h4>
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {skills.length === 0 ? (
                      <span className="text-xs text-slate-400">No skill tags listed.</span>
                    ) : (
                      skills.map((s) => (
                        <Badge key={s} variant="purple" className="text-[10px] font-extrabold">
                          {s}
                        </Badge>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Mock ratings/feedback lists */}
              {userDoc.role === "hero" && (
                <div>
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider pb-1 border-b border-slate-50">
                    Hero Reviews
                  </h4>
                  <div className="space-y-3 mt-3">
                    {mockReviews.map((rev, idx) => (
                      <div key={idx} className="p-3 bg-slate-50 rounded-2xl border border-slate-100/50 flex flex-col gap-1 text-xs">
                        <div className="flex justify-between font-bold">
                          <span>{rev.reviewer}</span>
                          <span className="flex items-center gap-1 text-amber-500 font-extrabold">
                            <Star className="h-3.5 w-3.5 fill-amber-500" /> {rev.rating}.0
                          </span>
                        </div>
                        <p className="text-slate-500 leading-normal font-medium">{rev.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          )}
        </div>

      </div>
    </div>
  );
};
