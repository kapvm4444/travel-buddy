// Single code source for the app name. See docs/NAMING.md before renaming.
export const APP_NAME = "Travel Buddy";
export const APP_SHORT_NAME = "Buddy";
export const APP_SLUG = "travel-buddy";
export const ACCENT = "#f2542d";
export const SESSION_SECONDS = 60 * 60 * 24 * 90;
export const MAX_FILE_BYTES = 8 * 1024 * 1024;
/** Bigger files are sent in pieces: hosts cap one request (Vercel 4.5 MB). */
export const CHUNK_BYTES = 3 * 1024 * 1024;
/** Must match Supabase: Auth > Providers > Email > OTP length. */
export const OTP_LENGTH = 6;
