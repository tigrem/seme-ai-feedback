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
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || 'https://uhjozgmqmacayjypribi.supabase.co';
    const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !supabaseServiceRoleKey) {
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

    const { merchantId, userId } = body;

    if (!merchantId && !userId) {
      return new Response(
        JSON.stringify({ error: 'Merchant ID or User ID is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let targetUserId = userId;

    // If only merchantId is provided, find the associated userId
    if (!targetUserId && merchantId) {
      const { data, error: fetchError } = await supabaseAdmin
        .from('merchant_profiles')
        .select('user_id')
        .eq('id', merchantId)
        .single();

      if (fetchError) {
        // If not found in merchant_profiles, maybe it's already deleted or it's actually a userId
        console.warn('Could not find user_id for merchantId:', merchantId, fetchError);
        // Fallback: check if merchantId is actually a user_id in profiles
        const { data: profileData } = await supabaseAdmin
          .from('profiles')
          .select('id')
          .eq('id', merchantId)
          .single();
        
        if (profileData) {
          targetUserId = merchantId;
        } else {
          return new Response(
            JSON.stringify({ error: 'Merchant or User not found' }),
            { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      } else {
        targetUserId = data.user_id;
      }
    }

    if (!targetUserId) {
      throw new Error('Could not resolve User ID for deletion');
    }

    // Delete the user from Auth. This will cascade and delete everything in public schema.
    const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(targetUserId);

    if (deleteError) {
      throw deleteError;
    }

    return new Response(
      JSON.stringify({ message: 'Merchant and all associated data permanently deleted' }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Delete function error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});