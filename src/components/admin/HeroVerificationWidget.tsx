import React, { useEffect, useState } from "react";
import { collection, query, where, getDocs, doc, updateDoc } from "firebase/firestore";
import { db } from "../../lib/firebase/config";
import { UserDocument } from "../../types";
import { Badge, Button, Avatar } from "../ui/Kit";
import { Shield, CheckCircle, XCircle } from "lucide-react";

export const HeroVerificationWidget: React.FC = () => {
  const [unverifiedHeroes, setUnverifiedHeroes] = useState<UserDocument[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchQueue = async () => {
    setLoading(true);
    try {
      const q = query(
        collection(db, "users"),
        where("role", "==", "hero"),
        where("verificationStatus", "in", ["pending", "unverified"])
      );
      const snapshot = await getDocs(q);
      const heroes: UserDocument[] = [];
      snapshot.forEach(d => {
        const data = d.data() as UserDocument;
        if (data.verificationStatus !== "verified") {
          heroes.push(data);
        }
      });
      setUnverifiedHeroes(heroes);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
  }, []);

  const handleVerify = async (uid: string) => {
    try {
      await updateDoc(doc(db, "users", uid), {
        verificationStatus: "verified",
        verificationType: "government_id" // hardcoded for demo
      });
      setUnverifiedHeroes(prev => prev.filter(h => h.uid !== uid));
    } catch (e) {
      console.error(e);
    }
  };

  const handleReject = async (uid: string) => {
    try {
      await updateDoc(doc(db, "users", uid), {
        verificationStatus: "rejected"
      });
      setUnverifiedHeroes(prev => prev.filter(h => h.uid !== uid));
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) {
    return <div className="p-6 text-center text-xs text-slate-500 bg-white border border-slate-100 rounded-3xl">Loading verification queue...</div>;
  }

  return (
    <div className="bg-white border border-slate-100 rounded-3xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
        <h3 className="text-md font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <Shield className="h-5 w-5 text-indigo-600" /> Hero Verification Queue
        </h3>
        <Badge variant="neutral" className="font-bold">{unverifiedHeroes.length} Pending</Badge>
      </div>

      {unverifiedHeroes.length === 0 ? (
        <div className="p-8 text-center">
          <CheckCircle className="h-10 w-10 text-emerald-300 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-600">Queue Empty</p>
          <p className="text-xs text-slate-400 mt-1">All heroes have been verified.</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-50">
          {unverifiedHeroes.map(hero => (
            <div key={hero.uid} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50 transition-colors">
              <div className="flex items-center gap-3">
                <Avatar src={hero.photoURL} name={hero.name} size="md" />
                <div>
                  <h4 className="text-sm font-bold text-slate-800">{hero.name}</h4>
                  <p className="text-xs text-slate-500">{hero.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="ghost" onClick={() => handleReject(hero.uid)} leftIcon={<XCircle className="h-4 w-4 text-red-500" />}>
                  Reject
                </Button>
                <Button size="sm" variant="primary" onClick={() => handleVerify(hero.uid)} leftIcon={<CheckCircle className="h-4 w-4" />}>
                  Verify Hero
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
