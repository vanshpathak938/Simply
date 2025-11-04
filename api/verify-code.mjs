import { supabase } from './_utils.mjs';

// Vercel Serverless Function handler
export default async function handler(request, response) {
  if (request.method !== 'POST') {
    return response.status(405).json({ success: false, message: 'Method not allowed' });
  }

  try {
    const { inviteCode, email, name } = request.body;
    
    // 1. Find the invite code
    const { data: codeData, error: codeError } = await supabase
      .from('invite_codes')
      .select('*')
      .eq('code_string', inviteCode)
      .single();

    if (codeError || !codeData) {
      return response.status(404).json({ success: false, message: 'Invalid invite code.' });
    }

    if (codeData.is_used) {
      return response.status(403).json({ success: false, message: 'This invite code has already been used.' });
    }
    
    // 2. Code is valid! Create the new "lead"
    const { data: leadData, error: leadError } = await supabase
      .from('leads')
      .insert({
        name: name,
        email: email,
        used_code_id: codeData.id
      })
      .select('id') // Return the ID of the new lead
      .single();
      
    if (leadError) {
      // Handle case where email might already exist
      if (leadError.code === '23505') { 
         return response.status(400).json({ success: false, message: 'This email has already redeemed a code.' });
      }
      throw leadError;
    }
    
    // 3. Mark the code as used
    await supabase
      .from('invite_codes')
      .update({
        is_used: true,
        redeemed_at: new Date().toISOString(),
        redeemed_by_lead_id: leadData.id
      })
      .eq('id', codeData.id);

    // 4. Send success back to the frontend with the new lead's ID
    return response.status(200).json({ success: true, leadId: leadData.id });

  } catch (error) {
    console.error('Error in /api/verify-code:', error);
    return response.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
}
