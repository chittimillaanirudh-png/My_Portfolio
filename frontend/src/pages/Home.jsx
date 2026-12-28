import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight, Download, ArrowDown } from "lucide-react";
import ParticleTitleCanvas from "../components/ParticleTitleCanvas";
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
  const wordRefs = useRef([]);
  const subtitleRef = useRef(null);
  const rolesRef = useRef(null);
  const descRef = useRef(null);
  const buttonsRef = useRef(null);
  const portraitRef = useRef(null);
  const mobilePortraitRef = useRef(null);
  const scrollHintRef = useRef(null);
  const hasPlayedEntranceRef = useRef(false);
  const portraitRisePlayedRef = useRef(false);
  const portraitImgRef = useRef(null);

  useEffect(() => {
    let isMounted = true;
    fetchLivePortfolio()
      .then((data) => {
        if (isMounted && data && data.homeBanner) {
          setBanner((prev) => {
            const next = normalizeBanner(data.homeBanner);
            if (prev && JSON.stringify(prev) === JSON.stringify(next)) {
              return prev;
            }
            return next;
          });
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
    const words = wordRefs.current.filter(Boolean);
    const subtitleEl = subtitleRef.current;
    const rolesEl = rolesRef.current;
    const descEl = descRef.current;
    const buttonsEl = buttonsRef.current;
    const portraitEl = portraitRef.current;
    const mobilePortraitEl = mobilePortraitRef.current;
    const scrollHintEl = scrollHintRef.current;

    const mm = gsap.matchMedia();

    // ── DESKTOP (≥1024px): Full pinned center-to-right cinematic transition ──
    mm.add("(min-width: 1024px)", () => {
      // Clear any previous inline transforms before measuring resting IMAGE 2 layout
      const animatedEls = [titleEl, ...words, subtitleEl, rolesEl, descEl, buttonsEl, portraitEl, scrollHintEl].filter(Boolean);
      gsap.set(animatedEls, { clearProps: "transform,opacity,clipPath,maskImage,webkitMaskImage" });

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
        const maxScaleByWidth = (vw * 0.90) / Math.max(rect.width, 1);
        const maxScaleByHeight = (vh * 0.62) / Math.max(rect.height, 1);
        const scale = Math.max(1.35, Math.min(2.75, maxScaleByWidth, maxScaleByHeight));

        const rectCenterX = rect.left + rect.width / 2;
        const rectCenterY = rect.top + rect.height / 2;
        return {
          x: vw / 2 - rectCenterX,
          y: vh * 0.54 - rectCenterY,
          scale
        };
      };

      const getWordCenterOffsetX = (wordEl) => {
        if (!titleEl || !wordEl) return 0;
        const prevTitleTransform = titleEl.style.transform;
        const prevWordTransform = wordEl.style.transform;
        titleEl.style.transform = "none";
        wordEl.style.transform = "none";
        const titleWidth = titleEl.getBoundingClientRect().width;
        const wordWidth = wordEl.getBoundingClientRect().width;
        titleEl.style.transform = prevTitleTransform;
        wordEl.style.transform = prevWordTransform;
        // Center shorter lines (like "ANIRUDH") over the widest line ("CHITTIMILLA") in Phase 1
        return Math.max(0, (titleWidth - wordWidth) / 2);
      };

      const getPortraitStart = () => {
        if (!portraitEl) return { x: 0, y: 0, scale: 1 };
        const prevTransform = portraitEl.style.transform;
        portraitEl.style.transform = "none";
        const rect = portraitEl.getBoundingClientRect();
        portraitEl.style.transform = prevTransform;

        const vw = window.innerWidth;
        const rectCenterX = rect.left + rect.width / 2;
        const imgEl = portraitEl.querySelector("img");
        const imgWidth = imgEl ? imgEl.getBoundingClientRect().width : rect.width;
        // Slightly nudge left so the face itself (not just the sweater bbox) centers dead-on
        return {
          x: vw / 2 - rectCenterX - imgWidth * 0.065,
          y: 0,
          scale: 1.03
        };
      };

      if (titleEl) {
        gsap.set(titleEl, { transformOrigin: "center center", willChange: "transform" });
      }
      if (portraitEl) {
        gsap.set(portraitEl, { transformOrigin: "center bottom", willChange: "transform" });
      }

      // Hold portrait below the bottom edge until the ParticleTitleCanvas name rise finishes
      // (then animate portraitImgRef up from below, triggered by onEntranceStarted callback)
      const portraitImgEl = portraitEl ? portraitEl.querySelector("img") : null;
      if (portraitImgEl) {
        gsap.set(portraitImgEl, { clearProps: "maskImage,webkitMaskImage" });
        if (!portraitRisePlayedRef.current && window.scrollY < 40) {
          gsap.set(portraitImgEl, { yPercent: 100 });
        } else {
          gsap.set(portraitImgEl, { clearProps: "transform" });
        }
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
            duration: 0.95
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
            duration: 0.78
          },
          0
        );
      }

      // Center shorter words (e.g. ANIRUDH) symmetrically behind the portrait in Phase 1,
      // then smoothly left-align them with the widest line for IMAGE 2
      words.forEach((wordEl) => {
        tl.fromTo(
          wordEl,
          { x: () => getWordCenterOffsetX(wordEl) },
          { x: 0, ease: "power2.inOut", duration: 0.72 },
          0
        );
      });

      // Subtitle, Roles, Description, Buttons reveal cleanly after the title clears their space
      if (subtitleEl) {
        tl.fromTo(
          subtitleEl,
          { opacity: 0, y: -12 },
          { opacity: 1, y: 0, ease: "power2.out", duration: 0.35 },
          0.48
        );
      }
      if (rolesEl) {
        tl.fromTo(
          rolesEl,
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, ease: "power2.out", duration: 0.35 },
          0.56
        );
      }
      if (descEl) {
        tl.fromTo(
          descEl,
          { opacity: 0, y: 16 },
          { opacity: 1, y: 0, ease: "power2.out", duration: 0.35 },
          0.62
        );
      }
      if (buttonsEl) {
        tl.fromTo(
          buttonsEl,
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, ease: "power2.out", duration: 0.32 },
          0.68
        );
      }

      // Subtle scroll cue visible at 0%, fades away quickly as user begins scrolling
      if (scrollHintEl) {
        tl.fromTo(
          scrollHintEl,
          { opacity: 0.75, y: 0 },
          { opacity: 0, y: 12, ease: "power1.out", duration: 0.14 },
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

    // ── TABLET & MOBILE (<1024px): Simplified smooth scroll transition ──
    mm.add("(max-width: 1023px)", () => {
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

    return () => {
      mm.revert();
    };
  }, [banner]);

  const handlePortraitLoad = () => {
    ScrollTrigger.refresh();
  };

  const handleNameEntranceStarted = () => {
    if (portraitRisePlayedRef.current) return;
    portraitRisePlayedRef.current = true;
    hasPlayedEntranceRef.current = true;
    const imgEl = portraitImgRef.current;
    if (!imgEl) return;
    if (window.scrollY >= 40) {
      gsap.set(imgEl, { clearProps: "transform" });
      return;
    }
    gsap.fromTo(
      imgEl,
      { yPercent: 100 },
      {
        yPercent: 0,
        duration: 0.9,
        delay: 0.78,
        ease: "power3.out",
        clearProps: "transform"
      }
    );
  };

  if (!banner) {
    return <div className="relative flex-grow min-h-[60vh] w-full" />;
  }

  return (
    <section
      ref={heroRef}
      className="relative w-full min-h-screen lg:h-screen flex flex-col justify-center overflow-x-clip lg:overflow-y-clip"
    >
      {/* Layer 2.5: Ultra-dense dark ink particle layer for desktop hero title (synced to <h1>) */}
      <ParticleTitleCanvas
        heroRef={heroRef}
        wordRefs={wordRefs}
        titleText={banner.title || ""}
        playEntrance={!hasPlayedEntranceRef.current && typeof window !== "undefined" && window.scrollY < 40}
        onEntranceStarted={handleNameEntranceStarted}
      />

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
              className="w-fit text-6xl sm:text-7xl md:text-8xl lg:text-9xl font-bebas text-ink lg:text-transparent leading-[0.85] tracking-tight lg:pointer-events-none lg:select-none"
            >
              {(banner.title || "").split(" ").filter(Boolean).map((word, i) => (
                <span
                  key={i}
                  ref={(el) => { wordRefs.current[i] = el; }}
                  className="block w-fit"
                >
                  {word}
                </span>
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
          data-hero-portrait="desktop"
          className="hidden lg:flex lg:items-end lg:justify-center lg:absolute lg:right-0 lg:bottom-0 lg:w-[45vw] lg:h-screen z-20 pointer-events-none select-none overflow-visible"
        >
          <img
            ref={portraitImgRef}
            key={banner.imageUrl}
            alt={banner.title || ""}
            src={banner.imageUrl}
            onLoad={handlePortraitLoad}
            className="h-[88vh] w-auto max-w-none shrink-0 object-contain object-bottom"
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
        <ArrowDown size={14} className="animate-bounce motion-reduce:animate-none" />
      </div>
    </section>
  );
}
