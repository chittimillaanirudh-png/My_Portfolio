import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import API_BASE from "../utils/api";
import SkillIcon from "../components/SkillIcon";
import initialPortfolio from "../data/portfolio.json";

export default function Skills() {
  const [skills, setSkills] = useState(initialPortfolio.skills || []);

  useEffect(() => {
    fetch(`${API_BASE}/api/portfolio`)
      .then((res) => {
        if (res.ok) return res.json();
        throw new Error("Failed to fetch skills");
      })
      .then((data) => {
        if (data && Array.isArray(data.skills)) {
          setSkills(data.skills);
        }
      })
      .catch((err) => console.error("Error loading skills:", err));
  }, []);

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } }
  };

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
      className="w-full bg-transparent py-24 relative z-20"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-12 flex flex-col lg:flex-row gap-16 lg:gap-8">

        {/* Left Side Content */}
        <div className="flex-1 lg:max-w-md xl:max-w-lg pr-4">
          <div className="mb-8">
            <span className="font-inter font-medium text-sm tracking-widest uppercase text-ink border-b border-ink/20 inline-block pb-1">
              MY SKILLS
            </span>
          </div>
          <h2 className="text-5xl md:text-7xl font-bebas leading-[0.85] tracking-tight text-ink mb-6">
            TOOLS I USE.<br />PROBLEMS I SOLVE.
          </h2>
          <p className="text-ink/80 font-inter text-base md:text-lg leading-relaxed mb-10">
            I enjoy turning ideas into efficient, scalable and impactful solutions. Here are the core skills I use to build and solve.
          </p>
          <button className="group flex items-center justify-center gap-2 btn-outline border border-ink bg-transparent text-ink hover:bg-ink hover:text-paper px-6 py-3 font-inter text-xs font-bold tracking-widest uppercase transition-all duration-300">
            KEEP LEARNING, KEEP BUILDING
            <ArrowUpRight size={16} className="transform transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
          </button>
        </div>

        {/* Right Side Cards Grid */}
        <div className="flex-1 w-full">
          <motion.div
            key={skills.length}
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
          >
            {skills.map((skill, index) => (
              <motion.div
                key={skill.id || index}
                variants={itemVariants}
                className="flex flex-col justify-between border border-ink/20 rounded-xl p-6 bg-paper/50 hover:bg-paper hover:border-ink/40 transition-colors duration-300 min-h-[16rem]"
              >
                <div>
                  <div className="flex justify-between items-start mb-6">
                    <div className="text-ink">
                      <SkillIcon iconName={skill.iconName} size={36} className="text-ink" />
                    </div>
                  </div>
                  <h3 className="font-bebas text-2xl tracking-wide text-ink mb-2 uppercase">
                    {skill.title}
                  </h3>
                  <p className="font-inter text-xs text-ink/80 leading-relaxed whitespace-pre-line">
                    {skill.desc || skill.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>

      </div>
    </motion.section>
  );
}
