import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import { GoogleGenAI } from "@google/genai";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from .env file if it exists
try {
  process.loadEnvFile(path.resolve(__dirname, "../.env"));
} catch (err) {
  // .env file might not exist in production, which is fine
}

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// ── CORS ─────────────────────────────────────────────────────────────────────
// In development (NODE_ENV !== "production") every origin is allowed so local
// dev tools (Vite on :5173, curl, Postman, etc.) all work without configuration.
//
// In production the middleware only echoes the Allow-Origin header for origins
// listed in the ALLOWED_ORIGINS environment variable (comma-separated), e.g.:
//   ALLOWED_ORIGINS=https://your-app.vercel.app,https://preview.vercel.app
//
// The OPTIONS preflight is handled and short-circuited with 204 so browsers
// do not block POST/PUT requests due to a missing preflight response.
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const isProd = process.env.NODE_ENV === "production";
  const allowedOrigins = process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(",").map((o) => o.trim())
    : [];

  // Allow request origin if:
  //  • we are in development (open to all)
  //  • no Origin header (same-origin, curl, server-to-server)
  //  • the origin is explicitly listed in ALLOWED_ORIGINS
  if (!isProd || !origin || allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin || "*");
  }

  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Allow-Credentials", "true");

  // Short-circuit preflight requests
  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }
  next();
});

// Request logging middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});


// Admin credentials configuration
const ADMIN_ID = process.env.ADMIN_ID || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "adminpassword";
const JWT_SECRET = process.env.JWT_SECRET || "anirudh-portfolio-fallback-secret-2026";

const PORTFOLIO_FILE_PATH = path.join(__dirname, "data/portfolio.json");

// Define Mongoose Schema for Portfolio with flexible Mixed types
const PortfolioSchema = new mongoose.Schema({
  homeBanner: { type: mongoose.Schema.Types.Mixed, default: {} },
  skills: [mongoose.Schema.Types.Mixed],
  projects: [mongoose.Schema.Types.Mixed],
  about: { type: mongoose.Schema.Types.Mixed, default: {} },
  experience: [mongoose.Schema.Types.Mixed],
  contactMessages: [mongoose.Schema.Types.Mixed]
}, { timestamps: true, collection: "portfolio", strict: false });

const Portfolio = mongoose.models.Portfolio || mongoose.model("Portfolio", PortfolioSchema);

// Setup MongoDB connection if MONGODB_URI is provided
let MONGODB_URI = process.env.MONGODB_URI;
if (MONGODB_URI) {
  // Fix accidental angle brackets around password
  MONGODB_URI = MONGODB_URI.replace(/<([^>]+)>/g, '$1');
}

// Workaround for local Windows DNS issues blocking SRV queries (querySrv ECONNREFUSED)
if (process.env.NODE_ENV !== "production") {
  try {
    const dns = await import("dns");
    dns.setServers(["8.8.8.8", "8.8.4.4"]);
  } catch (err) {
    // Ignore DNS override errors
  }
}

// Track MongoDB connection promise so cold-start/serverless requests await it
let mongoConnectPromise = null;
let lastMongoFailTime = 0;
const MONGO_RETRY_COOLDOWN_MS = 15000;

async function ensureMongoConnected(forceRetry = false) {
  if (!MONGODB_URI) return false;
  if (mongoose.connection.readyState === 1) return true;

  const isProdOrVercel = Boolean(process.env.VERCEL || process.env.NODE_ENV === "production");
  if (!forceRetry && !isProdOrVercel && lastMongoFailTime && Date.now() - lastMongoFailTime < MONGO_RETRY_COOLDOWN_MS) {
    return false;
  }

  if (!mongoConnectPromise) {
    mongoConnectPromise = mongoose
      .connect(MONGODB_URI, {
        serverSelectionTimeoutMS: 10000,
        connectTimeoutMS: 10000,
      })
      .then(() => {
        lastMongoFailTime = 0;
        console.log("Successfully connected to MongoDB Atlas");
        return true;
      })
      .catch((err) => {
        lastMongoFailTime = Date.now();
        mongoConnectPromise = null;
        console.error("MongoDB Atlas connection error:", err.message);
        console.log("--------------------------------------------------------------------------------");
        console.log("⚠️  MongoDB connection failed. This is usually due to one of the following:");
        console.log("1. Your current IP address is not whitelisted in MongoDB Atlas.");
        console.log("   Go to Atlas -> Network Access -> 'Add IP Address' -> Select 'Allow Access From Anywhere' (0.0.0.0/0).");
        console.log("2. Incorrect MongoDB URI username or password.");
        console.log("--------------------------------------------------------------------------------");
        console.log("Falling back to local JSON file database for now.");
        return false;
      });
  }

  return mongoConnectPromise;
}

if (MONGODB_URI) {
  ensureMongoConnected();
} else {
  console.log("No MONGODB_URI environment variable detected. Running in local file system database mode.");
}

// Helper to read portfolio data safely from local file
function getLocalPortfolioData() {
  try {
    if (fs.existsSync(PORTFOLIO_FILE_PATH)) {
      const content = fs.readFileSync(PORTFOLIO_FILE_PATH, "utf-8");
      return JSON.parse(content);
    }
  } catch (err) {
    console.error("Error reading local portfolio data file:", err);
  }
  return { homeBanner: {}, skills: [], projects: [], about: {}, experience: [], contactMessages: [] };
}

// Helper to write portfolio data safely to local file
function writeLocalPortfolioData(data) {
  try {
    fs.writeFileSync(PORTFOLIO_FILE_PATH, JSON.stringify(data, null, 2), "utf-8");
    return true;
  } catch (err) {
    if (!process.env.VERCEL) {
      console.error("Failed to write to local portfolio JSON file:", err);
    }
    return false;
  }
}

// Helper to get portfolio data (MongoDB with local file system fallback only in local dev)
async function getPortfolioData() {
  const isProdOrVercel = Boolean(process.env.VERCEL || process.env.NODE_ENV === "production");
  if (MONGODB_URI) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const isConnected = await ensureMongoConnected(attempt > 0);
      if (isConnected && mongoose.connection.readyState === 1) {
        try {
          const doc = await Portfolio.findOne().lean();
          if (doc) {
            return doc;
          } else {
            // If the database has no documents, seed it with the contents from local file
            const localData = getLocalPortfolioData();
            console.log("MongoDB is empty. Seeding with local portfolio data...");
            if (mongoose.connection.db) {
              await mongoose.connection.db.collection("portfolio").insertOne({ ...localData });
            } else {
              await Portfolio.create(localData);
            }
            return localData;
          }
        } catch (err) {
          console.error(`Error reading portfolio data from MongoDB (attempt ${attempt + 1}):`, err.message);
          mongoConnectPromise = null;
        }
      }
    }
    if (isProdOrVercel) {
      throw new Error("Database temporarily unavailable.");
    }
  }
  return getLocalPortfolioData();
}

// Helper to save portfolio data (MongoDB with local file system fallback)
async function savePortfolioData(newData) {
  const cleanData = {
    ...newData,
    updatedAt: new Date()
  };
  delete cleanData._id;
  delete cleanData.__v;
  delete cleanData.createdAt;

  // Normalize image URLs by trimming accidental whitespace
  if (cleanData.homeBanner && typeof cleanData.homeBanner.imageUrl === "string") {
    cleanData.homeBanner = {
      ...cleanData.homeBanner,
      imageUrl: cleanData.homeBanner.imageUrl.trim()
    };
  }
  if (cleanData.about && typeof cleanData.about.imageUrl === "string") {
    cleanData.about = {
      ...cleanData.about,
      imageUrl: cleanData.about.imageUrl.trim()
    };
  }

  let savedToDb = false;
  const isConnected = await ensureMongoConnected(true);
  if (isConnected && mongoose.connection.readyState === 1) {
    try {
      const collection = mongoose.connection.db
        ? mongoose.connection.db.collection("portfolio")
        : Portfolio.collection;
      const existing = await collection.findOne({}, { projection: { _id: 1 } });
      if (existing) {
        await collection.replaceOne({ _id: existing._id }, cleanData);
        await collection.deleteMany({ _id: { $ne: existing._id } });
      } else {
        await collection.insertOne({ ...cleanData });
      }
      savedToDb = true;
    } catch (err) {
      console.error("Error saving portfolio data to MongoDB:", err);
      throw new Error("Failed to save portfolio changes to database.");
    }
  } else if (MONGODB_URI && (process.env.VERCEL || process.env.NODE_ENV === "production")) {
    throw new Error("Database connection unavailable. Could not save portfolio changes.");
  }

  // Always save locally too when the filesystem is writable
  const savedLocally = writeLocalPortfolioData(cleanData);
  if (!savedToDb && !savedLocally) {
    throw new Error("Failed to save portfolio changes.");
  }
  return cleanData;
}

// Endpoint to fetch portfolio data
app.get("/api/portfolio", async (req, res) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0");
  res.setHeader("CDN-Cache-Control", "no-store");
  res.setHeader("Vercel-CDN-Cache-Control", "no-store");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  try {
    const data = await getPortfolioData();
    res.json(data);
  } catch (err) {
    console.error("GET /api/portfolio failed:", err.message);
    res.status(503).json({ error: err.message || "Unable to load portfolio data" });
  }
});

// Endpoint to fetch public configurations (EmailJS credentials) dynamically
app.get("/api/config/emailjs", (req, res) => {
  res.json({
    serviceId: process.env.EMAILJS_SERVICE_ID || "service_bdu1n5v",
    templateId: process.env.EMAILJS_TEMPLATE_ID || "template_7u102re",
    publicKey: process.env.EMAILJS_PUBLIC_KEY || "KqrFRK0YlakuNxj9K"
  });
});

// Endpoint to authenticate admin login (using JWT)
app.post("/api/admin/login", (req, res) => {
  const { adminId, password } = req.body;
  if (adminId === ADMIN_ID && password === ADMIN_PASSWORD) {
    // Generate a secure JWT token signed with JWT_SECRET
    const token = jwt.sign({ adminId }, JWT_SECRET, { expiresIn: "7d" });
    return res.json({ success: true, token });
  }
  res.status(401).json({ success: false, error: "Invalid Admin ID or Password" });
});

// Endpoint to update portfolio data (authorized via JWT token or fallback token)
app.post("/api/portfolio", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(403).json({ error: "Unauthorized access - Authorization header missing" });
  }

  const token = authHeader.split(" ")[1];
  let isAuthorized = false;

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded && decoded.adminId === ADMIN_ID) {
      isAuthorized = true;
    }
  } catch (err) {
    // Fallback support for legacy token
    if (token === "anirudh-portfolio-admin-session-token-2026") {
      isAuthorized = true;
    } else {
      return res.status(401).json({ error: "Unauthorized access - invalid token" });
    }
  }

  if (!isAuthorized) {
    return res.status(403).json({ error: "Unauthorized access" });
  }

  const newData = req.body;
  if (!newData || typeof newData !== "object") {
    return res.status(400).json({ error: "Invalid data payload" });
  }

  try {
    const saved = await savePortfolioData(newData);
    res.json({ success: true, message: "Portfolio updated successfully", data: saved });
  } catch (err) {
    console.error("Failed to save portfolio data:", err);
    res.status(500).json({ error: err.message || "Failed to save portfolio data" });
  }
});

// Endpoint to save contact messages
app.post("/api/contact", async (req, res) => {
  const { name, email, subject, message } = req.body;
  if (!name || !email || !message) {
    return res.status(400).json({ error: "Missing fields" });
  }

  const newMessage = {
    id: Date.now().toString(),
    name,
    email,
    subject: subject || "Portfolio Inquiry",
    message,
    date: new Date()
  };

  try {
    const portfolio = await getPortfolioData();
    if (!portfolio.contactMessages) {
      portfolio.contactMessages = [];
    }
    // We add to array if it is mongoose doc, or plain object
    if (mongoose.connection.readyState === 1 && portfolio.contactMessages && portfolio.contactMessages.push) {
      portfolio.contactMessages.push(newMessage);
    } else {
       // if plain object from local fallback
       const updatedMessages = [...(portfolio.contactMessages || []), newMessage];
       portfolio.contactMessages = updatedMessages;
    }
    await savePortfolioData(portfolio);
    res.json({ success: true, message: "Message saved successfully" });
  } catch (err) {
    console.error("Failed to save contact message:", err);
    res.status(500).json({ error: "Failed to save contact message" });
  }
});

// Explicitly serve resume PDFs so SPA fallback never intercepts them
app.use("/resume", express.static(path.resolve(__dirname, "../frontend/public/resume")));

// Setup dev server vs production server static assets
let vite;
if (process.env.NODE_ENV !== "production") {
  const { createServer } = await import("vite");
  vite = await createServer({
    root: path.resolve(__dirname, "../frontend"),
    server: { middlewareMode: true },
    appType: "custom",
  });
  app.use(vite.middlewares);
} else {
  // Serve static built frontend folder in production
  app.use(express.static(path.join(__dirname, "../frontend/dist")));
}

// Fallback index.html for Single Page Application client-side routing
app.get("*", async (req, res, next) => {
  const url = req.originalUrl;

  try {
    let template;
    if (process.env.NODE_ENV !== "production" && vite) {
      // Read index.html from frontend folder for Vite
      template = fs.readFileSync(path.resolve(__dirname, "../frontend/index.html"), "utf-8");
      template = await vite.transformIndexHtml(url, template);
    } else {
      // Read index.html from dist for production
      template = fs.readFileSync(path.resolve(__dirname, "../frontend/dist/index.html"), "utf-8");
    }

    res.status(200).set({ "Content-Type": "text/html" }).end(template);
  } catch (e) {
    if (vite) vite.ssrFixStacktrace(e);
    next(e);
  }
});

if (!process.env.VERCEL) {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running at http://0.0.0.0:${PORT} in ${process.env.NODE_ENV || "development"} mode`);
  });
}

export default app;

