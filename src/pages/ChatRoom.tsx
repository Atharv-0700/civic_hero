import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useApp } from "../contexts/AppContext";
import { Card, Avatar, Button, Spinner } from "../components/ui/Kit";
import {
  Send,
  Image as ImageIcon,
  ArrowLeft,
  X,
  Sparkles,
  Heart,
  Compass,
  Check,
  CheckCheck,
  Phone
} from "lucide-react";
import { motion } from "motion/react";
import { fadeInUp } from "../lib/animations";

export const ChatRoom: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const {
    userDoc,
    chats,
    activeMessages,
    activeChatId,
    setActiveChatId,
    sendMessage,
    showToast
  } = useApp();

  const [inputText, setInputText] = useState("");
  const [imageURL, setImageURL] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Set active chat ID on mount
  useEffect(() => {
    if (id) {
      setActiveChatId(id);
    }
    return () => setActiveChatId(null);
  }, [id]);

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeMessages]);

  if (!userDoc) return null;

  // Find current chat session
  const chat = chats.find((c) => c.id === id);

  if (!chat) {
    return (
      <div className="text-center py-20 bg-white border border-slate-100 rounded-3xl p-6 max-w-md mx-auto">
        <Spinner size="lg" className="mb-4" />
        <p className="text-xs text-slate-500">
          Syncing coordinator session channel. If it hangs, please go back to listings.
        </p>
        <Button onClick={() => navigate("/dashboard")} className="mt-4" size="sm">
          Go to Dashboard
        </Button>
      </div>
    );
  }

  // Find partner details (the other user in participants array)
  const partnerId = chat.participants.find((uid) => uid !== userDoc.uid) || "";
  
  // Create beautiful display name for coordinator partner
  const isHeroMode = userDoc.role === "hero";
  const partnerRoleName = isHeroMode ? "Citizen" : "Community Hero";
  const partnerDisplayName = isHeroMode ? "Citizen Coordinator" : "Assigned Hero";

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() && !imageURL) return;

    setSending(true);
    try {
      await sendMessage(chat.requestId, partnerId, inputText, imageURL);
      setInputText("");
      setImageURL(null);
    } catch (err) {
      console.error(err);
      showToast("Message failed to send.", "error");
    } finally {
      setSending(false);
    }
  };

  // Base64 image attachment in chat
  const handleImageAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 1.5 * 1024 * 1024) {
      showToast("Files must be smaller than 1.5MB.", "warning");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setImageURL(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="max-w-4xl mx-auto h-[82vh] flex flex-col border border-slate-100 bg-white rounded-3xl overflow-hidden shadow-xl text-left">
      
      {/* Chat header */}
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50 shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 cursor-pointer"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          
          <Avatar
            src={`https://api.dicebear.com/7.x/bottts/svg?seed=${partnerId}`}
            name={partnerDisplayName}
            size="sm"
            isOnline={true}
          />

          <div>
            <h4 className="text-xs font-bold text-slate-800 leading-none">{partnerDisplayName}</h4>
            <span className="text-[9px] text-slate-400 font-bold block mt-1 uppercase tracking-widest">{partnerRoleName}</span>
          </div>
        </div>

        {/* Quick shortcut to Request Details */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate(`/request/${chat.requestId}`)}
          className="text-xs font-semibold py-1 px-2.5"
          leftIcon={<Compass className="h-3.5 w-3.5 text-blue-600" />}
        >
          View Case
        </Button>
      </div>

      {/* Message stream area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/30">
        {activeMessages.length === 0 ? (
          <div className="text-center py-20 text-slate-400 text-xs">
            No messages sent yet. Send a greetings to start coordinating.
          </div>
        ) : (
          activeMessages.map((msg) => {
            const isMe = msg.senderId === userDoc.uid;
            
            return (
              <div
                key={msg.id}
                className={`flex ${isMe ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[70%] p-3 rounded-2xl text-xs relative ${
                    isMe
                      ? "bg-blue-600 text-white rounded-br-none shadow-xs"
                      : "bg-white text-slate-800 border border-slate-100 rounded-bl-none shadow-xs"
                  }`}
                >
                  {/* Photo attached message */}
                  {msg.imageURL && (
                    <img
                      src={msg.imageURL}
                      alt="Chat upload"
                      className="rounded-xl overflow-hidden mb-2 max-h-48 w-full object-cover border border-slate-100"
                    />
                  )}
                  
                  {msg.message && <p className="leading-relaxed whitespace-pre-line font-medium">{msg.message}</p>}

                  {/* Read indicator tick and relative timestamp */}
                  <div className="mt-1 flex items-center justify-end gap-1 text-[9px] opacity-75 font-bold">
                    <span>
                      {msg.timestamp?.seconds 
                        ? new Date(msg.timestamp.seconds * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                        : "Just now"}
                    </span>
                    {isMe && (
                      msg.isRead ? (
                        <CheckCheck className="h-3.5 w-3.5 text-blue-100 shrink-0" />
                      ) : (
                        <Check className="h-3.5 w-3.5 text-blue-100/70 shrink-0" />
                      )
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Form attachments block */}
      {imageURL && (
        <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 flex items-center gap-3 shrink-0 text-xs">
          <div className="relative h-12 w-12 rounded-lg overflow-hidden border border-slate-200">
            <img src={imageURL} alt="Attach preview" className="h-full w-full object-cover" />
            <button
              onClick={() => setImageURL(null)}
              className="absolute top-0.5 right-0.5 p-0.5 bg-slate-900/60 rounded-full text-white"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
          <span className="text-slate-500 font-bold">Photo attached securely.</span>
        </div>
      )}

      {/* Message input bar */}
      <form onSubmit={handleSend} className="px-4 py-3 border-t border-slate-100 bg-white shrink-0 flex items-center gap-2.5">
        <label className="p-2 bg-slate-50 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-slate-600 transition-colors cursor-pointer shrink-0">
          <ImageIcon className="h-5 w-5" />
          <input
            type="file"
            accept="image/*"
            onChange={handleImageAttach}
            className="hidden"
          />
        </label>

        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Type message here..."
          className="flex-1 h-10 border border-slate-200 rounded-xl px-4 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-all placeholder:text-slate-400"
          disabled={sending}
        />

        <button
          type="submit"
          className="h-10 w-10 rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shadow-md shadow-blue-200 shrink-0 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
          disabled={(!inputText.trim() && !imageURL) || sending}
        >
          {sending ? (
            <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4" />
            </svg>
          ) : (
            <Send className="h-4 w-4" />
          )}
        </button>
      </form>

    </div>
  );
};
