import React, { useState, useEffect } from "react";
import { Mic, X, CheckCircle } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useSpeechRecognition } from "../../hooks/useSpeechRecognition";
import { analyzeVoiceTranscript } from "../../services/aiVoiceSOSService";
import { VoiceSOSResult } from "../../types/advanced.types";

interface VoiceSOSButtonProps {
  onVoiceSOSComplete: (result: VoiceSOSResult) => void;
  className?: string;
}

type ButtonState = "idle" | "listening" | "processing" | "complete" | "error";

export const VoiceSOSButton: React.FC<VoiceSOSButtonProps> = ({ onVoiceSOSComplete, className = "" }) => {
  const {
    isListening,
    transcript,
    interimTranscript,
    error: speechError,
    isSupported,
    startListening,
    stopListening,
    resetTranscript
  } = useSpeechRecognition();

  const [buttonState, setButtonState] = useState<ButtonState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Sync state when listening stops natively (e.g. by silence)
  useEffect(() => {
    if (buttonState === "listening" && !isListening) {
      if (speechError) {
        setErrorMessage(speechError);
        setButtonState("error");
      } else if (transcript || interimTranscript) {
        processTranscript(transcript + " " + interimTranscript);
      } else {
        setButtonState("idle"); // stopped with no speech
      }
    }
  }, [isListening, speechError]);

  const processTranscript = async (fullText: string) => {
    if (!fullText.trim()) {
      setButtonState("idle");
      return;
    }
    setButtonState("processing");
    try {
      const result = await analyzeVoiceTranscript(fullText);
      setButtonState("complete");
      setTimeout(() => {
        onVoiceSOSComplete(result);
        setButtonState("idle");
        resetTranscript();
      }, 1500);
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to analyze speech.");
      setButtonState("error");
    }
  };

  const handleToggle = () => {
    if (!isSupported) {
      setErrorMessage("Voice SOS requires Chrome or Edge.");
      setButtonState("error");
      return;
    }

    if (buttonState === "idle" || buttonState === "error") {
      setButtonState("listening");
      setErrorMessage(null);
      startListening();
    } else if (buttonState === "listening") {
      stopListening();
      // processTranscript will be called in useEffect when isListening becomes false
    }
  };

  const renderSoundWave = () => (
    <div className="flex items-center space-x-1 h-6">
      {[0, 1, 2, 3, 4].map((i) => (
        <motion.div
          key={i}
          className="w-1 bg-white rounded-full"
          animate={{ height: ["4px", "16px", "4px"] }}
          transition={{
            duration: 0.8,
            repeat: Infinity,
            delay: i * 0.15,
            ease: "easeInOut"
          }}
        />
      ))}
    </div>
  );

  return (
    <div className={`relative flex flex-col items-end ${className}`}>
      <motion.button
        type="button"
        whileTap={{ scale: 0.95 }}
        onClick={handleToggle}
        className={`flex items-center justify-center h-14 rounded-full shadow-lg transition-colors overflow-hidden relative ${
          buttonState === "idle" ? "bg-blue-600 hover:bg-blue-700 text-white w-14" :
          buttonState === "listening" ? "bg-red-500 text-white px-4 min-w-[140px]" :
          buttonState === "processing" ? "bg-slate-700 text-white px-4 min-w-[140px]" :
          buttonState === "complete" ? "bg-green-500 text-white w-14" :
          "bg-red-100 text-red-600 px-4 min-w-[140px]"
        }`}
      >
        <AnimatePresence mode="wait">
          {buttonState === "idle" && (
            <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center justify-center w-full h-full relative">
              <Mic className="h-6 w-6 relative z-10" />
              {/* Subtle pulse */}
              <div className="absolute inset-0 rounded-full animate-ping bg-blue-400 opacity-20"></div>
            </motion.div>
          )}

          {buttonState === "listening" && (
            <motion.div key="listening" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center space-x-2">
              {renderSoundWave()}
              <span className="font-medium text-sm">Listening...</span>
            </motion.div>
          )}

          {buttonState === "processing" && (
            <motion.div key="processing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center space-x-2">
              <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span className="font-medium text-sm">Analyzing...</span>
            </motion.div>
          )}

          {buttonState === "complete" && (
            <motion.div key="complete" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="flex items-center justify-center">
              <CheckCircle className="h-6 w-6" />
            </motion.div>
          )}

          {buttonState === "error" && (
            <motion.div key="error" initial={{ x: -10 }} animate={{ x: 0 }} className="flex items-center space-x-2">
              <X className="h-5 w-5" />
              <span className="font-medium text-sm">Retry</span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>

      {/* Transcript / Error Card */}
      <AnimatePresence>
        {(buttonState === "listening" || buttonState === "processing" || buttonState === "error") && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="absolute top-16 right-0 w-64 bg-white/90 backdrop-blur-md rounded-xl shadow-xl border border-slate-200 p-3 z-50 origin-top-right text-sm"
          >
            {buttonState === "error" ? (
              <p className="text-red-600 text-xs font-medium">{errorMessage}</p>
            ) : (
              <div className="space-y-1">
                <p className="text-slate-500 text-xs font-medium uppercase tracking-wider mb-2">Live Transcript</p>
                <p className="text-slate-800 break-words line-clamp-4 leading-snug">
                  {transcript}
                  <span className="text-slate-400">{interimTranscript}</span>
                  {!transcript && !interimTranscript && <span className="text-slate-400 italic">Speak now...</span>}
                </p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
