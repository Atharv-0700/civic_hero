import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { scaleIn, fadeInUp } from "../../lib/animations";

// --- BUTTON COMPONENT ---
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "accent" | "danger" | "success" | "outline" | "ghost" | "white";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = "primary",
  size = "md",
  isLoading = false,
  leftIcon,
  rightIcon,
  className = "",
  disabled,
  ...props
}) => {
  const baseStyle = "inline-flex items-center justify-center font-semibold rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:scale-98";
  
  const variants = {
    primary: "bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-100 focus:ring-indigo-500",
    secondary: "bg-slate-800 hover:bg-slate-900 text-white shadow-sm focus:ring-slate-700",
    accent: "bg-indigo-500 hover:bg-indigo-600 text-white shadow-md focus:ring-indigo-400",
    danger: "bg-red-500 hover:bg-red-600 text-white shadow-sm focus:ring-red-400",
    success: "bg-emerald-500 hover:bg-emerald-600 text-white shadow-sm focus:ring-emerald-400",
    outline: "border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 focus:ring-indigo-500",
    ghost: "text-slate-600 hover:bg-slate-100 hover:text-slate-800 focus:ring-slate-300",
    white: "bg-white text-blue-700 hover:bg-blue-50 shadow-md focus:ring-blue-200"
  };

  const sizes = {
    sm: "px-3 py-1.5 text-xs gap-1.5",
    md: "px-4 py-2.5 text-sm gap-2",
    lg: "px-6 py-3.5 text-base gap-2.5"
  };

  return (
    <button
      className={`${baseStyle} ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-current" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
      ) : leftIcon ? (
        <span className="shrink-0">{leftIcon}</span>
      ) : null}
      
      {children}
      
      {!isLoading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
    </button>
  );
};

// --- INPUT COMPONENT ---
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  leftIcon,
  rightIcon,
  className = "",
  id,
  ...props
}) => {
  return (
    <div className="w-full flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-slate-700">
          {label}
        </label>
      )}
      <div className="relative rounded-xl shadow-sm">
        {leftIcon && (
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            {leftIcon}
          </div>
        )}
        <input
          id={id}
          className={`block w-full rounded-xl border border-slate-200 bg-white py-3 pr-4 text-slate-900 placeholder:text-slate-400 transition-all duration-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none text-sm ${
            leftIcon ? "pl-10" : "pl-4"
          } ${rightIcon ? "pr-10" : ""} ${
            error ? "border-red-400 focus:border-red-500 focus:ring-red-100" : ""
          } ${className}`}
          {...props}
        />
        {rightIcon && (
          <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400">
            {rightIcon}
          </div>
        )}
      </div>
      {error && (
        <span className="text-xs text-red-500 font-medium ml-1">
          {error}
        </span>
      )}
    </div>
  );
};

// --- BADGE COMPONENT ---
interface BadgeProps {
  children: React.ReactNode;
  variant?: "success" | "warning" | "danger" | "info" | "neutral" | "primary" | "purple";
  className?: string;
  id?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = "neutral",
  className = "",
  id
}) => {
  const styles = {
    success: "bg-emerald-50 text-emerald-700 border-emerald-200",
    warning: "bg-amber-50 text-amber-700 border-amber-200",
    danger: "bg-red-50 text-red-700 border-red-200",
    info: "bg-cyan-50 text-cyan-700 border-cyan-200",
    primary: "bg-indigo-50 text-indigo-700 border-indigo-200",
    purple: "bg-violet-50 text-violet-700 border-violet-200",
    neutral: "bg-slate-50 text-slate-700 border-slate-200"
  };

  return (
    <span
      id={id}
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${styles[variant]} ${className}`}
    >
      {children}
    </span>
  );
};

// --- CARD COMPONENT ---
interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  glow?: "none" | "blue" | "purple" | "red";
  hoverable?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  glow = "none",
  hoverable = false,
  className = "",
  ...props
}) => {
  const glows = {
    none: "shadow-xs border border-slate-100",
    blue: "shadow-lg shadow-indigo-50/50 border border-indigo-100/80",
    purple: "shadow-lg shadow-violet-50/50 border border-violet-100/80",
    red: "shadow-lg shadow-red-50/50 border border-red-100/80"
  };

  return (
    <div
      className={`bg-white rounded-2xl p-5 ${glows[glow]} ${
        hoverable ? "hover:translate-y-[-2px] hover:shadow-md transition-all duration-200" : ""
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

// --- AVATAR COMPONENT ---
interface AvatarProps {
  src: string;
  name: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  isOnline?: boolean;
  statusBadge?: React.ReactNode;
  className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({
  src,
  name,
  size = "md",
  isOnline,
  statusBadge,
  className = ""
}) => {
  const sizes = {
    xs: "h-7 w-7 text-xs",
    sm: "h-9 w-9 text-xs",
    md: "h-12 w-12 text-sm",
    lg: "h-16 w-16 text-lg",
    xl: "h-24 w-24 text-2xl"
  };

  return (
    <div className={`relative inline-block ${className}`}>
      <img
        className={`${sizes[size]} rounded-full object-cover border border-slate-100`}
        src={src || `https://api.dicebear.com/7.x/initials/svg?seed=${name}`}
        alt={name}
        referrerPolicy="no-referrer"
      />
      
      {isOnline !== undefined && (
        <span
          className={`absolute bottom-0 right-0 block h-3 w-3 rounded-full ring-2 ring-white ${
            isOnline ? "bg-emerald-500 animate-pulse" : "bg-slate-300"
          }`}
        />
      )}

      {statusBadge && (
        <span className="absolute -bottom-1 -right-1 block">
          {statusBadge}
        </span>
      )}
    </div>
  );
};

// --- SPINNER COMPONENT ---
export const Spinner: React.FC<{ size?: "sm" | "md" | "lg"; className?: string }> = ({
  size = "md",
  className = ""
}) => {
  const sizes = {
    sm: "h-5 w-5 stroke-2",
    md: "h-8 w-8 stroke-2",
    lg: "h-12 w-12 stroke-[3]"
  };

  return (
    <div className={`flex justify-center items-center ${className}`}>
      <svg
        className={`animate-spin text-indigo-600 ${sizes[size]}`}
        fill="none"
        viewBox="0 0 24 24"
      >
        <circle className="opacity-10" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
      </svg>
    </div>
  );
};

// --- SKELETON COMPONENT ---
export const Skeleton: React.FC<{ variant?: "text" | "circle" | "rect"; className?: string }> = ({
  variant = "rect",
  className = ""
}) => {
  const styles = {
    text: "h-4 w-3/4 rounded-md",
    circle: "h-12 w-12 rounded-full",
    rect: "h-24 w-full rounded-2xl"
  };

  return <div className={`animate-pulse bg-slate-200/80 ${styles[variant]} ${className}`} />;
};

// --- MODAL COMPONENT ---
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.4 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900"
          />

          {/* Wrapper */}
          <div className="flex min-h-screen items-center justify-center p-4 text-center">
            <motion.div
              variants={scaleIn}
              initial="initial"
              animate="animate"
              exit="exit"
              className="relative w-full max-w-lg transform overflow-hidden rounded-3xl bg-white p-6 text-left shadow-2xl transition-all border border-slate-100"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                <h3 className="text-lg font-bold text-slate-800 tracking-tight font-display">
                  {title}
                </h3>
                <button
                  onClick={onClose}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                >
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Body */}
              <div className="text-sm text-slate-600 max-h-[70vh] overflow-y-auto pr-1">
                {children}
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};
