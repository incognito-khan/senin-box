import { clsx } from "clsx";
import { twMerge } from "tailwind-merge"

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function getAuthenticatedDownloadUrl(url) {
  if (!url) return url;
  if (typeof window === "undefined") return url;
  
  const token = localStorage.getItem("authToken");
  if (!token) return url;
  
  const separator = url.includes("?") ? "&" : "?";
  return `${url}${separator}token=${token}`;
}

export function formatBytes(bytes, decimals = 2) {
  if (!bytes || bytes === 0) return "0 Bytes";

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB", "PB", "EB", "ZB", "YB"];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

/**
 * Stores an item password in session storage for the current session.
 * @param {string} type - e.g. 'personal_folder'
 * @param {number} id - item ID
 * @param {string} password - the password
 */
export function setItemPassword(type, id, password) {
  if (typeof window === "undefined") return;
  const passwords = JSON.parse(sessionStorage.getItem("itemPasswords") || "{}");
  passwords[`${type}:${id}`] = password;
  sessionStorage.setItem("itemPasswords", JSON.stringify(passwords));
}

/**
 * Retrieves an item password from session storage.
 * @param {string} type 
 * @param {number} id 
 */
export function getItemPassword(type, id) {
  if (typeof window === "undefined") return null;
  const passwords = JSON.parse(sessionStorage.getItem("itemPasswords") || "{}");
  return passwords[`${type}:${id}`] || null;
}
