import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.7';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const resendApiKey = Deno.env.get('RESEND_API_KEY');

    if (!supabaseUrl || !supabaseServiceRoleKey) {
      console.error('Missing environment variables');
      return new Response(
        JSON.stringify({ error: 'Server configuration error' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    let body;
    try {
      body = await req.json();
    } catch (e) {
      return new Response(
        JSON.stringify({ error: 'Invalid JSON' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { merchantId, rejectionReason } = body;

    if (!merchantId || !rejectionReason) {
      return new Response(
        JSON.stringify({ error: 'Merchant ID and rejection reason are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 1. Update merchant profile status and reason
    const { data: profile, error: updateError } = await supabaseAdmin
      .from('merchant_profiles')
      .update({ 
        status: 'REJECTED', 
        rejection_reason: rejectionReason 
      })
      .eq('id', merchantId)
      .select('user_id, business_name')
      .single();

    if (updateError) {
      console.error('Update error:', updateError.message);
      return new Response(
        JSON.stringify({ error: updateError.message }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 2. Get merchant email from profiles
    const { data: profileData, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('email')
      .eq('id', profile.user_id)
      .single();
    
    const merchantEmail = profileData?.email;

    if (profileError || !merchantEmail) {
      console.error('Error fetching user email:', profileError?.message || 'Email not found');
    } else if (resendApiKey) {
      // 3. Send Email via Resend
      console.log(`Sending rejection email to ${merchantEmail} for business ${profile.business_name}`);
      
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${resendApiKey}`,
        },
        body: JSON.stringify({
          from: 'Acme <onboarding@resend.dev>',
          to: [merchantEmail],
          subject: 'Merchant Application Update',
          html: `
            <h1>Application Status Update</h1>
            <p>We have reviewed your application for <strong>${profile.business_name}</strong>.</p>
            <p>Unfortunately, your application has been rejected for the following reason:</p>
            <blockquote style="background: #f9f9f9; border-left: 10px solid #ccc; margin: 1.5em 10px; padding: 0.5em 10px;">
              ${rejectionReason}
            </blockquote>
            <p>Please update your information and try again.</p>
            <br />
            <p>Best regards,</p>
            <p>The Team</p>
          `,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        console.error('Resend error:', errorData);
      }
    } else {
      console.log('RESEND_API_KEY not configured. Email not sent.');
    }

    return new Response(
      JSON.stringify({ message: 'Merchant rejected successfully' }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Unhandled error:', error.message);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});