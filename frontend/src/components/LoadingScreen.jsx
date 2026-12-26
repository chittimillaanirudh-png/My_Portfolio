import { useEffect, useState, useRef, useCallback } from "react";
import { motion } from "framer-motion";
import AnimatedLogo from "./AnimatedLogo";
import PaperTexture from "./PaperTexture";

export default function Loader({ onComplete }) {
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState(0); // 0: Ink spread, 1: Text reveal, 2: Underline & Subtitle, 3: Dissolve
  const onCompleteRef = useRef(onComplete);
  const hasCompletedRef = useRef(false);
  const timersRef = useRef([]);
  const intervalRef = useRef(null);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const finishLoading = useCallback(() => {
    if (hasCompletedRef.current) return;
    hasCompletedRef.current = true;
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    sessionStorage.setItem("portfolio_loaded_2026", "true");
    onCompleteRef.current();
  }, []);

  useEffect(() => {
    // Staggered stages for loader
    timersRef.current = [
      setTimeout(() => setStage(1), 800),  // Type name
      setTimeout(() => setStage(2), 2000), // Draw line + subtitle
      setTimeout(() => setStage(3), 3200), // Dissolve
      setTimeout(() => {
        finishLoading();
      }, 8300) // logo settles ~7.4s in, then holds on screen for ~0.9s before dismiss
    ];

    // Smooth bottom progress line
    intervalRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
          }
          return 100;
        }
        return prev + 1;
      });
    }, 82); // 100 ticks × 82ms ≈ 8.2s, matched to the new dismiss timeout above

    return () => {
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [finishLoading]);

  const nameLetters = "ANIRUDH CHITTIMILLA".split("");

  return (
    <div 
      className="fixed inset-0 z-[99999] bg-paper flex flex-col items-center justify-center overflow-hidden select-none"
      style={{
        backgroundImage: `url("https://res.cloudinary.com/dqsl62kr9/image/upload/v1784382906/ChatGPT_Image_Jul_18_2026_07_23_48_PM_fxxmql.png")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }}
    >
      {/* Same Paper Texture Background as remaining pages */}
      <PaperTexture />

      {/* Skip Button */}
      <button
        type="button"
        onClick={finishLoading}
        aria-label="Skip loading animation"
        className="absolute top-6 right-6 md:top-8 md:right-10 z-20 px-4 py-1.5 rounded-full border border-ink/30 bg-paper/40 backdrop-blur-xs text-ink hover:bg-ink hover:text-paper transition-all duration-300 font-inter text-[10px] md:text-xs uppercase tracking-[0.2em] cursor-pointer"
      >
        Skip →
      </button>

      {/* Floating ink speckles */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {[...Array(12)].map((_, i) => (
          <div
            key={i}
            className="absolute bg-ink rounded-full opacity-[0.25]"
            style={{
              width: `${Math.random() * 4 + 1}px`,
              height: `${Math.random() * 4 + 1}px`,
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              transform: `scale(${Math.random() * 1.5})`,
              transition: "transform 10s ease",
            }}
          />
        ))}
      </div>

      {/* Center Container */}
      <div className="text-center relative z-10 px-4">
        {/* Logo drawing itself, line by line */}
        <div className="mb-6 flex justify-center">
          <AnimatedLogo className="w-48 h-48 md:w-64 md:h-64 text-ink" />
        </div>

        {/* Name: "ANIRUDH CHITTIMILLA" letters typing */}
        <div className="h-10 md:h-14 flex items-center justify-center overflow-hidden mb-2">
          {stage >= 1 && (
            <div className="flex space-x-[0.15em] font-bebas text-3xl md:text-5xl font-bold tracking-widest text-ink">
              {nameLetters.map((char, index) => (
                <motion.span
                  key={index}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.3,
                    delay: index * 0.05,
                    ease: "easeOut",
                  }}
                >
                  {char === " " ? "\u00A0" : char}
                </motion.span>
              ))}
            </div>
          )}
        </div>

        {/* Animated Underline */}
        <div className="w-64 h-[2px] bg-ink/20 mx-auto relative overflow-hidden mb-3">
          {stage >= 2 && (
            <motion.div
              initial={{ left: "-100%" }}
              animate={{ left: "0%" }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="absolute inset-0 bg-ink"
            />
          )}
        </div>

        {/* Subtitle Fades */}
        <div className="h-6 overflow-hidden">
          {stage >= 2 && (
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="font-inter text-xs uppercase tracking-[0.3em] text-ink/80"
            >
              Developer • Designer • AI Engineer
            </motion.p>
          )}
        </div>
      </div>

      {/* Progress line at bottom */}
      <div className="absolute bottom-12 left-10 right-10 md:left-24 md:right-24 h-[1px] bg-ink/20">
        <motion.div
          className="h-full bg-ink"
          style={{ width: `${progress}%` }}
          transition={{ ease: "linear" }}
        />
        <div className="flex justify-between font-inter text-[10px] text-ink/80 mt-1.5 tracking-widest uppercase">
          <span>Vintage Paper Ink System</span>
          <span>{progress}%</span>
        </div>
      </div>
    </div>
  );
}