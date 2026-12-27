import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight, Download, ArrowDown } from "lucide-react";
import { getCachedPortfolio, fetchLivePortfolio } from "../utils/portfolioStore";

gsap.registerPlugin(ScrollTrigger);

function normalizeBanner(raw) {
  if (!raw || typeof raw !== "object") return null;
  return {
    ...raw,
    imageUrl: (raw.imageUrl || "").trim()
  };
}

export default function Home() {
  const [banner, setBanner] = useState(() => normalizeBanner(getCachedPortfolio()?.homeBanner));

  const heroRef = useRef(null);
  const titleRef = useRef(null);
  const subtitleRef = useRef(null);
  const rolesRef = useRef(null);
  const descRef = useRef(null);
  const buttonsRef = useRef(null);
  const portraitRef = useRef(null);
  const mobilePortraitRef = useRef(null);
  const scrollHintRef = useRef(null);

  useEffect(() => {
    let isMounted = true;
    fetchLivePortfolio()
      .then((data) => {
        if (isMounted && data && data.homeBanner) {
          setBanner(normalizeBanner(data.homeBanner));
        }
      })
      .catch((err) => console.error("Error loading home banner:", err));
    return () => {
      isMounted = false;
    };
  }, []);

  useLayoutEffect(() => {
    if (!banner || !heroRef.current) return;

    const heroEl = heroRef.current;
    const titleEl = titleRef.current;
    const subtitleEl = subtitleRef.current;
    const rolesEl = rolesRef.current;
    const descEl = descRef.current;
    const buttonsEl = buttonsRef.current;
    const portraitEl = portraitRef.current;
    const mobilePortraitEl = mobilePortraitRef.current;
    const scrollHintEl = scrollHintRef.current;

    const mm = gsap.matchMedia();

    // ── DESKTOP (≥1024px): Full pinned center-to-right cinematic transition ──
    mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
      // Clear any previous inline transforms before measuring resting IMAGE 2 layout
      const animatedEls = [titleEl, subtitleEl, rolesEl, descEl, buttonsEl, portraitEl, scrollHintEl].filter(Boolean);
      gsap.set(animatedEls, { clearProps: "transform,opacity" });

      const getTitleStart = () => {
        if (!titleEl) return { x: 0, y: 0, scale: 1 };
        // Temporarily clear transform for accurate resting rect measurement
        const prevTransform = titleEl.style.transform;
        titleEl.style.transform = "none";
        const rect = titleEl.getBoundingClientRect();
        titleEl.style.transform = prevTransform;

        const vw = window.innerWidth;
        const vh = window.innerHeight;
        // Scale so the stacked name spans boldly across the viewport like IMAGE 1
        const maxScaleByWidth = (vw * 0.86) / Math.max(rect.width, 1);
        const maxScaleByHeight = (vh * 0.62) / Math.max(rect.height, 1);
        const scale = Math.max(1.35, Math.min(2.65, maxScaleByWidth, maxScaleByHeight));

        const rectCenterX = rect.left + rect.width / 2;
        const rectCenterY = rect.top + rect.height / 2;
        return {
          x: vw / 2 - rectCenterX,
          y: vh * 0.50 - rectCenterY,
          scale
        };
      };

      const getPortraitStart = () => {
        if (!portraitEl) return { x: 0, y: 0, scale: 1 };
        const prevTransform = portraitEl.style.transform;
        portraitEl.style.transform = "none";
        const rect = portraitEl.getBoundingClientRect();
        portraitEl.style.transform = prevTransform;

        const vw = window.innerWidth;
        const rectCenterX = rect.left + rect.width / 2;
        // Visually center the full uncropped portrait at 0% scroll (IMAGE 1)
        // with a slight scale-up that eases down to 1.0 as it settles on the right (IMAGE 2)
        return {
          x: vw / 2 - rectCenterX,
          y: 0,
          scale: 1.04
        };
      };

      if (titleEl) {
        gsap.set(titleEl, { transformOrigin: "center center", willChange: "transform" });
      }
      if (portraitEl) {
        gsap.set(portraitEl, { transformOrigin: "center bottom", willChange: "transform" });
      }

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: heroEl,
          start: "top top",
          end: "+=130%",
          pin: true,
          pinSpacing: true,
          scrub: 0.75,
          anticipatePin: 1,
          invalidateOnRefresh: true
        }
      });

      // Portrait glides smoothly from exact CENTER (IMAGE 1) to RIGHT (IMAGE 2)
      if (portraitEl) {
        tl.fromTo(
          portraitEl,
          {
            x: () => getPortraitStart().x,
            y: () => getPortraitStart().y,
            scale: () => getPortraitStart().scale
          },
          {
            x: 0,
            y: 0,
            scale: 1,
            ease: "power2.inOut",
            duration: 1
          },
          0
        );
      }

      // Hero Name shrinks & moves smoothly from giant CENTER behind portrait → exact LEFT (IMAGE 2)
      if (titleEl) {
        tl.fromTo(
          titleEl,
          {
            x: () => getTitleStart().x,
            y: () => getTitleStart().y,
            scale: () => getTitleStart().scale
          },
          {
            x: 0,
            y: 0,
            scale: 1,
            ease: "power2.inOut",
            duration: 0.95
          },
          0
        );
      }

      // Subtitle, Roles, Description, Buttons smoothly reveal and settle into IMAGE 2 positions
      if (subtitleEl) {
        tl.fromTo(
          subtitleEl,
          { opacity: 0, y: -14 },
          { opacity: 1, y: 0, ease: "power2.out", duration: 0.45 },
          0.30
        );
      }
      if (rolesEl) {
        tl.fromTo(
          rolesEl,
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, ease: "power2.out", duration: 0.45 },
          0.38
        );
      }
      if (descEl) {
        tl.fromTo(
          descEl,
          { opacity: 0, y: 20 },
          { opacity: 1, y: 0, ease: "power2.out", duration: 0.45 },
          0.45
        );
      }
      if (buttonsEl) {
        tl.fromTo(
          buttonsEl,
          { opacity: 0, y: 22 },
          { opacity: 1, y: 0, ease: "power2.out", duration: 0.45 },
          0.52
        );
      }

      // Subtle scroll cue visible at 0%, fades away quickly as user begins scrolling
      if (scrollHintEl) {
        tl.fromTo(
          scrollHintEl,
          { opacity: 0.75, y: 0 },
          { opacity: 0, y: 12, ease: "power1.out", duration: 0.16 },
          0
        );
      }

      // Refresh once web fonts (Bebas Neue) settle so bounding rects are exact
      let fontsActive = true;
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
          if (fontsActive) ScrollTrigger.refresh();
        });
      }

      return () => {
        fontsActive = false;
      };
    });

    // ── TABLET & MOBILE (<1024px): Simplified smooth scroll-free entrance ──
    mm.add("(max-width: 1023px) and (prefers-reduced-motion: no-preference)", () => {
      const mobileEls = [subtitleEl, titleEl, rolesEl, mobilePortraitEl, descEl, buttonsEl].filter(Boolean);
      gsap.fromTo(
        mobileEls,
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.55, stagger: 0.07, ease: "power2.out", clearProps: "transform" }
      );
      if (mobilePortraitEl) {
        gsap.to(mobilePortraitEl, {
          y: -12,
          scale: 0.98,
          ease: "none",
          scrollTrigger: {
            trigger: mobilePortraitEl,
            start: "top 80%",
            end: "bottom top",
            scrub: true
          }
        });
      }
    });

    // ── REDUCED MOTION: Keep exact final resting layout immediately ──
    mm.add("(prefers-reduced-motion: reduce)", () => {
      const allEls = [titleEl, subtitleEl, rolesEl, descEl, buttonsEl, portraitEl, mobilePortraitEl].filter(Boolean);
      gsap.set(allEls, { clearProps: "all", opacity: 1 });
      if (scrollHintEl) gsap.set(scrollHintEl, { display: "none" });
    });

    return () => {
      mm.revert();
    };
  }, [banner]);

  const handlePortraitLoad = () => {
    ScrollTrigger.refresh();
  };

  if (!banner) {
    return <div className="relative flex-grow min-h-[60vh] w-full" />;
  }

  return (
    <section
      ref={heroRef}
      className="relative w-full min-h-screen lg:h-screen flex flex-col justify-center overflow-x-clip"
    >
      {/* Layer 3: Homepage Text & Content (z-10, sits behind portrait during Phase 1) */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 lg:px-12 pt-32 pb-16 lg:py-0">
        <div className="flex flex-col lg:grid lg:grid-cols-12 gap-8 lg:gap-12 items-center w-full">
          <div className="lg:col-span-7 xl:col-span-6 space-y-6 lg:pr-8">
            <p
              ref={subtitleRef}
              className="text-ink font-inter text-lg md:text-xl font-medium"
            >
              {banner.subtitle || ""}
            </p>

            <h1
              ref={titleRef}
              className="w-fit text-6xl sm:text-7xl md:text-8xl lg:text-9xl font-bebas text-ink leading-[0.85] tracking-tight"
            >
              {(banner.title || "").split(" ").filter(Boolean).map((word, i) => (
                <span key={i} className="block">{word}</span>
              ))}
            </h1>

            <h2
              ref={rolesRef}
              className="text-ink font-inter font-bold text-sm md:text-base tracking-widest uppercase mt-4"
            >
              {banner.roles || ""}
            </h2>

            {/* Portrait (Mobile & Tablet only) */}
            {banner.imageUrl && (
              <div
                ref={mobilePortraitRef}
                className="block lg:hidden w-full h-[45vh] min-h-[320px] overflow-hidden rounded-2xl border border-ink/20 mt-6 relative z-10"
              >
                <img
                  key={banner.imageUrl}
                  alt={banner.title || ""}
                  src={banner.imageUrl}
                  className="w-full h-full object-cover object-center"
                />
              </div>
            )}

            <p
              ref={descRef}
              className="text-ink/80 font-inter text-base md:text-lg max-w-lg leading-relaxed mt-6"
            >
              {banner.description || ""}
            </p>

            <div
              ref={buttonsRef}
              className="flex flex-wrap gap-4 pt-6"
            >
              <Link
                to="/projects"
                className="group flex items-center justify-center gap-2 btn-outline bg-ink text-paper px-8 py-4 text-sm font-inter font-medium tracking-wider uppercase min-w-[200px]"
              >
                View My Work
                <ArrowUpRight size={18} className="transform transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
              </Link>
              <a
                href="/resume/Anirudh_Chittimilla_Resume.pdf"
                download="Anirudh_Chittimilla_Resume.pdf"
                className="group flex items-center justify-center gap-2 btn-outline px-8 py-4 text-sm font-inter font-medium tracking-wider uppercase text-ink hover:text-paper min-w-[200px]"
              >
                Download CV
                <Download size={18} className="transform transition-transform duration-300 group-hover:translate-y-1" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Layer 4: Desktop Portrait (z-20 above text in Phase 1, slides smoothly to right side for IMAGE 2) */}
      {banner.imageUrl && (
        <div
          ref={portraitRef}
          className="hidden lg:flex lg:items-end lg:justify-center lg:absolute lg:right-0 lg:bottom-0 lg:w-[45vw] lg:h-screen z-20 pointer-events-none select-none overflow-visible"
        >
          <img
            key={banner.imageUrl}
            alt={banner.title || ""}
            src={banner.imageUrl}
            onLoad={handlePortraitLoad}
            className="h-[96vh] w-auto max-w-none shrink-0 object-contain object-bottom"
          />
        </div>
      )}

      {/* Subtle Scroll Indicator (Desktop only, fades out immediately on scroll) */}
      <div
        ref={scrollHintRef}
        aria-hidden="true"
        className="hidden lg:flex items-center gap-2 absolute bottom-6 left-12 z-30 pointer-events-none font-inter text-[10px] font-bold uppercase tracking-[0.25em] text-ink/70"
      >
        <span>Scroll</span>
        <ArrowDown size={14} className="animate-bounce" />
      </div>
    </section>
  );
}
