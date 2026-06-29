// Reusable Framer Motion variants matching the design specifications

export const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } },
  exit: { opacity: 0, y: -20, transition: { duration: 0.3, ease: "easeIn" } }
};

export const staggerContainer = {
  animate: { transition: { staggerChildren: 0.08 } }
};

export const scaleIn = {
  initial: { opacity: 0, scale: 0.95 },
  animate: { opacity: 1, scale: 1, transition: { duration: 0.3, ease: "easeOut" } },
  exit: { opacity: 0, scale: 0.95, transition: { duration: 0.2, ease: "easeIn" } }
};

export const slideInRight = {
  initial: { opacity: 0, x: 40 },
  animate: { opacity: 1, x: 0, transition: { duration: 0.35, ease: "easeOut" } },
  exit: { opacity: 0, x: -40, transition: { duration: 0.25, ease: "easeIn" } }
};

export const shakeAnimation = {
  x: [0, -8, 8, -8, 8, 0],
  transition: { duration: 0.4 }
};

export const rotateWiggle = {
  animate: {
    rotate: [0, -10, 10, -10, 10, -5, 5, 0],
    transition: { duration: 0.5, ease: "easeInOut" }
  }
};
