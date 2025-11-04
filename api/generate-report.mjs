import { supabase } from './_utils.mjs';

// Vercel Serverless Function handler
export default async function handler(request, response) {
  if (request.method !== 'POST') {
    return response.status(405).json({ success: false, message: 'Method not allowed' });
  }
  
  try {
    const { leadId, priority } = request.body;
    
    if (!leadId || !priority) {
      return response.status(400).json({ success: false, message: 'Missing leadId or priority.' });
    }

    // 1. Save the user's chosen priority to their lead record
    await supabase
      .from('leads')
      .update({ priority: priority })
      .eq('id', leadId);
      
    // 2. This is it. We are done for now.
    // The user thinks the report is "generating."
    // In reality, we have saved their info.
    // A *separate cron job* will run "tomorrow" (or nightly)
    // to find this user and generate the report.
    
    return response.status(200).json({ success: true, message: 'Report is queued.' });

  } catch (error) {
    console.error('Error in /api/generate-report:', error);
    return response.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
}
