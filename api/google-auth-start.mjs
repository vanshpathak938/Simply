import { oauth2Client } from './_utils.mjs';

// Vercel Serverless Function handler
export default async function handler(request, response) {
  // 1. Get the leadId we created on Page 1
  const { leadId } = request.query;

  if (!leadId) {
    return response.status(400).send('Missing leadId');
  }

  // 2. Define the scopes we need
  const scopes = [
    'https://www.googleapis.com/auth/analytics.readonly',
    'https://www.googleapis.com/auth/userinfo.email'
  ];

  // 3. Generate the Google consent screen URL
  const authorizationUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline', // 'offline' is required to get a refresh_token
    scope: scopes,
    prompt: 'consent', // Force user to re-consent to ensure we get a refresh token
    // We pass the leadId to the callback so we know *who* this token belongs to
    state: JSON.stringify({ leadId: leadId })
  });

  // 4. Redirect the user's browser to that URL
  response.redirect(302, authorizationUrl);
}
