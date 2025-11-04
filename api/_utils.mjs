import { createClient } from '@supabase/supabase-js';
import { google } from 'googleapis';

// --- SUPABASE CLIENT ---
// We use 'service_role' key here because this is a secure backend.
// This allows us to bypass RLS.
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY;
export const supabase = createClient(supabaseUrl, supabaseKey);

// --- GOOGLE OAUTH CLIENT ---
export const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  // This MUST match the URI in your Google Cloud Console
  // We use a variable so it works for localhost AND production
  process.env.NODE_ENV === 'production'
    ? 'https://' + process.env.VERCEL_URL + '/api/google-auth-callback'
    : 'http://localhost:3000/api/google-auth-callback'
);

// --- GOOGLE ANALYTICS CLIENT ---
export const analyticsData = google.analyticsdata('v1beta');

// --- GOOGLE PEOPLE API (to get email) ---
export const people = google.people('v1');

// --- GEMINI AI CLIENT ---
import { GoogleGenerativeAI } from '@google/generative-ai';
export const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// --- RESEND EMAIL CLIENT ---
import { Resend } from 'resend';
export const resend = new Resend(process.env.RESEND_API_KEY);

// --- ENCRYPTION (CRITICAL) ---
// We will use Supabase's built-in pgsodium functions
// This key must be 32 bytes, base64 encoded, and stored in an env variable
const ENCRYPTION_KEY_ID = process.env.SUPABASE_ENCRYPTION_KEY_ID; 

export async function encryptToken(token) {
  const { data, error } = await supabase.rpc('pgsodium_encrypt', {
    message: token,
    key_id: ENCRYPTION_KEY_ID
  });
  if (error) throw new Error('Encryption failed: ' + error.message);
  return data; // This is the encrypted, non-human-readable token
}

export async function decryptToken(encryptedToken) {
  const { data, error } = await supabase.rpc('pgsodium_decrypt', {
    message: encryptedToken,
    key_id: ENCRYPTION_KEY_ID
  });
  if (error) throw new Error('Decryption failed: ' + error.message);
  return data; // This is the decrypted, original token
}
