import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createRemoteJWKSet, jwtVerify, SignJWT } from 'https://deno.land/x/jose@v5.9.6/index.ts';

const PRIVY_APP_ID = Deno.env.get('PRIVY_APP_ID')!;
// Renamed from SUPABASE_JWT_SECRET because the Supabase CLI reserves the
// SUPABASE_ prefix for built-in injected vars and refuses to set custom ones.
// Same value: the project's Legacy HS256 JWT secret.
const LEGACY_JWT_SIGNING_SECRET = Deno.env.get('LEGACY_JWT_SIGNING_SECRET')!;

if (!PRIVY_APP_ID || !LEGACY_JWT_SIGNING_SECRET) {
  console.error('Missing required env vars: PRIVY_APP_ID, LEGACY_JWT_SIGNING_SECRET');
}

const JWKS = createRemoteJWKSet(
  new URL(`https://auth.privy.io/api/v1/apps/${PRIVY_APP_ID}/jwks.json`),
);

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const privyToken: string | undefined = body.privyToken;

    if (!privyToken || typeof privyToken !== 'string') {
      return new Response(
        JSON.stringify({ error: 'missing or invalid privyToken' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        },
      );
    }

    // Verify the Privy JWT against Privy's JWKS
    const { payload } = await jwtVerify(privyToken, JWKS, {
      issuer: 'privy.io',
      audience: PRIVY_APP_ID,
    });

    const privyDid = payload.sub as string | undefined;
    if (!privyDid) {
      return new Response(
        JSON.stringify({ error: 'no sub claim in privy token' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        },
      );
    }

    // Mint a Supabase-compatible JWT signed with the legacy HS256 secret
    const secret = new TextEncoder().encode(LEGACY_JWT_SIGNING_SECRET);
    const supabaseToken = await new SignJWT({
      sub: privyDid,
      role: 'authenticated',
      aud: 'authenticated',
      privy_did: privyDid,
      email: (payload.email as string) ?? undefined,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(secret);

    return new Response(
      JSON.stringify({ supabaseToken, expiresInSec: 3600, privyDid }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error('privy-session error:', errorMsg);
    return new Response(
      JSON.stringify({ error: 'verification failed', detail: errorMsg }),
      {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    );
  }
});
