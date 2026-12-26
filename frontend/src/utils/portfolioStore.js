import API_BASE from "./api";

let cachedPortfolio = null;
let inFlightPromise = null;

function preloadImage(url) {
  if (!url || typeof url !== "string" || typeof Image === "undefined") return;
  const trimmed = url.trim();
  if (!trimmed) return;
  const img = new Image();
  img.src = trimmed;
}

function preloadPortfolioImages(data) {
  if (!data || typeof data !== "object") return;
  if (data.homeBanner?.imageUrl) preloadImage(data.homeBanner.imageUrl);
  if (data.about?.imageUrl) preloadImage(data.about.imageUrl);
  if (Array.isArray(data.projects)) {
    data.projects.forEach((p) => {
      if (p?.image) preloadImage(p.image);
    });
  }
}

export function getCachedPortfolio() {
  return cachedPortfolio;
}

export function setCachedPortfolio(data) {
  if (data && typeof data === "object") {
    cachedPortfolio = data;
    preloadPortfolioImages(data);
  }
}

export function fetchLivePortfolio({ force = false } = {}) {
  if (inFlightPromise && !force) {
    return inFlightPromise;
  }

  const request = fetch(`${API_BASE}/api/portfolio?_t=${Date.now()}`, {
    cache: "no-store",
    headers: {
      "Cache-Control": "no-cache",
      Pragma: "no-cache"
    }
  })
    .then((res) => {
      if (!res.ok) throw new Error(`Failed to load portfolio (${res.status})`);
      return res.json();
    })
    .then((data) => {
      if (data && typeof data === "object") {
        cachedPortfolio = data;
        preloadPortfolioImages(data);
      }
      return data;
    })
    .finally(() => {
      if (inFlightPromise === request) {
        inFlightPromise = null;
      }
    });

  inFlightPromise = request;
  return request;
}
