import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { getCachedPortfolio, fetchLivePortfolio } from "../utils/portfolioStore";

export default function Projects() {
  const cached = getCachedPortfolio();
  const [projects, setProjects] = useState(() => (Array.isArray(cached?.projects) ? cached.projects : []));

  useEffect(() => {
    let isMounted = true;
    fetchLivePortfolio()
      .then((data) => {
        if (isMounted && data && Array.isArray(data.projects)) {
          setProjects(data.projects);
        }
      })
      .catch((err) => console.error("Error loading projects:", err));
    return () => {
      isMounted = false;
    };
  }, []);

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.15 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } }
  };

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
      className="w-full bg-transparent py-24 relative z-20"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-12">
        
        {/* Header Row */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end mb-16 gap-8">
          <div>
            <div className="mb-4">
              <span className="font-inter font-medium text-sm tracking-widest uppercase text-ink border-b border-ink/20 inline-block pb-1">
                MY WORK
              </span>
            </div>
            <h2 className="text-5xl md:text-7xl font-bebas leading-[0.85] tracking-tight text-ink">
              PROJECTS I'VE BUILT.
            </h2>
          </div>
          <div className="lg:max-w-md">
            <p className="text-ink/80 font-inter text-base leading-relaxed">
              Here are some of the projects I've worked on.<br/>Each one taught me something new and<br/>pushed me to grow.
            </p>
          </div>
        </div>

        {/* Projects Grid */}
        <motion.div
          key={projects.length}
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 xl:grid-cols-2 gap-8"
        >
          {projects.map((project, index) => {
            const projectLink = project.link || project.liveUrl;
            const projectPoints = Array.isArray(project.points) 
              ? project.points 
              : (project.points ? project.points.split('\n').filter(Boolean) : []);
            const projectTags = Array.isArray(project.tags) ? project.tags : [];

            return (
              <motion.div
                key={project.id || index}
                variants={itemVariants}
                className="group border border-ink/20 rounded-xl p-8 lg:p-10 bg-paper/50 hover:bg-paper hover:border-ink/40 transition-colors duration-300 relative flex flex-col h-full overflow-hidden"
              >
                {/* Top Link Icon */}
                {projectLink && (
                  <a
                    href={projectLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute top-8 right-8 text-ink/40 hover:text-ink hover:scale-110 group-hover:text-ink/70 transition-all duration-300 z-30"
                    title="View Live Site"
                  >
                    <ArrowUpRight size={24} />
                  </a>
                )}

                {/* Title Header */}
                <div className="flex items-center gap-4 mb-6 relative z-10 border-b border-ink/20 pb-6 w-full lg:w-[65%]">
                  {(project.image || "").trim() && (
                    <div className="w-16 h-16 border border-ink/20 rounded-xl flex items-center justify-center bg-paper text-ink overflow-hidden shrink-0">
                      <img
                        key={(project.image || "").trim()}
                        src={(project.image || "").trim()}
                        alt={project.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div>
                    <h3 className="font-bebas text-4xl tracking-wide text-ink">{project.title}</h3>
                    <p className="font-inter text-[10px] md:text-xs font-bold tracking-widest uppercase text-ink/70">
                      {project.subtitle || project.category || "Featured Project"}
                    </p>
                  </div>
                </div>

                {/* Content Container */}
                <div className="flex flex-col flex-1 relative z-10">
                  <p className="font-inter text-sm md:text-base text-ink/80 leading-relaxed mb-6 whitespace-pre-line">
                    {project.desc || project.description}
                  </p>
                  
                  {projectPoints.length > 0 && (
                    <ul className="space-y-3 mb-8">
                      {projectPoints.map((point, i) => (
                        <li key={i} className="flex items-start gap-3 font-inter text-sm text-ink/90">
                          <span className="text-ink/50 mt-0.5">→</span>
                          {point}
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Tech Stack */}
                  {projectTags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-auto">
                      {projectTags.map((tech, i) => (
                        <span key={i} className="px-3 py-1.5 border border-ink/30 text-ink text-[10px] font-inter font-bold uppercase tracking-wider rounded bg-paper/30">
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </motion.div>

      </div>
    </motion.section>
  );
}
