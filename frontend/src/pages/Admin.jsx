import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  LogIn, Lock, User, Save, Plus, Trash2, Edit3, LogOut, 
  Terminal, Cpu, Code2, Network, Globe, Sparkles, AlertCircle, CheckCircle, RefreshCw, Eye, Search, Layers, X, ArrowUpRight, Laptop, Pill, Maximize2, Monitor, Smartphone, Download, ArrowUp, ArrowDown
} from "lucide-react";
import Toast from "../components/Toast";
import API_BASE from "../utils/api";
import Logo from "../components/Logo";
import SkillIcon, { SKILL_ICON_LIST } from "../components/SkillIcon";
import { setCachedPortfolio, fetchLivePortfolio } from "../utils/portfolioStore";

// Preset tech tags for quick selection in Projects
const PRESET_TECH_TAGS = [
  "React", "Node.js", "Express", "MongoDB", "Tailwind CSS",
  "Python", "C++", "C", "Firebase", "Gemini AI", "Vercel",
  "REST API", "Next.js", "JavaScript", "HTML5", "CSS3",
  "Git", "AWS", "GCP", "Docker", "Redux", "TypeScript"
];

// Default About Page structure for Admin editing and legacy DB migration
const DEFAULT_ABOUT_ADMIN = {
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

function normalizeAboutForAdmin(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  return {
    title: src.title !== undefined ? src.title : DEFAULT_ABOUT_ADMIN.title,
    statement: src.statement ? src.statement : DEFAULT_ABOUT_ADMIN.statement,
    description: src.description !== undefined ? src.description : DEFAULT_ABOUT_ADMIN.description,
    imageUrl: src.imageUrl !== undefined ? src.imageUrl : DEFAULT_ABOUT_ADMIN.imageUrl,
    educationLabel: src.educationLabel !== undefined ? src.educationLabel : DEFAULT_ABOUT_ADMIN.educationLabel,
    educationDetails: src.educationDetails !== undefined
      ? { ...DEFAULT_ABOUT_ADMIN.educationDetails, ...src.educationDetails }
      : { ...DEFAULT_ABOUT_ADMIN.educationDetails },
    interestsLabel: src.interestsLabel !== undefined ? src.interestsLabel : DEFAULT_ABOUT_ADMIN.interestsLabel,
    interests: Array.isArray(src.interests) ? [...src.interests] : [...DEFAULT_ABOUT_ADMIN.interests],
    learningApproachLabel: src.learningApproachLabel !== undefined
      ? src.learningApproachLabel
      : DEFAULT_ABOUT_ADMIN.learningApproachLabel,
    learningApproachDescription: src.learningApproachDescription !== undefined
      ? src.learningApproachDescription
      : DEFAULT_ABOUT_ADMIN.learningApproachDescription
  };
}

export default function Admin() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [adminId, setAdminId] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isSubmittingLogin, setIsSubmittingLogin] = useState(false);

  // Tabs: 'banner' | 'about' | 'skills' | 'experience' | 'projects' | 'messages'
  const [activeTab, setActiveTab] = useState("banner");
  
  // Portfolio Data
  const [portfolio, setPortfolio] = useState({
    homeBanner: {
      title: "",
      subtitle: "",
      roles: "",
      description: "",
      imageUrl: ""
    },
    skills: [],
    projects: [],
    about: normalizeAboutForAdmin(DEFAULT_ABOUT_ADMIN),
    experience: [],
    contactMessages: []
  });

  const [isLoadingData, setIsLoadingData] = useState(true);
  const [toast, setToast] = useState(null);

  // Modals / Editors State
  const [editingSkill, setEditingSkill] = useState(null);
  const [editingProject, setEditingProject] = useState(null);
  const [editingExperience, setEditingExperience] = useState(null);
  const [customTagInput, setCustomTagInput] = useState("");
  const [newInterestInput, setNewInterestInput] = useState("");
  
  // Icon Selector Modal State inside Skill Editor
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [iconSearch, setIconSearch] = useState("");
  const [iconCategory, setIconCategory] = useState("All");
  
  // Custom Confirmation Modal State
  const [confirmDelete, setConfirmDelete] = useState(null); // { type, id, name }

  // Full-Screen Zoom Preview Modal State
  const [previewZoom, setPreviewZoom] = useState(null); // null | "banner" | "skill" | "project"
  const [previewDevice, setPreviewDevice] = useState("desktop"); // "desktop" | "mobile"

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && previewZoom) {
        setPreviewZoom(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [previewZoom]);

  useEffect(() => {
    // Check session
    const token = sessionStorage.getItem("admin_token");
    if (token) {
      setIsLoggedIn(true);
    }
    
    // Fetch data
    fetchPortfolio();
  }, []);

  const fetchPortfolio = async () => {
    setIsLoadingData(true);
    try {
      const data = await fetchLivePortfolio({ force: true });
      if (data) {
        setPortfolio(prev => ({
          ...prev,
          ...data,
          about: normalizeAboutForAdmin(data.about),
          homeBanner: { ...prev.homeBanner, ...(data.homeBanner || {}) }
        }));
      }
    } catch (err) {
      console.error("Failed to fetch portfolio data:", err);
    } finally {
      setIsLoadingData(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!adminId || !password) {
      setLoginError("Please enter both Admin ID and Password");
      return;
    }

    setIsSubmittingLogin(true);
    setLoginError("");

    try {
      const res = await fetch(`${API_BASE}/api/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminId, password })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        sessionStorage.setItem("admin_token", data.token);
        setIsLoggedIn(true);
        setToast({ message: "Successfully logged in as Admin!", type: "success" });
      } else {
        setLoginError(data.error || "Authentication failed");
      }
    } catch (err) {
      setLoginError("Server communication error. Please try again.");
    } finally {
      setIsSubmittingLogin(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("admin_token");
    setIsLoggedIn(false);
    setAdminId("");
    setPassword("");
    setToast({ message: "Logged out successfully", type: "success" });
  };

  const savePortfolio = async (updatedData) => {
    const token = sessionStorage.getItem("admin_token");
    try {
      const res = await fetch(`${API_BASE}/api/portfolio`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(updatedData)
      });

      if (res.ok) {
        const resData = await res.json();
        const freshPortfolio = resData.data || updatedData;
        setPortfolio(freshPortfolio);
        setCachedPortfolio(freshPortfolio);
        setToast({ message: "Portfolio saved and updated successfully!", type: "success" });
        return true;
      } else {
        const errData = await res.json();
        setToast({ message: errData.error || "Failed to save portfolio.", type: "error" });
        return false;
      }
    } catch (err) {
      setToast({ message: "Failed to connect to the server.", type: "error" });
      return false;
    }
  };

  // Helper for textareas to handle Tab key for indentation
  const handleKeyDownTab = (e) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.target;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const value = target.value;
      target.value = value.substring(0, start) + "  " + value.substring(end);
      target.selectionStart = target.selectionEnd = start + 2;
    }
  };

  // Home Banner Editors
  const handleBannerChange = (field, value) => {
    setPortfolio({
      ...portfolio,
      homeBanner: {
        ...portfolio.homeBanner,
        [field]: value
      }
    });
  };

  const handleSaveBanner = async () => {
    const normalizedPortfolio = {
      ...portfolio,
      homeBanner: {
        ...portfolio.homeBanner,
        imageUrl: (portfolio.homeBanner?.imageUrl || "").trim()
      }
    };
    await savePortfolio(normalizedPortfolio);
  };

  // Skill Handlers
  const handleAddSkillInit = () => {
    setEditingSkill({
      id: String(portfolio.skills.length + 1).padStart(2, "0"),
      title: "",
      desc: "",
      iconName: "Terminal"
    });
  };

  const handleEditSkillInit = (skill) => {
    setEditingSkill({ ...skill });
  };

  const handleSaveSkill = async () => {
    if (!editingSkill.title || !(editingSkill.desc || editingSkill.description)) {
      setToast({ message: "Please enter title and description for the skill.", type: "error" });
      return;
    }

    let updatedSkills = [...portfolio.skills];
    const index = updatedSkills.findIndex(s => s.id === editingSkill.id);
    
    const skillToSave = {
      ...editingSkill,
      desc: editingSkill.desc || editingSkill.description
    };

    if (index >= 0) {
      updatedSkills[index] = skillToSave;
    } else {
      updatedSkills.push(skillToSave);
    }

    const updatedPortfolio = { ...portfolio, skills: updatedSkills };
    const success = await savePortfolio(updatedPortfolio);
    if (success) {
      setEditingSkill(null);
    }
  };

  const handleDeleteSkill = async (id) => {
    setConfirmDelete({ type: "skill", id, name: "this skill" });
  };

  // Project Handlers
  const handleAddProjectInit = () => {
    setEditingProject({
      id: Date.now().toString(),
      title: "",
      subtitle: "",
      category: "Live Project",
      desc: "",
      image: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=800&q=80",
      tags: ["React", "Node.js", "Tailwind CSS"],
      points: [],
      pointsText: "",
      link: ""
    });
  };

  const handleEditProjectInit = (project) => {
    const pointsArr = Array.isArray(project.points) ? project.points : (project.points ? project.points.split('\n').filter(Boolean) : []);
    setEditingProject({
      ...project,
      points: pointsArr,
      pointsText: pointsArr.join("\n"),
      tags: Array.isArray(project.tags) ? project.tags : []
    });
  };

  const toggleProjectTag = (tag) => {
    if (!editingProject) return;
    const currentTags = editingProject.tags || [];
    if (currentTags.includes(tag)) {
      setEditingProject({ ...editingProject, tags: currentTags.filter(t => t !== tag) });
    } else {
      setEditingProject({ ...editingProject, tags: [...currentTags, tag] });
    }
  };

  const removeProjectTag = (tagToRemove) => {
    if (!editingProject) return;
    const currentTags = editingProject.tags || [];
    setEditingProject({ ...editingProject, tags: currentTags.filter(t => t !== tagToRemove) });
  };

  const addCustomProjectTag = () => {
    if (!customTagInput.trim() || !editingProject) return;
    const tag = customTagInput.trim();
    if (!editingProject.tags.includes(tag)) {
      setEditingProject({ ...editingProject, tags: [...editingProject.tags, tag] });
    }
    setCustomTagInput("");
  };

  const handleSaveProject = async () => {
    if (!editingProject.title || !(editingProject.desc || editingProject.description)) {
      setToast({ message: "Please fill out project title and description", type: "error" });
      return;
    }

    let updatedProjects = [...portfolio.projects];
    let index = -1;
    if (editingProject.id) {
      index = updatedProjects.findIndex(p => p.id === editingProject.id);
    } else {
      index = updatedProjects.findIndex(p => p.title === editingProject.title);
    }

    const pointsParsed = editingProject.pointsText !== undefined 
      ? editingProject.pointsText.split("\n").map(p => p.trim()).filter(Boolean)
      : (Array.isArray(editingProject.points) ? editingProject.points : []);

    const projectToSave = {
      ...editingProject,
      points: pointsParsed,
      id: editingProject.id || Date.now().toString()
    };
    delete projectToSave.pointsText;

    if (index >= 0) {
      updatedProjects[index] = projectToSave;
    } else {
      updatedProjects.push(projectToSave);
    }

    const updatedPortfolio = { ...portfolio, projects: updatedProjects };
    const success = await savePortfolio(updatedPortfolio);
    if (success) {
      setEditingProject(null);
    }
  };

  const handleDeleteProject = async (id) => {
    setConfirmDelete({ type: "project", id, name: "this project" });
  };

  // Experience Handlers
  const handleAddExperienceInit = () => {
    setEditingExperience({
      id: Date.now().toString(),
      role: "",
      company: "",
      duration: "",
      description: ""
    });
  };

  const handleEditExperienceInit = (exp) => {
    setEditingExperience({ ...exp });
  };

  const handleSaveExperience = async () => {
    if (!editingExperience.role || !editingExperience.company) {
      setToast({ message: "Please fill out role and company", type: "error" });
      return;
    }

    let updatedExp = [...(portfolio.experience || [])];
    let index = -1;
    if (editingExperience.id) {
      index = updatedExp.findIndex(e => e.id === editingExperience.id);
    }

    const expToSave = { ...editingExperience, id: editingExperience.id || Date.now().toString() };

    if (index >= 0) {
      updatedExp[index] = expToSave;
    } else {
      updatedExp.push(expToSave);
    }

    const updatedPortfolio = { ...portfolio, experience: updatedExp };
    const success = await savePortfolio(updatedPortfolio);
    if (success) {
      setEditingExperience(null);
    }
  };

  const handleDeleteExperience = async (id) => {
    setConfirmDelete({ type: "experience", id, name: "this experience entry" });
  };

  // About Handlers
  const handleAboutChange = (field, value) => {
    setPortfolio((prev) => ({
      ...prev,
      about: {
        ...prev.about,
        [field]: value
      }
    }));
  };

  const handleEducationChange = (field, value) => {
    setPortfolio((prev) => ({
      ...prev,
      about: {
        ...prev.about,
        educationDetails: {
          ...(prev.about?.educationDetails || {}),
          [field]: value
        }
      }
    }));
  };

  const handleAddInterest = () => {
    const trimmed = newInterestInput.trim();
    if (!trimmed) return;
    setPortfolio((prev) => ({
      ...prev,
      about: {
        ...prev.about,
        interests: [...(prev.about?.interests || []), trimmed]
      }
    }));
    setNewInterestInput("");
  };

  const handleUpdateInterest = (index, value) => {
    setPortfolio((prev) => {
      const updated = [...(prev.about?.interests || [])];
      updated[index] = value;
      return {
        ...prev,
        about: {
          ...prev.about,
          interests: updated
        }
      };
    });
  };

  const handleDeleteInterest = (index) => {
    setPortfolio((prev) => ({
      ...prev,
      about: {
        ...prev.about,
        interests: (prev.about?.interests || []).filter((_, i) => i !== index)
      }
    }));
  };

  const handleMoveInterest = (index, direction) => {
    setPortfolio((prev) => {
      const list = [...(prev.about?.interests || [])];
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= list.length) return prev;
      [list[index], list[targetIndex]] = [list[targetIndex], list[index]];
      return {
        ...prev,
        about: {
          ...prev.about,
          interests: list
        }
      };
    });
  };

  const handleSaveAbout = async () => {
    const currentAbout = normalizeAboutForAdmin(portfolio.about);
    const cleanedAbout = {
      title: currentAbout.title.trim(),
      statement: currentAbout.statement.trim(),
      description: currentAbout.description.trim(),
      imageUrl: (currentAbout.imageUrl || "").trim(),
      educationLabel: currentAbout.educationLabel.trim(),
      educationDetails: {
        degree: (currentAbout.educationDetails?.degree || "").trim(),
        department: (currentAbout.educationDetails?.department || "").trim(),
        specialization: (currentAbout.educationDetails?.specialization || "").trim(),
        institution: (currentAbout.educationDetails?.institution || "").trim(),
        academicLevel: (currentAbout.educationDetails?.academicLevel || "").trim()
      },
      interestsLabel: currentAbout.interestsLabel.trim(),
      interests: (currentAbout.interests || []).map((item) => item.trim()).filter(Boolean),
      learningApproachLabel: currentAbout.learningApproachLabel.trim(),
      learningApproachDescription: currentAbout.learningApproachDescription.trim()
    };

    const updatedPortfolio = {
      ...portfolio,
      about: cleanedAbout
    };
    await savePortfolio(updatedPortfolio);
  };

  // General Delete Confirmation
  const confirmDeleteAction = async () => {
    if (!confirmDelete) return;
    
    let updatedPortfolio = { ...portfolio };
    
    if (confirmDelete.type === "skill") {
      updatedPortfolio.skills = portfolio.skills.filter(s => s.id !== confirmDelete.id);
    } else if (confirmDelete.type === "project") {
      updatedPortfolio.projects = portfolio.projects.filter(p => p.id !== confirmDelete.id);
    } else if (confirmDelete.type === "experience") {
      updatedPortfolio.experience = portfolio.experience.filter(e => e.id !== confirmDelete.id);
    }

    const success = await savePortfolio(updatedPortfolio);
    if (success) {
      setConfirmDelete(null);
    }
  };

  // Icon Selector Filtered List
  const filteredIcons = SKILL_ICON_LIST.filter(item => {
    const matchesCategory = iconCategory === "All" || item.category === iconCategory;
    const matchesSearch = item.label.toLowerCase().includes(iconSearch.toLowerCase()) || 
                          item.id.toLowerCase().includes(iconSearch.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const categories = ["All", "Languages", "Algorithms", "Web & Fullstack", "AI & ML", "Data & Backend", "Tools & Cloud", "Special"];

  // Login view
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen flex items-center justify-center pt-32 pb-24 px-8 bg-transparent text-ink relative">
        {toast && (
          <Toast
            message={toast.message}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        )}

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative z-10 w-full max-w-md p-8 space-y-8"
        >
          <div className="text-center space-y-3">
            <div className="w-24 h-24 mx-auto flex items-center justify-center">
              <Logo className="w-24 h-24 text-ink" />
            </div>
            <h1 className="text-2xl font-bebas font-light uppercase tracking-widest text-ink">
              Admin Authentication
            </h1>
            <p className="text-xs text-ink/60 font-inter tracking-wider uppercase">
              Provide credentials to access control panel
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6 font-inter">
            {loginError && (
              <div className="p-4 bg-ink/5 border border-ink/20 rounded-xl flex items-center gap-3 text-xs text-ink">
                <AlertCircle size={16} />
                <span>{loginError}</span>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                Admin ID
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-ink/50">
                  <User size={16} />
                </span>
                <input
                  type="text"
                  placeholder="admin"
                  value={adminId}
                  onChange={(e) => setAdminId(e.target.value)}
                  className="w-full bg-paper border border-ink/20 rounded-xl pl-12 pr-4 py-4 text-ink focus:outline-none focus:border-ink/40 transition-colors"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                Password
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-ink/50">
                  <Lock size={16} />
                </span>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-paper border border-ink/20 rounded-xl pl-12 pr-4 py-4 text-ink focus:outline-none focus:border-ink/40 transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmittingLogin}
              className="w-full flex items-center justify-center gap-2 py-4 rounded-xl bg-transparent border border-ink/30 text-ink font-bold hover:bg-ink hover:text-paper transition-all duration-300 font-bebas uppercase text-xs tracking-widest"
            >
              {isSubmittingLogin ? (
                <>
                  <RefreshCw className="animate-spin" size={16} />
                  <span>Verifying...</span>
                </>
              ) : (
                <>
                  <LogIn size={16} />
                  <span>Sign In</span>
                </>
              )}
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  // Dashboard view
  return (
    <div className="min-h-screen pt-32 pb-24 px-6 md:px-12 max-w-7xl mx-auto w-full relative z-10 font-inter text-ink">
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* Header Area */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12 pb-6 border-b border-ink/10">
        <div className="space-y-2">
          <div className="inline-block px-3 py-1 border border-ink/20 rounded-full">
            <span className="label-md uppercase tracking-[0.2em] text-ink text-[10px] font-bebas">
              Control Center
            </span>
          </div>
          <h1 className="text-4xl md:text-5xl font-bebas font-light tracking-tight">
            Portfolio Admin Panel
          </h1>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-2 px-6 py-3 rounded-full border border-ink/20 text-ink hover:bg-ink/5 hover:border-ink transition-all duration-300 text-xs uppercase tracking-widest font-bebas"
        >
          <LogOut size={14} />
          <span>Logout</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 border-b border-ink/10 pb-4 mb-8 font-bebas text-xs tracking-widest uppercase overflow-x-auto whitespace-nowrap">
        <button
          onClick={() => setActiveTab("banner")}
          className={`pb-2 px-4 transition-all duration-300 relative ${
            activeTab === "banner" ? "text-ink font-bold" : "text-ink/60 hover:text-ink font-bold"
          }`}
        >
          Hero Banner
          {activeTab === "banner" && (
            <motion.div layoutId="tab-line" className="absolute bottom-0 left-0 right-0 h-[2px] bg-ink" />
          )}
        </button>
        <button
          onClick={() => setActiveTab("about")}
          className={`pb-2 px-4 transition-all duration-300 relative ${
            activeTab === "about" ? "text-ink font-bold" : "text-ink/60 hover:text-ink font-bold"
          }`}
        >
          About
          {activeTab === "about" && (
            <motion.div layoutId="tab-line" className="absolute bottom-0 left-0 right-0 h-[2px] bg-ink" />
          )}
        </button>
        <button
          onClick={() => setActiveTab("skills")}
          className={`pb-2 px-4 transition-all duration-300 relative ${
            activeTab === "skills" ? "text-ink font-bold" : "text-ink/60 hover:text-ink font-bold"
          }`}
        >
          Skills
          {activeTab === "skills" && (
            <motion.div layoutId="tab-line" className="absolute bottom-0 left-0 right-0 h-[2px] bg-ink" />
          )}
        </button>
        <button
          onClick={() => setActiveTab("experience")}
          className={`pb-2 px-4 transition-all duration-300 relative ${
            activeTab === "experience" ? "text-ink font-bold" : "text-ink/60 hover:text-ink font-bold"
          }`}
        >
          Experience
          {activeTab === "experience" && (
            <motion.div layoutId="tab-line" className="absolute bottom-0 left-0 right-0 h-[2px] bg-ink" />
          )}
        </button>
        <button
          onClick={() => setActiveTab("projects")}
          className={`pb-2 px-4 transition-all duration-300 relative ${
            activeTab === "projects" ? "text-ink font-bold" : "text-ink/60 hover:text-ink font-bold"
          }`}
        >
          Projects
          {activeTab === "projects" && (
            <motion.div layoutId="tab-line" className="absolute bottom-0 left-0 right-0 h-[2px] bg-ink" />
          )}
        </button>
        <button
          onClick={() => setActiveTab("messages")}
          className={`pb-2 px-4 transition-all duration-300 relative ${
            activeTab === "messages" ? "text-ink font-bold" : "text-ink/60 hover:text-ink font-bold"
          }`}
        >
          Messages
          {activeTab === "messages" && (
            <motion.div layoutId="tab-line" className="absolute bottom-0 left-0 right-0 h-[2px] bg-ink" />
          )}
        </button>
      </div>

      {isLoadingData ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4 text-ink/60">
          <RefreshCw className="animate-spin text-ink font-bold" size={36} />
          <span className="text-xs uppercase tracking-widest font-bebas">Loading Configuration...</span>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          {/* TAB 1: HERO BANNER WITH LIVE PUBLIC PREVIEW */}
          {activeTab === "banner" && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-8"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Left 7 Columns: Form Inputs */}
                <div className="lg:col-span-7 bg-paper border border-ink/10 p-5 md:p-8 rounded-2xl space-y-6">
                  <h3 className="text-lg font-bebas font-light uppercase tracking-widest text-ink mb-2">
                    Edit Homepage Hero Banner Settings
                  </h3>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                        Main Title Header
                      </label>
                      <input
                        type="text"
                        value={portfolio.homeBanner?.title || ""}
                        onChange={(e) => handleBannerChange("title", e.target.value)}
                        className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                        Secondary Subtitle
                      </label>
                      <input
                        type="text"
                        value={portfolio.homeBanner?.subtitle || ""}
                        onChange={(e) => handleBannerChange("subtitle", e.target.value)}
                        className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                        Roles / Status (Separated by |)
                      </label>
                      <input
                        type="text"
                        value={portfolio.homeBanner?.roles || ""}
                        onChange={(e) => handleBannerChange("roles", e.target.value)}
                        className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                        Portrait Image URL
                      </label>
                      <input
                        type="text"
                        value={portfolio.homeBanner?.imageUrl || ""}
                        onChange={(e) => handleBannerChange("imageUrl", e.target.value)}
                        className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                        Detailed Description
                      </label>
                      <textarea
                        rows={4}
                        onKeyDown={handleKeyDownTab}
                        value={portfolio.homeBanner?.description || ""}
                        onChange={(e) => handleBannerChange("description", e.target.value)}
                        className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50 resize-none font-inter text-sm"
                      />
                    </div>
                  </div>

                  <div className="pt-4">
                    <button
                      onClick={handleSaveBanner}
                      className="flex items-center gap-2 px-8 py-4 bg-ink text-paper rounded-full font-bebas uppercase text-xs tracking-widest hover:bg-ink/90 transition-all duration-300"
                    >
                      <Save size={16} />
                      <span>Save Banner Settings</span>
                    </button>
                  </div>
                </div>

                {/* Right 5 Columns: Live Public Banner Preview Box */}
                <div className="lg:col-span-5 border border-ink/20 rounded-2xl p-6 bg-paper/80 space-y-4">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-ink/10 text-xs font-bebas uppercase tracking-widest text-ink/70">
                    <div className="flex items-center gap-2">
                      <Eye size={16} />
                      <span>Live Homepage Hero Preview</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => { setPreviewDevice("desktop"); setPreviewZoom("banner"); }}
                      className="flex items-center gap-1.5 px-3 py-1 rounded-full border border-ink/30 text-ink hover:bg-ink hover:text-paper transition-colors text-[10px] font-bebas uppercase tracking-widest"
                      title="Zoom preview to full screen"
                    >
                      <Maximize2 size={12} />
                      <span>Zoom</span>
                    </button>
                  </div>

                  <div className="p-6 border border-ink/20 rounded-xl bg-paper/50 space-y-4 font-inter text-ink">
                    <p className="text-sm font-medium">{portfolio.homeBanner?.subtitle || "Hello, I'm"}</p>
                    <h1 className="text-4xl font-bebas leading-none tracking-tight">
                      {(portfolio.homeBanner?.title || "ANIRUDH CHITTIMILLA").split(' ').map((word, i) => (
                        <span key={i} className="block">{word}</span>
                      ))}
                    </h1>
                    <h2 className="text-xs font-bold tracking-widest uppercase opacity-70">
                      {portfolio.homeBanner?.roles || "DEVELOPER | DESIGNER"}
                    </h2>
                    {portfolio.homeBanner?.imageUrl && (
                      <div className="w-full h-40 overflow-hidden rounded-lg border border-ink/20">
                        <img src={portfolio.homeBanner.imageUrl} alt="Preview" className="w-full h-full object-cover" />
                      </div>
                    )}
                    <p className="text-xs text-ink/80 leading-relaxed whitespace-pre-line">
                      {portfolio.homeBanner?.description || "Description preview..."}
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* TAB 2: ABOUT PAGE */}
          {activeTab === "about" && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-8 max-w-4xl"
            >
              <div className="bg-paper border border-ink/10 p-5 md:p-8 rounded-2xl space-y-8">
                <h3 className="text-lg font-bebas font-light uppercase tracking-widest text-ink">
                  Edit About Page Settings
                </h3>

                {/* Section A: Introduction */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bebas uppercase tracking-widest text-ink/70 border-b border-ink/10 pb-2">
                    1. Introduction
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                        Section Label
                      </label>
                      <input
                        type="text"
                        value={portfolio.about?.title ?? ""}
                        onChange={(e) => handleAboutChange("title", e.target.value)}
                        className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50"
                        placeholder="e.g. ABOUT ME"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                        Main Heading
                      </label>
                      <input
                        type="text"
                        value={portfolio.about?.statement ?? ""}
                        onChange={(e) => handleAboutChange("statement", e.target.value)}
                        className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50"
                        placeholder="e.g. A LITTLE ABOUT MYSELF."
                      />
                    </div>

                    <div className="col-span-1 md:col-span-2 space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                        Introduction Description
                      </label>
                      <textarea
                        rows={6}
                        onKeyDown={handleKeyDownTab}
                        value={portfolio.about?.description ?? ""}
                        onChange={(e) => handleAboutChange("description", e.target.value)}
                        className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50 resize-y font-inter text-sm"
                        placeholder="Write a brief student introduction..."
                      />
                    </div>

                    <div className="col-span-1 md:col-span-2 space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                        Portrait Image Link (URL)
                      </label>
                      <input
                        type="text"
                        value={portfolio.about?.imageUrl ?? ""}
                        onChange={(e) => handleAboutChange("imageUrl", e.target.value)}
                        className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50"
                        placeholder="https://res.cloudinary..."
                      />
                    </div>
                  </div>
                </div>

                {/* Section B: Education Details */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bebas uppercase tracking-widest text-ink/70 border-b border-ink/10 pb-2">
                    2. Education Details
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="col-span-1 md:col-span-2 space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                        Education Section Label
                      </label>
                      <input
                        type="text"
                        value={portfolio.about?.educationLabel ?? ""}
                        onChange={(e) => handleAboutChange("educationLabel", e.target.value)}
                        className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50"
                        placeholder="e.g. EDUCATION"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                        Degree
                      </label>
                      <input
                        type="text"
                        value={portfolio.about?.educationDetails?.degree ?? ""}
                        onChange={(e) => handleEducationChange("degree", e.target.value)}
                        className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50"
                        placeholder="e.g. Bachelor of Technology (B.Tech)"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                        Department
                      </label>
                      <input
                        type="text"
                        value={portfolio.about?.educationDetails?.department ?? ""}
                        onChange={(e) => handleEducationChange("department", e.target.value)}
                        className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50"
                        placeholder="e.g. Computer Science and Engineering"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                        Specialization
                      </label>
                      <input
                        type="text"
                        value={portfolio.about?.educationDetails?.specialization ?? ""}
                        onChange={(e) => handleEducationChange("specialization", e.target.value)}
                        className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50"
                        placeholder="e.g. Artificial Intelligence & Machine Learning"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                        Academic Level
                      </label>
                      <input
                        type="text"
                        value={portfolio.about?.educationDetails?.academicLevel ?? ""}
                        onChange={(e) => handleEducationChange("academicLevel", e.target.value)}
                        className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50"
                        placeholder="e.g. Third Year Undergraduate Student"
                      />
                    </div>

                    <div className="col-span-1 md:col-span-2 space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                        Institution
                      </label>
                      <input
                        type="text"
                        value={portfolio.about?.educationDetails?.institution ?? ""}
                        onChange={(e) => handleEducationChange("institution", e.target.value)}
                        className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50"
                        placeholder="e.g. Sree Dattha Institute of Engineering and Science"
                      />
                    </div>
                  </div>
                </div>

                {/* Section C: Areas of Interest */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bebas uppercase tracking-widest text-ink/70 border-b border-ink/10 pb-2">
                    3. Areas of Interest
                  </h4>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                        Areas of Interest Section Label
                      </label>
                      <input
                        type="text"
                        value={portfolio.about?.interestsLabel ?? ""}
                        onChange={(e) => handleAboutChange("interestsLabel", e.target.value)}
                        className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50"
                        placeholder="e.g. AREAS OF INTEREST"
                      />
                    </div>

                    <div className="space-y-3">
                      {(portfolio.about?.interests || []).length === 0 ? (
                        <p className="text-xs text-ink/50 italic">No areas of interest added yet.</p>
                      ) : (
                        (portfolio.about?.interests || []).map((interest, idx, arr) => (
                          <div key={idx} className="flex items-center gap-2">
                            <span className="text-xs font-mono text-ink/50 w-6 text-center shrink-0">
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <input
                              type="text"
                              value={interest}
                              onChange={(e) => handleUpdateInterest(idx, e.target.value)}
                              className="flex-1 bg-paper border border-ink/20 rounded-xl px-4 py-2.5 text-sm text-ink focus:outline-none focus:border-ink/50"
                              placeholder="Area of interest"
                            />
                            <button
                              type="button"
                              onClick={() => handleMoveInterest(idx, -1)}
                              disabled={idx === 0}
                              className="p-2 rounded-lg border border-ink/20 text-ink hover:bg-ink/5 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                              title="Move up"
                            >
                              <ArrowUp size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveInterest(idx, 1)}
                              disabled={idx === arr.length - 1}
                              className="p-2 rounded-lg border border-ink/20 text-ink hover:bg-ink/5 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                              title="Move down"
                            >
                              <ArrowDown size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteInterest(idx)}
                              className="p-2 rounded-lg border border-ink/20 text-ink hover:bg-ink hover:text-paper transition-colors"
                              title="Delete interest"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="flex gap-2 pt-2">
                      <input
                        type="text"
                        placeholder="Add new area of interest..."
                        value={newInterestInput}
                        onChange={(e) => setNewInterestInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddInterest();
                          }
                        }}
                        className="flex-1 bg-paper border border-ink/20 rounded-xl px-4 py-2.5 text-sm text-ink focus:outline-none focus:border-ink/50"
                      />
                      <button
                        type="button"
                        onClick={handleAddInterest}
                        className="flex items-center gap-1.5 px-5 py-2.5 bg-ink text-paper rounded-xl text-xs font-bebas tracking-widest uppercase hover:bg-ink/90 transition-colors shrink-0"
                      >
                        <Plus size={14} />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Section D: Learning Approach */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bebas uppercase tracking-widest text-ink/70 border-b border-ink/10 pb-2">
                    4. Learning Approach
                  </h4>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                        Section Label
                      </label>
                      <input
                        type="text"
                        value={portfolio.about?.learningApproachLabel ?? ""}
                        onChange={(e) => handleAboutChange("learningApproachLabel", e.target.value)}
                        className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50"
                        placeholder="e.g. MY APPROACH TO LEARNING"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                        Description
                      </label>
                      <textarea
                        rows={4}
                        onKeyDown={handleKeyDownTab}
                        value={portfolio.about?.learningApproachDescription ?? ""}
                        onChange={(e) => handleAboutChange("learningApproachDescription", e.target.value)}
                        className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50 resize-y font-inter text-sm"
                        placeholder="Describe your approach to learning..."
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-ink/10">
                  <button
                    onClick={handleSaveAbout}
                    className="flex items-center gap-2 px-8 py-4 bg-ink text-paper rounded-full font-bebas uppercase text-xs tracking-widest hover:bg-ink/90 transition-all duration-300"
                  >
                    <Save size={16} />
                    <span>Save About Content</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* TAB 3: SKILLS LIST WITH LIVE PREVIEW & RICH ICON SELECTOR */}
          {activeTab === "skills" && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-8"
            >
              {/* Controls */}
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bebas font-light uppercase tracking-widest text-ink/60">
                  Manage Technical Skills
                </h3>
                <button
                  onClick={handleAddSkillInit}
                  className="flex items-center gap-2 px-6 py-3 rounded-full bg-ink text-paper transition-all duration-300 text-xs uppercase tracking-widest font-bebas"
                >
                  <Plus size={16} />
                  <span>Add Skill</span>
                </button>
              </div>

              {/* Skills Editor Frame with Live Demo Preview */}
              {editingSkill && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="bg-paper border border-ink/20 p-5 md:p-8 rounded-2xl space-y-6"
                >
                  <div className="flex justify-between items-center">
                    <h4 className="text-md font-bebas text-ink font-bold uppercase tracking-widest">
                      {editingSkill.title ? `Edit Skill: ${editingSkill.title}` : "Add New Skill"}
                    </h4>
                    <span className="text-xs font-mono opacity-50">ID: {editingSkill.id}</span>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Left 7 Columns: Form Inputs */}
                    <div className="lg:col-span-7 space-y-6">
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                          Skill Title
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. C++ or FULL STACK"
                          value={editingSkill.title}
                          onChange={(e) => setEditingSkill({ ...editingSkill, title: e.target.value })}
                          className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50 font-inter"
                        />
                      </div>

                      {/* Icon/Symbol Picker Field */}
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                          Selected Symbol / Icon
                        </label>
                        <div className="flex items-center gap-4 p-3 border border-ink/20 rounded-xl bg-paper/50">
                          <div className="w-12 h-12 border border-ink/20 rounded-lg flex items-center justify-center bg-paper">
                            <SkillIcon iconName={editingSkill.iconName} size={28} />
                          </div>
                          <div className="flex-1">
                            <div className="text-xs font-bold text-ink">{editingSkill.iconName || "Terminal"}</div>
                            <div className="text-[10px] text-ink/60">Selected Symbol</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowIconPicker(true)}
                            className="px-4 py-2 border border-ink text-ink rounded-lg font-bebas text-xs tracking-widest uppercase hover:bg-ink hover:text-paper transition-colors"
                          >
                            Choose Symbol...
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                          Detailed Skill Description
                        </label>
                        <textarea
                          rows={4}
                          onKeyDown={handleKeyDownTab}
                          placeholder="Describe your experience and problem solving with this tech..."
                          value={editingSkill.desc || editingSkill.description || ""}
                          onChange={(e) => setEditingSkill({ ...editingSkill, desc: e.target.value, description: e.target.value })}
                          className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50 resize-none font-inter text-sm"
                        />
                      </div>
                    </div>

                    {/* Right 5 Columns: LIVE DEMO PREVIEW BOX */}
                    <div className="lg:col-span-5 border border-ink/20 rounded-2xl p-6 bg-paper/80 space-y-4">
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-ink/10 text-xs font-bebas uppercase tracking-widest text-ink/70">
                        <div className="flex items-center gap-2">
                          <Eye size={16} />
                          <span>Live Public Preview</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPreviewZoom("skill")}
                          className="flex items-center gap-1.5 px-3 py-1 rounded-full border border-ink/30 text-ink hover:bg-ink hover:text-paper transition-colors text-[10px] font-bebas uppercase tracking-widest"
                          title="Zoom preview to full screen"
                        >
                          <Maximize2 size={12} />
                          <span>Zoom</span>
                        </button>
                      </div>
                      
                      <div className="flex flex-col justify-between border border-ink/20 rounded-xl p-6 bg-paper/50 h-64">
                        <div>
                          <div className="flex justify-between items-start mb-6">
                            <div className="text-ink">
                              <SkillIcon iconName={editingSkill.iconName} size={36} />
                            </div>
                          </div>
                          <h3 className="font-bebas text-2xl tracking-wide text-ink mb-2 uppercase">
                            {editingSkill.title || "SKILL TITLE"}
                          </h3>
                          <p className="font-inter text-xs text-ink/80 leading-relaxed line-clamp-3 whitespace-pre-line">
                            {editingSkill.desc || editingSkill.description || "Skill description preview will render here in real-time..."}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-4 pt-4 border-t border-ink/10">
                    <button
                      onClick={handleSaveSkill}
                      className="flex items-center gap-2 px-6 py-3 rounded-full bg-ink text-paper font-bold hover:bg-ink/90 transition-all duration-300 text-xs uppercase tracking-widest font-bebas"
                    >
                      <Save size={14} />
                      <span>Apply Changes</span>
                    </button>
                    <button
                      onClick={() => setEditingSkill(null)}
                      className="flex items-center gap-2 px-6 py-3 rounded-full bg-transparent border border-ink/20 text-ink/60 hover:text-ink transition-all duration-300 text-xs uppercase tracking-widest font-bebas"
                    >
                      <span>Cancel</span>
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Symbol/Icon Gallery Picker Modal */}
              <AnimatePresence>
                {showIconPicker && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-paper/80 backdrop-blur-md p-4"
                  >
                    <motion.div
                      initial={{ scale: 0.95, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.95, opacity: 0 }}
                      className="bg-paper border border-ink/20 p-6 md:p-8 rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl space-y-6"
                    >
                      <div className="flex justify-between items-center border-b border-ink/10 pb-4">
                        <div>
                          <h3 className="text-xl font-bebas uppercase tracking-widest text-ink">Choose Skill Symbol / Icon</h3>
                          <p className="text-xs text-ink/60 font-inter">Select suitable symbol for web dev, fullstack, coding languages, AI, or tools</p>
                        </div>
                        <button
                          onClick={() => setShowIconPicker(false)}
                          className="p-2 rounded-full hover:bg-ink/10 text-ink"
                        >
                          <X size={20} />
                        </button>
                      </div>

                      {/* Search and Category Bar */}
                      <div className="space-y-3">
                        <div className="relative">
                          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/50" />
                          <input
                            type="text"
                            placeholder="Search symbols..."
                            value={iconSearch}
                            onChange={(e) => setIconSearch(e.target.value)}
                            className="w-full bg-paper border border-ink/20 rounded-xl pl-10 pr-4 py-2.5 text-xs font-inter text-ink focus:outline-none focus:border-ink/50"
                          />
                        </div>

                        <div className="flex gap-2 overflow-x-auto pb-1 text-xs font-bebas tracking-wider uppercase whitespace-nowrap">
                          {categories.map(cat => (
                            <button
                              key={cat}
                              onClick={() => setIconCategory(cat)}
                              className={`px-3 py-1 rounded-full border transition-all ${
                                iconCategory === cat 
                                  ? "bg-ink text-paper border-ink font-bold" 
                                  : "border-ink/20 text-ink/70 hover:border-ink"
                              }`}
                            >
                              {cat}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Symbols Grid */}
                      <div className="flex-1 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 p-1">
                        {filteredIcons.map(item => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              if (editingSkill) {
                                setEditingSkill({ ...editingSkill, iconName: item.id });
                              }
                              setShowIconPicker(false);
                            }}
                            className={`p-4 border rounded-xl flex flex-col items-center justify-center gap-2 transition-all hover:scale-105 ${
                              editingSkill?.iconName === item.id 
                                ? "border-ink bg-ink/10 font-bold shadow-sm" 
                                : "border-ink/20 hover:border-ink/50 bg-paper/50"
                            }`}
                          >
                            <SkillIcon iconName={item.id} size={32} />
                            <span className="text-[10px] font-bebas tracking-widest text-center uppercase text-ink line-clamp-1">
                              {item.label}
                            </span>
                          </button>
                        ))}
                      </div>

                      <div className="pt-4 border-t border-ink/10 flex justify-end">
                        <button
                          onClick={() => setShowIconPicker(false)}
                          className="px-6 py-2 rounded-full border border-ink/20 text-ink text-xs font-bebas tracking-widest uppercase hover:bg-ink/5"
                        >
                          Close
                        </button>
                      </div>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Skills List View */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {portfolio.skills.map((skill) => (
                  <div
                    key={skill.id}
                    className="p-6 rounded-2xl bg-paper border border-ink/10 flex items-start justify-between gap-4 hover:border-ink/30 transition-colors"
                  >
                    <div className="flex items-start gap-4">
                      <div className="p-3 rounded-lg bg-paper border border-ink/20 text-ink">
                        <SkillIcon iconName={skill.iconName} size={28} />
                      </div>
                      <div className="space-y-1">
                        <h4 className="font-bebas text-lg font-light flex items-center gap-2 uppercase">
                          <span>{skill.title}</span>
                          <span className="text-[10px] font-mono opacity-50 px-2 py-0.5 border border-ink/15 rounded-full">{skill.id}</span>
                        </h4>
                        <p className="text-xs text-ink/60 font-light leading-relaxed font-inter max-w-sm line-clamp-2 whitespace-pre-line">
                          {skill.desc || skill.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEditSkillInit(skill)}
                        className="p-2 rounded-full text-ink hover:bg-ink/5 transition-colors"
                        title="Edit skill"
                      >
                        <Edit3 size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteSkill(skill.id)}
                        className="p-2 rounded-full text-ink hover:bg-ink/5 transition-colors"
                        title="Delete skill"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* TAB 4: PROJECTS LIST WITH PREDEFINED TECH SELECTOR & LIVE DEMO PREVIEW */}
          {activeTab === "projects" && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-8"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bebas font-light uppercase tracking-widest text-ink/60">
                  Manage Projects Portfolio
                </h3>
                <button
                  onClick={handleAddProjectInit}
                  className="flex items-center gap-2 px-6 py-3 rounded-full bg-ink text-paper transition-all duration-300 text-xs uppercase tracking-widest font-bebas"
                >
                  <Plus size={16} />
                  <span>Add Project</span>
                </button>
              </div>

              {/* Editing Project Frame with Live Public Preview */}
              {editingProject && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="bg-paper border border-ink/20 p-5 md:p-8 rounded-2xl space-y-6"
                >
                  <h4 className="text-md font-bebas text-ink font-bold uppercase tracking-widest">
                    {editingProject.title ? `Edit Project: ${editingProject.title}` : "Add New Project"}
                  </h4>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Left 7 Columns: Form Inputs */}
                    <div className="lg:col-span-7 space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                            Project Title
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. LMTU or GLOBAL PRICE"
                            value={editingProject.title}
                            onChange={(e) => setEditingProject({ ...editingProject, title: e.target.value })}
                            className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50"
                          />
                        </div>

                        <div className="space-y-2">
                          <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                            Category Tag / Status
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Live Project"
                            value={editingProject.category}
                            onChange={(e) => setEditingProject({ ...editingProject, category: e.target.value })}
                            className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                            Subtitle / Tagline
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. MEDICINE REMINDER SYSTEM"
                            value={editingProject.subtitle}
                            onChange={(e) => setEditingProject({ ...editingProject, subtitle: e.target.value })}
                            className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50"
                          />
                        </div>

                        <div className="space-y-2">
                          <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                            Live Application Link (URL)
                          </label>
                          <input
                            type="text"
                            placeholder="https://lmt-u-app.vercel.app"
                            value={editingProject.link || editingProject.liveUrl || ""}
                            onChange={(e) => setEditingProject({ ...editingProject, link: e.target.value, liveUrl: e.target.value })}
                            className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                          Cover Image Link (URL)
                        </label>
                        <input
                          type="text"
                          value={editingProject.image || ""}
                          onChange={(e) => setEditingProject({ ...editingProject, image: e.target.value })}
                          className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50"
                          placeholder="https://images.unsplash.com..."
                        />
                      </div>

                      {/* ACTIVE & PREDEFINED TECH STACK BADGES SELECTOR */}
                      <div className="space-y-3 border border-ink/20 rounded-xl p-4 bg-paper/50">
                        <div className="space-y-1">
                          <label className="text-[10px] uppercase tracking-widest text-ink font-bebas block">
                            Active Project Tech Badges (Click ✕ to delete any tag)
                          </label>
                          <div className="flex flex-wrap gap-2 min-h-[36px] items-center p-2 bg-paper border border-ink/10 rounded-lg">
                            {(editingProject.tags || []).length === 0 ? (
                              <span className="text-xs text-ink/40 italic">No technology tags added yet.</span>
                            ) : (
                              (editingProject.tags || []).map(tag => (
                                <span
                                  key={tag}
                                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-ink text-paper text-xs font-inter font-medium rounded-full shadow-sm"
                                >
                                  <span>{tag}</span>
                                  <button
                                    type="button"
                                    onClick={() => removeProjectTag(tag)}
                                    className="w-4 h-4 rounded-full bg-paper/20 hover:bg-paper/40 flex items-center justify-center text-[10px] text-paper transition-colors font-bold"
                                    title={`Remove ${tag}`}
                                  >
                                    ✕
                                  </button>
                                </span>
                              ))
                            )}
                          </div>
                        </div>

                        {/* PRESET QUICK TOGGLE BADGES */}
                        <div className="border-t border-ink/10 pt-3">
                          <label className="text-[9px] uppercase tracking-widest text-ink/60 font-bebas block mb-1.5">
                            Quick-Add Preset Technologies
                          </label>
                          <div className="flex flex-wrap gap-1.5">
                            {PRESET_TECH_TAGS.map(tech => {
                              const isSelected = (editingProject.tags || []).includes(tech);
                              return (
                                <button
                                  key={tech}
                                  type="button"
                                  onClick={() => toggleProjectTag(tech)}
                                  className={`px-2.5 py-1 text-[10px] font-bebas tracking-wider uppercase rounded-md border transition-all ${
                                    isSelected 
                                      ? "bg-ink text-paper border-ink font-bold" 
                                      : "border-ink/20 text-ink/70 hover:border-ink"
                                  }`}
                                >
                                  {isSelected ? `✓ ${tech}` : `+ ${tech}`}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Custom Tag Input */}
                        <div className="flex gap-2 pt-3 border-t border-ink/10">
                          <input
                            type="text"
                            placeholder="Type custom tech tag (e.g. Antigravity, Socket.io)..."
                            value={customTagInput}
                            onChange={(e) => setCustomTagInput(e.target.value)}
                            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomProjectTag(); } }}
                            className="flex-1 bg-paper border border-ink/20 rounded-lg px-3 py-1.5 text-xs text-ink focus:outline-none focus:border-ink/50 font-inter"
                          />
                          <button
                            type="button"
                            onClick={addCustomProjectTag}
                            className="px-4 py-1.5 bg-ink text-paper rounded-lg text-xs font-bebas tracking-widest uppercase hover:bg-ink/90 transition-colors"
                          >
                            Add Tag
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                          Key Feature Points (One per line)
                        </label>
                        <textarea
                          rows={4}
                          onKeyDown={handleKeyDownTab}
                          placeholder="Multi-profile support&#10;Smart reminders & notifications&#10;AI report analysis"
                          value={editingProject.pointsText !== undefined ? editingProject.pointsText : (Array.isArray(editingProject.points) ? editingProject.points.join("\n") : "")}
                          onChange={(e) => setEditingProject({ ...editingProject, pointsText: e.target.value })}
                          className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50 resize-y font-inter text-sm"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                          Project Pitch Description
                        </label>
                        <textarea
                          rows={4}
                          onKeyDown={handleKeyDownTab}
                          placeholder="Describe the problem solved and technical features..."
                          value={editingProject.desc || editingProject.description || ""}
                          onChange={(e) => setEditingProject({ ...editingProject, desc: e.target.value, description: e.target.value })}
                          className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50 resize-y font-inter text-sm"
                        />
                      </div>
                    </div>

                    {/* Right 5 Columns: LIVE DEMO PREVIEW BOX WITH TAG REMOVE BUTTONS */}
                    <div className="lg:col-span-5 border border-ink/20 rounded-2xl p-6 bg-paper/80 space-y-4">
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-ink/10 text-xs font-bebas uppercase tracking-widest text-ink/70">
                        <div className="flex items-center gap-2">
                          <Eye size={16} />
                          <span>Live Public Project Preview</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPreviewZoom("project")}
                          className="flex items-center gap-1.5 px-3 py-1 rounded-full border border-ink/30 text-ink hover:bg-ink hover:text-paper transition-colors text-[10px] font-bebas uppercase tracking-widest"
                          title="Zoom preview to full screen"
                        >
                          <Maximize2 size={12} />
                          <span>Zoom</span>
                        </button>
                      </div>

                      <div className="group border border-ink/20 rounded-xl p-6 bg-paper/50 relative flex flex-col h-full overflow-hidden">
                        <div className="flex items-center gap-4 mb-4 border-b border-ink/20 pb-4">
                          <div className="w-12 h-12 border border-ink/20 rounded-xl flex items-center justify-center bg-paper overflow-hidden shrink-0">
                            {editingProject.image ? (
                              <img src={editingProject.image} alt="Preview" className="w-full h-full object-cover" />
                            ) : (
                              <Laptop size={24} strokeWidth={1.5} />
                            )}
                          </div>
                          <div>
                            <h3 className="font-bebas text-2xl tracking-wide text-ink">{editingProject.title || "PROJECT TITLE"}</h3>
                            <p className="font-inter text-[10px] font-bold tracking-widest uppercase text-ink/70">
                              {editingProject.subtitle || editingProject.category || "Live Project"}
                            </p>
                          </div>
                        </div>

                        <p className="font-inter text-xs text-ink/80 leading-relaxed mb-4 whitespace-pre-line">
                          {editingProject.desc || editingProject.description || "Project pitch description preview..."}
                        </p>

                        {((editingProject.pointsText !== undefined ? editingProject.pointsText.split("\n").filter(Boolean) : editingProject.points) || []).length > 0 && (
                          <ul className="space-y-1.5 mb-4">
                            {((editingProject.pointsText !== undefined ? editingProject.pointsText.split("\n").filter(Boolean) : editingProject.points) || []).map((pt, i) => (
                              <li key={i} className="flex items-start gap-2 font-inter text-xs text-ink/90">
                                <span className="text-ink/50">→</span>
                                {pt}
                              </li>
                            ))}
                          </ul>
                        )}

                        <div className="flex flex-wrap gap-1.5 mt-auto">
                          {(editingProject.tags || []).map((tech, i) => (
                            <span 
                              key={i} 
                              className="inline-flex items-center gap-1 px-2.5 py-1 border border-ink/30 text-ink text-[10px] font-inter font-bold uppercase tracking-wider rounded bg-paper/30"
                            >
                              <span>{tech}</span>
                              <button
                                type="button"
                                onClick={() => removeProjectTag(tech)}
                                className="text-[10px] hover:text-red-600 font-bold ml-1"
                                title="Remove Tag"
                              >
                                ✕
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-4 pt-4 border-t border-ink/10">
                    <button
                      onClick={handleSaveProject}
                      className="flex items-center gap-2 px-6 py-3 rounded-full bg-ink text-paper font-bold hover:bg-ink/90 transition-all duration-300 text-xs uppercase tracking-widest font-bebas"
                    >
                      <Save size={14} />
                      <span>Save Project</span>
                    </button>
                    <button
                      onClick={() => setEditingProject(null)}
                      className="flex items-center gap-2 px-6 py-3 rounded-full bg-transparent border border-ink/20 text-ink/60 hover:text-ink transition-all duration-300 text-xs uppercase tracking-widest font-bebas"
                    >
                      <span>Cancel</span>
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Projects List View */}
              <div className="space-y-6">
                {portfolio.projects.map((project, idx) => (
                  <div
                    key={idx}
                    className="p-6 rounded-2xl bg-paper border border-ink/10 flex flex-col md:flex-row justify-between gap-6 hover:border-ink/30 transition-colors"
                  >
                    <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
                      <img
                        src={project.image || "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=800&q=80"}
                        alt={project.title}
                        className="w-32 h-20 rounded-lg object-cover bg-paper border border-ink/10"
                      />
                      <div className="space-y-1">
                        <span className="text-[10px] font-bebas uppercase tracking-widest text-ink font-bold">
                          {project.category}
                        </span>
                        <h4 className="font-bebas text-xl font-light">
                          {project.title}
                        </h4>
                        <p className="text-xs text-ink/60 font-inter tracking-wider uppercase">
                          {project.subtitle}
                        </p>
                        <p className="text-xs text-ink/60 font-light line-clamp-2 max-w-xl font-inter whitespace-pre-line">
                          {project.desc || project.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex md:flex-col justify-end gap-3 self-center">
                      <button
                        onClick={() => handleEditProjectInit(project)}
                        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-paper border border-ink/20 text-ink hover:bg-ink hover:text-paper text-xs font-bebas tracking-widest uppercase transition-colors"
                      >
                        <Edit3 size={14} />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() => handleDeleteProject(project.id || project.title)}
                        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-paper border border-ink/20 text-ink hover:bg-ink hover:text-paper text-xs font-bebas tracking-widest uppercase transition-colors"
                      >
                        <Trash2 size={14} />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* TAB 5: EXPERIENCE PAGE */}
          {activeTab === "experience" && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-8"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bebas font-light uppercase tracking-widest text-ink/60">
                  Manage Experience
                </h3>
                <button
                  onClick={handleAddExperienceInit}
                  className="flex items-center gap-2 px-6 py-3 rounded-full bg-ink text-paper transition-all duration-300 text-xs uppercase tracking-widest font-bebas"
                >
                  <Plus size={16} />
                  <span>Add Experience</span>
                </button>
              </div>

              {/* Editing Experience Frame */}
              {editingExperience && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="bg-paper border border-ink/20 p-5 md:p-8 rounded-2xl space-y-6"
                >
                  <h4 className="text-md font-bebas text-ink font-bold uppercase tracking-widest">
                    {editingExperience.role ? `Edit Experience: ${editingExperience.role}` : "Add New Experience"}
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                        Role / Title
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Fullstack Developer Intern"
                        value={editingExperience.role}
                        onChange={(e) => setEditingExperience({ ...editingExperience, role: e.target.value })}
                        className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                        Company / Organization
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Tech Company"
                        value={editingExperience.company}
                        onChange={(e) => setEditingExperience({ ...editingExperience, company: e.target.value })}
                        className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50"
                      />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                        Duration
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Jan 2024 - Present"
                        value={editingExperience.duration}
                        onChange={(e) => setEditingExperience({ ...editingExperience, duration: e.target.value })}
                        className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50"
                      />
                    </div>
                    <div className="col-span-1 md:col-span-2 space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bebas ml-1">
                        Description
                      </label>
                      <textarea
                        rows={4}
                        onKeyDown={handleKeyDownTab}
                        placeholder="Describe your responsibilities and achievements..."
                        value={editingExperience.description}
                        onChange={(e) => setEditingExperience({ ...editingExperience, description: e.target.value })}
                        className="w-full bg-paper border border-ink/20 rounded-xl px-4 py-3 text-ink focus:outline-none focus:border-ink/50 resize-y font-inter text-sm"
                      />
                    </div>
                  </div>

                  <div className="flex gap-4 pt-2">
                    <button
                      onClick={handleSaveExperience}
                      className="flex items-center gap-2 px-6 py-3 rounded-full bg-ink text-paper font-bold hover:bg-ink/90 transition-all duration-300 text-xs uppercase tracking-widest font-bebas"
                    >
                      <Save size={14} />
                      <span>Save Experience</span>
                    </button>
                    <button
                      onClick={() => setEditingExperience(null)}
                      className="flex items-center gap-2 px-6 py-3 rounded-full bg-transparent border border-ink/20 text-ink/60 hover:text-ink transition-all duration-300 text-xs uppercase tracking-widest font-bebas"
                    >
                      <span>Cancel</span>
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Experience List View */}
              <div className="space-y-6">
                {(portfolio.experience || []).map((exp, idx) => (
                  <div
                    key={idx}
                    className="p-6 rounded-2xl bg-paper border border-ink/10 flex flex-col md:flex-row justify-between gap-6 hover:border-ink/30 transition-colors"
                  >
                    <div className="space-y-2">
                      <h4 className="font-bebas text-xl font-light">{exp.role}</h4>
                      <p className="text-xs text-ink/60 font-inter tracking-wider uppercase">
                        {exp.company} • {exp.duration}
                      </p>
                      <p className="text-xs text-ink/60 font-light line-clamp-2 max-w-xl font-inter whitespace-pre-line">
                        {exp.description}
                      </p>
                    </div>
                    <div className="flex md:flex-col justify-end gap-3 self-center shrink-0">
                      <button
                        onClick={() => handleEditExperienceInit(exp)}
                        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-paper border border-ink/20 text-ink hover:bg-ink hover:text-paper text-xs font-bebas tracking-widest uppercase transition-colors"
                      >
                        <Edit3 size={14} />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() => handleDeleteExperience(exp.id)}
                        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-paper border border-ink/20 text-ink hover:bg-ink hover:text-paper text-xs font-bebas tracking-widest uppercase transition-colors"
                      >
                        <Trash2 size={14} />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* TAB 6: CONTACT MESSAGES */}
          {activeTab === "messages" && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-8"
            >
              <h3 className="text-lg font-bebas font-light uppercase tracking-widest text-ink/60">
                Contact Messages
              </h3>
              <div className="space-y-6">
                {(portfolio.contactMessages || []).slice().reverse().map((msg, idx) => (
                  <div
                    key={idx}
                    className="p-6 rounded-2xl bg-paper border border-ink/10 hover:border-ink/30 transition-colors space-y-3"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] font-bebas uppercase tracking-widest text-ink/60 font-bold block mb-1">
                          SUBJECT: {msg.subject || "Portfolio Inquiry"}
                        </span>
                        <h4 className="font-bebas text-xl font-medium text-ink">{msg.name}</h4>
                        <a href={`mailto:${msg.email}`} className="text-sm text-ink hover:underline font-inter">{msg.email}</a>
                      </div>
                      <span className="text-[10px] text-ink/60 font-mono">
                        {new Date(msg.date).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-ink/70 font-light whitespace-pre-wrap font-inter text-sm bg-paper p-4 rounded-xl border border-ink/10">
                      {msg.message}
                    </p>
                  </div>
                ))}
                {(!portfolio.contactMessages || portfolio.contactMessages.length === 0) && (
                  <p className="text-ink/60 text-sm italic">No messages received yet.</p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}
      
      {/* Full-Screen Zoom Preview Modal */}
      <AnimatePresence>
        {previewZoom && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreviewZoom(null)}
            className="fixed inset-0 z-50 flex flex-col bg-paper/95 backdrop-blur-md text-ink"
          >
            {/* Modal Top Toolbar */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-ink/20 bg-paper shrink-0"
            >
              <div className="flex items-center gap-3">
                <Eye size={18} />
                <span className="font-bebas text-lg uppercase tracking-widest">
                  {previewZoom === "banner" && "Full Homepage Hero Preview"}
                  {previewZoom === "skill" && "Full Skill Card Preview"}
                  {previewZoom === "project" && "Full Project Card Preview"}
                </span>
              </div>

              <div className="flex items-center gap-3">
                {previewZoom === "banner" && (
                  <div className="flex items-center border border-ink/20 rounded-full p-0.5 bg-paper">
                    <button
                      type="button"
                      onClick={() => setPreviewDevice("desktop")}
                      className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bebas uppercase tracking-widest transition-colors ${
                        previewDevice === "desktop" ? "bg-ink text-paper" : "text-ink/70 hover:text-ink"
                      }`}
                    >
                      <Monitor size={12} />
                      <span>Desktop</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewDevice("mobile")}
                      className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bebas uppercase tracking-widest transition-colors ${
                        previewDevice === "mobile" ? "bg-ink text-paper" : "text-ink/70 hover:text-ink"
                      }`}
                    >
                      <Smartphone size={12} />
                      <span>Mobile</span>
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setPreviewZoom(null)}
                  className="flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-ink/30 text-ink hover:bg-ink hover:text-paper transition-colors text-xs font-bebas uppercase tracking-widest"
                >
                  <X size={14} />
                  <span>Close</span>
                </button>
              </div>
            </div>

            {/* Modal Content Area */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex-1 overflow-auto p-4 md:p-8 flex items-center justify-center"
            >
              {previewZoom === "banner" && previewDevice === "desktop" && (
                <div className="relative w-full max-w-[1440px] min-h-[75vh] bg-paper border border-ink/20 rounded-2xl overflow-hidden shadow-2xl grid grid-cols-1 lg:grid-cols-12">
                  {/* Left Content */}
                  <div className="lg:col-span-7 flex flex-col justify-center p-8 md:p-14 lg:p-16 space-y-6 z-10">
                    <p className="text-ink font-inter text-lg md:text-xl font-medium">
                      {portfolio.homeBanner?.subtitle || "Hello, I'm"}
                    </p>
                    <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl xl:text-9xl font-bebas text-ink leading-[0.85] tracking-tight">
                      {(portfolio.homeBanner?.title || "ANIRUDH CHITTIMILLA").split(" ").map((word, i) => (
                        <span key={i} className="block">{word}</span>
                      ))}
                    </h1>
                    <h2 className="text-ink font-inter font-bold text-sm md:text-base tracking-widest uppercase">
                      {portfolio.homeBanner?.roles || "DEVELOPER | DESIGNER | PROBLEM SOLVER"}
                    </h2>
                    <p className="text-ink/80 font-inter text-base md:text-lg max-w-lg leading-relaxed whitespace-pre-line">
                      {portfolio.homeBanner?.description || "Description preview..."}
                    </p>
                    <div className="flex flex-wrap gap-4 pt-4">
                      <span className="flex items-center justify-center gap-2 border border-ink bg-ink text-paper px-8 py-4 text-sm font-inter font-medium tracking-wider uppercase min-w-[200px]">
                        View My Work
                        <ArrowUpRight size={18} />
                      </span>
                      <span className="flex items-center justify-center gap-2 border border-ink px-8 py-4 text-sm font-inter font-medium tracking-wider uppercase text-ink min-w-[200px]">
                        Download CV
                        <Download size={18} />
                      </span>
                    </div>
                  </div>

                  {/* Right Portrait */}
                  <div className="lg:col-span-5 relative min-h-[360px] lg:min-h-full overflow-hidden border-t lg:border-t-0 lg:border-l border-ink/10 bg-ink/5">
                    {portfolio.homeBanner?.imageUrl ? (
                      <img
                        src={portfolio.homeBanner.imageUrl}
                        alt={portfolio.homeBanner?.title || "Homepage Hero Preview"}
                        className="w-full h-full object-cover object-center"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-ink/40 font-bebas uppercase tracking-widest text-sm">
                        No Image URL Provided
                      </div>
                    )}
                  </div>
                </div>
              )}

              {previewZoom === "banner" && previewDevice === "mobile" && (
                <div className="w-full max-w-[390px] bg-paper border border-ink/30 rounded-3xl overflow-hidden shadow-2xl p-6 space-y-5 font-inter text-ink">
                  <p className="text-base font-medium">
                    {portfolio.homeBanner?.subtitle || "Hello, I'm"}
                  </p>
                  <h1 className="text-6xl font-bebas text-ink leading-[0.85] tracking-tight">
                    {(portfolio.homeBanner?.title || "ANIRUDH CHITTIMILLA").split(" ").map((word, i) => (
                      <span key={i} className="block">{word}</span>
                    ))}
                  </h1>
                  <h2 className="text-xs font-bold tracking-widest uppercase">
                    {portfolio.homeBanner?.roles || "DEVELOPER | DESIGNER | PROBLEM SOLVER"}
                  </h2>
                  <div className="w-full h-[320px] overflow-hidden rounded-2xl border border-ink/20 bg-ink/5">
                    {portfolio.homeBanner?.imageUrl ? (
                      <img
                        src={portfolio.homeBanner.imageUrl}
                        alt={portfolio.homeBanner?.title || "Mobile Preview"}
                        className="w-full h-full object-cover object-center"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-ink/40 font-bebas uppercase tracking-widest text-xs">
                        No Image URL Provided
                      </div>
                    )}
                  </div>
                  <p className="text-sm text-ink/80 leading-relaxed whitespace-pre-line">
                    {portfolio.homeBanner?.description || "Description preview..."}
                  </p>
                  <div className="flex flex-col gap-3 pt-2">
                    <span className="flex items-center justify-center gap-2 border border-ink bg-ink text-paper px-6 py-3.5 text-xs font-inter font-medium tracking-wider uppercase">
                      View My Work
                      <ArrowUpRight size={16} />
                    </span>
                    <span className="flex items-center justify-center gap-2 border border-ink px-6 py-3.5 text-xs font-inter font-medium tracking-wider uppercase text-ink">
                      Download CV
                      <Download size={16} />
                    </span>
                  </div>
                </div>
              )}

              {previewZoom === "skill" && editingSkill && (
                <div className="w-full max-w-xl border border-ink/20 rounded-2xl p-10 md:p-12 bg-paper shadow-2xl space-y-6">
                  <div className="flex justify-between items-start">
                    <div className="text-ink">
                      <SkillIcon iconName={editingSkill.iconName} size={56} />
                    </div>
                    <span className="text-xs font-mono opacity-50 px-3 py-1 border border-ink/20 rounded-full">
                      {editingSkill.id}
                    </span>
                  </div>
                  <h3 className="font-bebas text-4xl md:text-5xl tracking-wide text-ink uppercase">
                    {editingSkill.title || "SKILL TITLE"}
                  </h3>
                  <p className="font-inter text-base text-ink/80 leading-relaxed whitespace-pre-line">
                    {editingSkill.desc || editingSkill.description || "Skill description preview will render here in real-time..."}
                  </p>
                </div>
              )}

              {previewZoom === "project" && editingProject && (
                <div className="w-full max-w-3xl border border-ink/20 rounded-2xl p-8 md:p-12 bg-paper shadow-2xl space-y-6">
                  <div className="w-full h-64 md:h-80 rounded-xl overflow-hidden border border-ink/20 bg-ink/5 flex items-center justify-center">
                    {editingProject.image ? (
                      <img src={editingProject.image} alt={editingProject.title || "Project Preview"} className="w-full h-full object-cover" />
                    ) : (
                      <Laptop size={48} strokeWidth={1.5} className="text-ink/40" />
                    )}
                  </div>
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ink/15 pb-4">
                    <div>
                      <span className="text-xs font-bebas uppercase tracking-widest text-ink/60 block mb-1">
                        {editingProject.category || "Live Project"}
                      </span>
                      <h3 className="font-bebas text-4xl md:text-5xl tracking-wide text-ink">
                        {editingProject.title || "PROJECT TITLE"}
                      </h3>
                      <p className="font-inter text-xs font-bold tracking-widest uppercase text-ink/70 mt-1">
                        {editingProject.subtitle}
                      </p>
                    </div>
                    {(editingProject.link || editingProject.liveUrl) && (
                      <span className="inline-flex items-center gap-1.5 px-5 py-2.5 border border-ink bg-ink text-paper text-xs font-bebas uppercase tracking-widest rounded-full">
                        Visit Live <ArrowUpRight size={14} />
                      </span>
                    )}
                  </div>
                  <p className="font-inter text-base text-ink/80 leading-relaxed whitespace-pre-line">
                    {editingProject.desc || editingProject.description || "Project pitch description preview..."}
                  </p>
                  {((editingProject.pointsText !== undefined ? editingProject.pointsText.split("\n").filter(Boolean) : editingProject.points) || []).length > 0 && (
                    <ul className="space-y-2">
                      {((editingProject.pointsText !== undefined ? editingProject.pointsText.split("\n").filter(Boolean) : editingProject.points) || []).map((pt, i) => (
                        <li key={i} className="flex items-start gap-2 font-inter text-sm text-ink/90">
                          <span className="text-ink/50">→</span>
                          {pt}
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="flex flex-wrap gap-2 pt-2">
                    {(editingProject.tags || []).map((tech, i) => (
                      <span
                        key={i}
                        className="px-3 py-1.5 border border-ink/30 text-ink text-xs font-inter font-bold uppercase tracking-wider rounded bg-paper/50"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Custom Delete Confirmation Modal */}
      <AnimatePresence>
        {confirmDelete && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-paper/80 backdrop-blur-sm p-4 text-ink"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-paper border border-ink/20 p-5 md:p-8 rounded-2xl max-w-sm w-full shadow-2xl"
            >
              <div className="flex items-center gap-4 mb-6 text-ink">
                <AlertCircle size={32} />
                <h3 className="text-xl font-bebas uppercase tracking-widest">Confirm Deletion</h3>
              </div>
              <p className="text-ink/70 font-inter mb-8 text-sm">
                Are you sure you want to delete {confirmDelete.name}? This action cannot be undone.
              </p>
              <div className="flex gap-4 justify-end">
                <button
                  onClick={() => setConfirmDelete(null)}
                  className="px-6 py-2 rounded-full border border-ink/20 text-ink hover:bg-ink/5 transition-colors text-xs font-bebas uppercase tracking-widest"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDeleteAction}
                  className="px-6 py-2 rounded-full bg-ink text-paper hover:bg-ink/90 transition-colors text-xs font-bebas uppercase tracking-widest font-bold"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
