import React from "react";
import {
  Code2,
  Terminal,
  Cpu,
  Network,
  Globe,
  Globe2,
  Sparkles,
  BrainCircuit,
  Database,
  Layers,
  Layout,
  Server,
  Smartphone,
  Shield,
  Workflow,
  Palette,
  FileCode,
  Wrench,
  Infinity,
  GitBranch,
  Binary,
  Command,
  Lock,
  Cloud,
  Laptop,
  Zap,
  Boxes,
  FileJson,
  Bot
} from "lucide-react";

// Catalog of available skill symbols/icons for selection
export const SKILL_ICON_LIST = [
  // Text Badges & Languages
  { id: "Text:C", label: "C Language", category: "Languages", isText: true, text: "C" },
  { id: "Text:C++", label: "C++ Language", category: "Languages", isText: true, text: "C++" },
  { id: "Text:Python", label: "Python Badge", category: "Languages", isText: true, text: "PY" },
  { id: "Text:DSA", label: "DSA Badge", category: "Algorithms", isText: true, text: "DSA" },
  { id: "Text:</>", label: "</> Code Badge", category: "Web & Fullstack", isText: true, text: "</>" },
  { id: "Text:AI", label: "AI Badge", category: "AI & ML", isText: true, text: "AI" },
  { id: "Text:ML", label: "ML Badge", category: "AI & ML", isText: true, text: "ML" },
  { id: "Text:FULLSTACK", label: "Fullstack Text", category: "Web & Fullstack", isText: true, text: "FS" },
  { id: "Text:VIBE", label: "Vibe Coding", category: "Special", isText: true, text: "VIBE" },

  // Lucide Icons
  { id: "Terminal", label: "Terminal / Console", category: "Languages", icon: Terminal },
  { id: "Cpu", label: "CPU / Logic / Embedded", category: "Languages", icon: Cpu },
  { id: "Code2", label: "Code Editor", category: "Languages", icon: Code2 },
  { id: "Network", label: "Data Structures & Networks", category: "Algorithms", icon: Network },
  { id: "Globe", label: "Web Developer / Internet", category: "Web & Fullstack", icon: Globe },
  { id: "Globe2", label: "Global Web Platform", category: "Web & Fullstack", icon: Globe2 },
  { id: "Sparkles", label: "AI / Prompt Engineering", category: "AI & ML", icon: Sparkles },
  { id: "BrainCircuit", label: "Machine Learning / Brain", category: "AI & ML", icon: BrainCircuit },
  { id: "Bot", label: "AI Bot / Automation", category: "AI & ML", icon: Bot },
  { id: "Database", label: "Database / SQL / MongoDB", category: "Data & Backend", icon: Database },
  { id: "Server", label: "Backend Server / Node.js", category: "Data & Backend", icon: Server },
  { id: "Layers", label: "Full Stack Developer", category: "Web & Fullstack", icon: Layers },
  { id: "Layout", label: "Frontend / UI Design", category: "Web & Fullstack", icon: Layout },
  { id: "Smartphone", label: "Mobile App Development", category: "Web & Fullstack", icon: Smartphone },
  { id: "Shield", label: "Cybersecurity / Security", category: "Tools & Cloud", icon: Shield },
  { id: "Workflow", label: "DevOps & Workflows", category: "Tools & Cloud", icon: Workflow },
  { id: "GitBranch", label: "Git & Version Control", category: "Tools & Cloud", icon: GitBranch },
  { id: "Cloud", label: "Cloud Services (AWS/GCP)", category: "Tools & Cloud", icon: Cloud },
  { id: "Palette", label: "UI / UX Design", category: "Design & Tools", icon: Palette },
  { id: "Wrench", label: "Tools & Utilities", category: "Design & Tools", icon: Wrench },
  { id: "Binary", label: "Binary & Low Level", category: "Algorithms", icon: Binary },
  { id: "Infinity", label: "CI / CD Pipelines", category: "Tools & Cloud", icon: Infinity },
  { id: "Laptop", label: "Software Engineering", category: "Web & Fullstack", icon: Laptop },
  { id: "Zap", label: "Fast Performance", category: "Special", icon: Zap },
  { id: "Boxes", label: "Microservices & Modules", category: "Data & Backend", icon: Boxes },
  { id: "FileJson", label: "REST APIs & JSON", category: "Data & Backend", icon: FileJson }
];

const iconMap = {
  Terminal,
  Cpu,
  Code2,
  Network,
  Globe,
  Globe2,
  Sparkles,
  BrainCircuit,
  Database,
  Layers,
  Layout,
  Server,
  Smartphone,
  Shield,
  Workflow,
  Palette,
  FileCode,
  Wrench,
  Infinity,
  GitBranch,
  Binary,
  Command,
  Lock,
  Cloud,
  Laptop,
  Zap,
  Boxes,
  FileJson,
  Bot
};

export default function SkillIcon({ iconName, size = 36, className = "text-ink" }) {
  if (!iconName) {
    return <Code2 size={size} className={className} />;
  }

  // Handle Text badges (e.g. "Text:C", "Text:C++", "Text:DSA")
  if (typeof iconName === "string" && iconName.startsWith("Text:")) {
    const text = iconName.replace("Text:", "");
    if (text === "C") {
      return <div className={`font-bebas font-bold leading-none ${className}`} style={{ fontSize: `${size * 1.1}px` }}>C</div>;
    }
    if (text === "C++") {
      return (
        <div className={`font-bebas font-bold flex items-center leading-none ${className}`} style={{ fontSize: `${size * 0.9}px` }}>
          C<span className="text-[0.6em] ml-0.5">+</span><span className="text-[0.6em]">-</span>
        </div>
      );
    }
    if (text === "DSA" || text === "PY" || text === "AI" || text === "ML" || text === "FS" || text === "VIBE") {
      return (
        <div className={`font-bebas font-bold tracking-wider px-2 py-0.5 border border-ink/40 rounded-lg text-center leading-none ${className}`} style={{ fontSize: `${size * 0.5}px` }}>
          {text}
        </div>
      );
    }
    return (
      <div className={`border-2 border-ink rounded-lg flex items-center justify-center font-bold px-1.5 py-0.5 font-mono ${className}`} style={{ fontSize: `${size * 0.4}px` }}>
        {text}
      </div>
    );
  }

  // Handle Lucide icon lookup
  const IconComponent = iconMap[iconName];
  if (IconComponent) {
    return <IconComponent size={size} className={className} strokeWidth={1.5} />;
  }

  // Default fallback
  return <Code2 size={size} className={className} strokeWidth={1.5} />;
}
