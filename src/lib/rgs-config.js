/**
 * RGS Configuration - Following reference code patterns
 */

// API_MULTIPLIER constant (1,000,000 = $1)
export const API_MULTIPLIER = 1000000;

// RGS Configuration
let RGS_CONFIG = {
  rgs_url: null,
  sessionID: null,
  authenticated: false,
  playerBalance: 0,
  currency: "USD",
  gameConfig: null,
  currentRound: null,
  isSocialCasino: false,
  disabledAutoplay: false,
  hasIncompleteRound: false,
  incompleteRoundData: null,
};

// Update RGS configuration
export const updateRGSConfig = (newConfig) => {
  RGS_CONFIG = { ...RGS_CONFIG, ...newConfig };
  // Expose globally for compatibility
  window.RGS_CONFIG = RGS_CONFIG;
  return RGS_CONFIG;
};

// Get current RGS configuration
export const getRGSConfig = () => {
  return RGS_CONFIG;
};

// Get URL parameters
export const getUrlParams = () => {
  if (typeof window === 'undefined') {
    return {
      sessionID: null,
      lang: "en",
      device: "desktop",
      rgs_url: null,
      social: false,
    };
  }

  const params = new URLSearchParams(window.location.search);
  return {
    sessionID: params.get("sessionID"),
    lang: params.get("lang") || "en",
    device: params.get("device") || "desktop",
    rgs_url: params.get("rgs_url"),
    social: params.get("social") === "true",
  };
};

// Clean and validate RGS URL
export const cleanRgsUrl = (url) => {
  if (!url) return null;
  url = url.replace(/\/+$/, "");
  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    url = "https://" + url;
  }
  return url;
};

// Currency display helper functions
export const DisplayAmount = (amount, currency = "USD") => {
  const cleanCurrency = currency.replace(/^X/, ""); // Remove 'X' prefix from XSC/XGC
  const value = (amount / 1000000).toFixed(2);

  // Currency symbols mapping
  const currencySymbols = {
    USD: "$",
    EUR: "€",
    GBP: "£",
    CAD: "CA$",
    AUD: "A$",
    JPY: "¥",
    CNY: "¥",
    INR: "₹",
    KRW: "₩",
    BRL: "R$",
  };

  // For SC and GC, show currency after the number (e.g., "1000 SC")
  if (cleanCurrency === "SC" || cleanCurrency === "GC") {
    return `${value} ${cleanCurrency}`;
  } else {
    // For other currencies, show symbol before the number (e.g., "$1000")
    const symbol = currencySymbols[cleanCurrency] || cleanCurrency + " ";
    return `${symbol}${value}`;
  }
};

export const ParseAmount = (str) =>
  Math.round(parseFloat(str.replace(/[^0-9.]/g, "")) * 1000000);

export default RGS_CONFIG;