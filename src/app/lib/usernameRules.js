// Shared by the browser and the server.
export const USERNAME_HINT = "3-30 characters: letters, numbers, dots, dashes or underscores";

export function normalizeUsername(value) {
  return String(value ?? "").trim().toLowerCase();
}

// "@" is never allowed, so a username can't be mistaken for an email.
export function isValidUsername(username) {
  return /^[a-z0-9][a-z0-9._-]{2,29}$/.test(username);
}
