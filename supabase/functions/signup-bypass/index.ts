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

    if (!supabaseUrl || !supabaseServiceRoleKey) {
      return new Response(
        JSON.stringify({ error: 'Missing environment variables' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const { email, password, metadata } = await req.json();

    if (!email || !password) {
      return new Response(
        JSON.stringify({ error: 'Email and password are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Processing registration for: ${email}`);

    let user;
    let isExistingUser = false;

    // 1. Try to create the user in Auth
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: metadata,
    });

    if (authError) {
      const isDuplicate = authError.message.toLowerCase().includes('already registered') || 
                          authError.message.toLowerCase().includes('already exists');
      
      if (isDuplicate) {
        console.log(`User already exists, fetching existing user...`);
        // We need to fetch the user by email to get their ID
        // Note: listUsers is the only way to get a user by email via admin API without knowing ID
        const { data: listData, error: listError } = await supabaseAdmin.auth.admin.listUsers();
        
        if (listError) {
          throw new Error(`Failed to list users: ${listError.message}`);
        }

        user = listData.users.find(u => u.email === email);
        
        if (!user) {
          throw new Error('User reported as existing but could not be found.');
        }
        
        isExistingUser = true;
      } else {
        console.error(`Auth Error:`, authError.message);
        return new Response(
          JSON.stringify({ 
            error: authError.message,
            code: 'AUTH_ERROR'
          }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    } else {
      user = authData.user;
    }

    const userId = user.id;
    const businessName = metadata?.business_name || 'New Merchant';

    // 2. Create a NEW merchant profile for this registration
    // We use insert instead of upsert because we want to allow multiple businesses per user
    // The migration 20250515000004_allow_multiple_businesses.sql dropped the unique constraint
    console.log(`Creating business profile "${businessName}" for user: ${userId}`);
    
    const { data: profileData, error: profileError } = await supabaseAdmin
      .from('merchant_profiles')
      .insert({
        user_id: userId,
        business_name: businessName,
        status: 'PENDING'
      })
      .select()
      .single();

    if (profileError) {
      console.error(`Profile Error:`, profileError.message);
      return new Response(
        JSON.stringify({ error: `Failed to create merchant profile: ${profileError.message}` }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ 
        user: user,
        profile: profileData,
        isExistingUser,
        message: isExistingUser ? 'Business added to existing account' : 'User and profile created successfully'
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    console.error('Unexpected error:', err.message);
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});