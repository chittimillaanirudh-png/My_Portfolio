import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { GraduationCap, Compass, BookOpen } from "lucide-react";
import { getCachedPortfolio, fetchLivePortfolio } from "../utils/portfolioStore";

const DEFAULT_ABOUT = {
  title: "ABOUT ME",
  statement: "A LITTLE ABOUT MYSELF.",
  description:
    "I'm Anirudh, a third-year B.Tech student specializing in Computer Science and Engineering (Artificial Intelligence & Machine Learning).\n\nI'm interested in programming, understanding how technology works, and exploring the concepts behind Artificial Intelligence and Machine Learning. I enjoy learning new technologies, practicing problem-solving, and applying my academic knowledge through personal projects.\n\nI'm currently focused on strengthening my programming fundamentals and developing practical technical knowledge as I continue my engineering journey.",
  imageUrl: "https://res.cloudinary.com/dqsl62kr9/image/upload/v1784818615/mypic_tzlbep.png",
  educationLabel: "EDUCATION",
  educationDetails: {
    degree: "Bachelor of Technology (B.Tech)",
    department: "Computer Science and Engineering",
    specialization: "Artificial Intelligence & Machine Learning",
    institution: "Sree Dattha Institute of Engineering and Science",
    academicLevel: "Third Year Undergraduate Student"
  },
  interestsLabel: "AREAS OF INTEREST",
  interests: [
    "Programming & Problem Solving",
    "Artificial Intelligence",
    "Machine Learning",
    "Software Development"
  ],
  learningApproachLabel: "MY APPROACH TO LEARNING",
  learningApproachDescription:
    "I believe in building a strong foundation through consistent learning and practical exploration. My approach is to understand concepts, practice them through coding, explore their applications, and gradually improve through experimentation."
};

export default function About() {
  const [aboutData, setAboutData] = useState(() => getCachedPortfolio()?.about || null);

  useEffect(() => {
    let isMounted = true;
    fetchLivePortfolio()
      .then((data) => {
        if (isMounted && data && data.about) {
          setAboutData(data.about);
        }
      })
      .catch((err) => console.error("Error loading about data:", err));
    return () => {
      isMounted = false;
    };
  }, []);

  if (!aboutData) {
    return <div className="w-full min-h-[60vh] pt-32 pb-16" />;
  }

  const sectionLabel = aboutData.title !== undefined ? aboutData.title : DEFAULT_ABOUT.title;
  const heading = aboutData.statement ? aboutData.statement : DEFAULT_ABOUT.statement;
  const description = aboutData.description !== undefined ? aboutData.description : DEFAULT_ABOUT.description;

  const educationLabel = aboutData.educationLabel !== undefined
    ? aboutData.educationLabel
    : DEFAULT_ABOUT.educationLabel;
  const edu = aboutData.educationDetails !== undefined
    ? aboutData.educationDetails
    : DEFAULT_ABOUT.educationDetails;

  const educationItems = [
    { label: "DEGREE", value: edu?.degree },
    { label: "DEPARTMENT", value: edu?.department },
    { label: "SPECIALIZATION", value: edu?.specialization },
    { label: "INSTITUTION", value: edu?.institution },
    { label: "ACADEMIC LEVEL", value: edu?.academicLevel }
  ].filter((item) => item.value && item.value.trim() !== "");

  const interestsLabel = aboutData.interestsLabel !== undefined
    ? aboutData.interestsLabel
    : DEFAULT_ABOUT.interestsLabel;
  const interests = (Array.isArray(aboutData.interests) ? aboutData.interests : DEFAULT_ABOUT.interests)
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean);

  const learningApproachLabel = aboutData.learningApproachLabel !== undefined
    ? aboutData.learningApproachLabel
    : DEFAULT_ABOUT.learningApproachLabel;
  const learningApproachDescription = aboutData.learningApproachDescription !== undefined
    ? aboutData.learningApproachDescription
    : DEFAULT_ABOUT.learningApproachDescription;

  const portraitSrc = (aboutData.imageUrl || "").trim() || DEFAULT_ABOUT.imageUrl;

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
      className="w-full bg-transparent pt-32 pb-16 relative z-20"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-12 flex flex-col lg:flex-row gap-12 lg:gap-24">

        {/* Left Side: Desktop Portrait */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.1, ease: [0.76, 0, 0.24, 1] }}
          className="hidden lg:block lg:w-5/12 lg:shrink-0 self-start"
        >
          <img
            key={portraitSrc}
            src={portraitSrc}
            alt="Portrait"
            className="w-full h-auto object-cover rounded-2xl"
            style={{
              WebkitMaskImage: "linear-gradient(to bottom, black 80%, transparent 100%)",
              maskImage: "linear-gradient(to bottom, black 80%, transparent 100%)"
            }}
          />
        </motion.div>

        {/* Right Side */}
        <div className="flex-1 min-w-0 space-y-10">

          {/* Section A – Introduction */}
          <div className="space-y-4">
            {sectionLabel && (
              <h3 className="font-inter font-medium text-sm tracking-widest uppercase text-ink border-b border-ink/20 inline-block pb-1">
                {sectionLabel}
              </h3>
            )}
            {heading && (
              <h2 className="text-4xl md:text-5xl lg:text-6xl font-bebas leading-[0.9] tracking-tight text-ink whitespace-pre-line">
                {heading}
              </h2>
            )}
          </div>

          {/* Mobile Portrait */}
          <div className="block lg:hidden w-full h-[40vh] min-h-[300px] overflow-hidden rounded-2xl border border-ink/20">
            <img
              src={portraitSrc}
              alt="Portrait"
              className="w-full h-full object-cover object-center"
              style={{
                WebkitMaskImage: "linear-gradient(to bottom, black 85%, transparent 100%)",
                maskImage: "linear-gradient(to bottom, black 85%, transparent 100%)"
              }}
            />
          </div>

          {description && (
            <p className="text-ink/80 font-inter text-base md:text-lg max-w-xl leading-relaxed pt-2 whitespace-pre-line">
              {description}
            </p>
          )}

          {/* Section B – Education */}
          {educationItems.length > 0 && (
            <div className="border border-ink/20 rounded-xl p-6 bg-paper/50 space-y-5">
              {educationLabel && (
                <div className="flex items-center gap-2 border-b border-ink/15 pb-3">
                  <GraduationCap size={18} strokeWidth={1.5} className="text-ink/70" />
                  <h4 className="font-inter font-medium text-xs tracking-widest uppercase text-ink">
                    {educationLabel}
                  </h4>
                </div>
              )}
              <div className="space-y-3 font-inter text-sm md:text-base text-ink">
                {educationItems.map((item) => (
                  <div
                    key={item.label}
                    className="grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-1 sm:gap-4 items-start"
                  >
                    <span className="font-medium tracking-wide uppercase text-xs text-ink/60 sm:mt-1">
                      {item.label}
                    </span>
                    <span className="text-ink/85">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section C – Areas of Interest */}
          {interests.length > 0 && (
            <div className="space-y-4">
              {interestsLabel && (
                <div className="flex items-center gap-2">
                  <Compass size={16} strokeWidth={1.5} className="text-ink/70" />
                  <h4 className="font-inter font-medium text-xs tracking-widest uppercase text-ink border-b border-ink/20 inline-block pb-1">
                    {interestsLabel}
                  </h4>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {interests.map((interest, idx) => (
                  <div
                    key={idx}
                    className="border border-ink/20 rounded-xl px-5 py-4 bg-paper/50 flex items-center gap-3"
                  >
                    <span className="font-bebas text-xl text-ink/40 leading-none">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="font-inter text-sm md:text-base text-ink">
                      {interest}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section D – Learning Approach */}
          {learningApproachDescription && (
            <div className="border border-ink/20 rounded-lg p-6 bg-paper/50 space-y-3">
              {learningApproachLabel && (
                <div className="flex items-center gap-2">
                  <BookOpen size={16} strokeWidth={1.5} className="text-ink/70" />
                  <h4 className="font-inter font-medium text-xs tracking-widest uppercase text-ink">
                    {learningApproachLabel}
                  </h4>
                </div>
              )}
              <p className="font-inter text-sm md:text-base leading-relaxed text-ink/80 whitespace-pre-line">
                {learningApproachDescription}
              </p>
            </div>
          )}

        </div>
      </div>
    </motion.section>
  );
}
