/**
 * @file pastpaper/api.js
 * @description API calls for the HKDSE / HKCEE past-paper bank.
 * Browsing and practice work without login; the token (if any) is sent so admins get
 * drafts and scans.
 */
import { API_BASE_URL } from "../../services/authHeader";

const BASE = `${API_BASE_URL}/pastpaper`;

const authHeader = () => {
  const jwt = localStorage.getItem("jwt");
  return jwt ? { Authorization: `Bearer ${jwt}` } : {};
};

async function request(url, options = {}, fallback = "Request failed") {
  const response = await fetch(url, {
    ...options,
    headers: { ...authHeader(), ...(options.headers || {}) },
  });
  if (!response.ok) {
    let body = {};
    try {
      body = await response.json();
    } catch {
      /* not JSON */
    }
    throw new Error(body.message || fallback, { cause: body.errors || undefined });
  }
  return (await response.json()).data;
}

const qs = (params) =>
  new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && !v.length)),
  ).toString();

/** Topics (with counts), papers (with counts). */
export const fetchMeta = () => request(`${BASE}/meta`, {}, "Failed to load past papers");

/**
 * @param {Object} filters - { exam, paper, type, topic, yearFrom, yearTo, ready, status } (arrays allowed)
 */
export const fetchQuestions = (filters = {}) =>
  request(`${BASE}/questions?${qs(filters)}`, {}, "Failed to load questions");

export const fetchQuestion = (id) => request(`${BASE}/questions/${id}`, {}, "Failed to load question");

/** Random set of practice-ready questions. */
export const fetchPractice = (filters = {}) =>
  request(`${BASE}/practice?${qs(filters)}`, {}, "Failed to load practice set");

/* ---------------- Admin ---------------- */

/** Fetches the original scan as an object URL (the endpoint needs the auth header). */
export async function fetchScanUrl(id) {
  const response = await fetch(`${BASE}/questions/${id}/image`, { headers: authHeader() });
  if (!response.ok) return null;
  return URL.createObjectURL(await response.blob());
}

export const uploadScan = (id, file) =>
  request(
    `${BASE}/questions/${id}/image`,
    { method: "PUT", headers: { "Content-Type": file.type }, body: file },
    "Failed to upload scan",
  );

export const updatePastQuestion = (id, data) =>
  request(
    `${BASE}/questions/${id}`,
    { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) },
    "Failed to save",
  );

export const draftWithAI = (id, { instructions, current } = {}) =>
  request(
    `${BASE}/questions/${id}/draft`,
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ instructions, current }) },
    "AI draft failed",
  );
