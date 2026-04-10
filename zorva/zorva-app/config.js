import Constants from "expo-constants";

const FALLBACK_API_BASE_URL = "http://localhost:8000";

function extractRuntimeHost() {
  const candidates = [
    Constants.expoConfig?.hostUri,
    Constants.expoGoConfig?.debuggerHost,
    Constants.manifest2?.extra?.expoClient?.hostUri,
    Constants.linkingUri,
  ].filter(Boolean);

  for (const candidate of candidates) {
    const normalized = String(candidate).replace(/^[a-z]+:\/\//i, "");
    const host = normalized.split("/")[0].split(":")[0];
    if (host && host !== "localhost" && host !== "127.0.0.1") {
      return host;
    }
  }

  return "";
}

const runtimeHost = extractRuntimeHost();

export const API_BASE_URL = runtimeHost ? `http://${runtimeHost}:8000` : FALLBACK_API_BASE_URL;

export const COLORS = {
  bg: "#0A0A1A",
  card: "#12122A",
  card2: "#1A1A35",
  teal: "#00D4A8",
  purple: "#8B5CF6",
  red: "#F87171",
  amber: "#FCD34D",
  green: "#4ADE80",
  pink: "#EC4899",
  white: "#FFFFFF",
  gray: "#94A3B8",
  darkGray: "#334155",
  steel: "#6C7A95",
  ink: "#09111F",
};

export const PLATFORMS = {
  swiggy: { color: "#FC8019", label: "Swiggy" },
  ola: { color: "#25D366", label: "Ola" },
  zomato: { color: "#CB202D", label: "Zomato" },
  dunzo: { color: "#00C851", label: "Dunzo" },
  rapido: { color: "#FFD700", label: "Rapido" },
};

export const DEFAULT_COORDS = {
  latitude: 12.9352,
  longitude: 77.6245,
};

export const formatCurrency = (value) => `\u20B9${Math.round(Number(value || 0)).toLocaleString("en-IN")}`;

export const formatPercent = (value) => {
  const numeric = Number(value || 0);
  return `${numeric.toFixed(numeric % 1 === 0 ? 0 : 1)}%`;
};

// Google Auth Configuration
const googleAuthFromConfig = Constants.expoConfig?.extra?.googleAuth || {
  androidClientId: "",
  iosClientId: "",
  webClientId: "",
};

export const GOOGLE_AUTH_CONFIG = {
  androidClientId: googleAuthFromConfig.androidClientId || undefined,
  iosClientId: googleAuthFromConfig.iosClientId || undefined,
  webClientId: googleAuthFromConfig.webClientId,
  scopes: ["openid", "profile", "email"],
};

export const isGoogleAuthConfigured = () => {
  // Check if any client ID is configured (requires at least web or native client)
  return !!(
    GOOGLE_AUTH_CONFIG.androidClientId ||
    GOOGLE_AUTH_CONFIG.iosClientId ||
    GOOGLE_AUTH_CONFIG.webClientId
  );
};
