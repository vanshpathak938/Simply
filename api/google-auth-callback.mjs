import { supabase, oauth2Client, people, encryptToken } from './_utils.mjs';

// Vercel Serverless Function handler
export default async function handler(request, response) {
  try {
    // 1. Get the 'code' from Google's redirect
    const { code, state } = request.query;
    
    // 2. Get our 'leadId' back from the 'state' parameter
    const { leadId } = JSON.parse(state);

    if (!code) {
      throw new Error('Google redirect missing code');
    }
    if (!leadId) {
      throw new Error('State missing leadId');
    }

    // 3. Exchange the 'code' for tokens
    const { tokens } = await oauth2Client.getToken(code);
    const { refresh_token, access_token } = tokens;

    if (!refresh_token) {
      // This is a common error. It means the user has authorized before.
      // The 'prompt: consent' in the start function should prevent this, but we check anyway.
      throw new Error('Failed to get refresh_token. Please re-authorize.');
    }
    
    // 4. Use the access_token to verify the user's email
    oauth2Client.setCredentials({ access_token });
    const { data: person } = await people.people.get({
      resourceName: 'people/me',
      personFields: 'emailAddresses',
    });
    const googleEmail = person.emailAddresses[0].value;
    
    // 5. Check if this email matches the lead's email
    const { data: lead } = await supabase.from('leads').select('email').eq('id', leadId).single();
    
    if (googleEmail.toLowerCase() !== lead.email.toLowerCase()) {
      return response.status(403).send(`
        <h1>Authorization Error</h1>
        <p>The Google Account you connected (${googleEmail}) does not match the email you entered on the first page (${lead.email}).</p>
        <p>Please go back and restart the process with the correct Google Account.</p>
      `);
    }

    // 6. Encrypt and save the refresh_token to our database
    const encryptedToken = await encryptToken(refresh_token);
    
    await supabase
      .from('leads')
      .update({ google_refresh_token: encryptedToken })
      .eq('id', leadId);

    // 7. Success! Send the user back to the main website, Page 2
    // We'll add a URL parameter to tell the frontend it worked.
    const redirectUrl = process.env.NODE_ENV === 'production'
      ? 'https://' + process.env.VERCEL_URL
      : 'http://localhost:3000';
      
    response.redirect(302, `${redirectUrl}?google_auth=success`);

  } catch (error) {
    console.error('Error in /api/google-auth-callback:', error);
    return response.status(500).send(`<h1>Error</h1><p>Something went wrong: ${error.message}</p>`);
  }
}
