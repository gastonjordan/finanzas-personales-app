import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";
import { createClient } from "npm:@supabase/supabase-js@2";

const app = new Hono();

// Create Supabase clients
const getSupabaseAdmin = () => {
  return createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  );
};

const getSupabaseClient = () => {
  return createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_ANON_KEY') ?? '',
  );
};

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check endpoint
app.get("/make-server-ce63cab9/health", (c) => {
  return c.json({ status: "ok" });
});

// Sign up endpoint
app.post("/make-server-ce63cab9/signup", async (c) => {
  try {
    const { email, password, name } = await c.req.json();

    console.log('Signup request received:', { email, name });

    if (!email || !password || !name) {
      return c.json({ error: 'Email, password y nombre son requeridos' }, 400);
    }

    const supabase = getSupabaseAdmin();
    
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name },
      // Automatically confirm the user's email since an email server hasn't been configured.
      email_confirm: true
    });

    if (error) {
      console.error('Error creating user during signup:', error);
      return c.json({ error: error.message }, 400);
    }

    console.log('User created successfully:', data.user.id);

    return c.json({ 
      success: true, 
      user: {
        id: data.user.id,
        email: data.user.email,
        name: data.user.user_metadata.name
      }
    });
  } catch (error: any) {
    console.error('Error in signup endpoint:', error);
    return c.json({ error: error.message || 'Error al crear la cuenta' }, 500);
  }
});

// Password reset request endpoint
app.post("/make-server-ce63cab9/forgot-password", async (c) => {
  try {
    const { email } = await c.req.json();

    if (!email) {
      return c.json({ error: 'Email es requerido' }, 400);
    }

    const supabase = getSupabaseClient();
    
    // Note: In a production environment with email configured, this would send a real email
    // For now, we'll simulate the behavior
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${Deno.env.get('SUPABASE_URL')}/auth/v1/verify`,
    });

    if (error) {
      console.error('Error sending password reset email:', error);
      // Don't reveal if email exists or not for security
      return c.json({ success: true, message: 'Si el email existe, recibirás un enlace de recuperación' });
    }

    return c.json({ 
      success: true, 
      message: 'Si el email existe, recibirás un enlace de recuperación'
    });
  } catch (error: any) {
    console.error('Error in forgot-password endpoint:', error);
    return c.json({ error: 'Error al procesar la solicitud' }, 500);
  }
});

// Verify user authentication middleware
const verifyAuth = async (c: any, next: any) => {
  const accessToken = c.req.header('Authorization')?.split(' ')[1];
  
  if (!accessToken) {
    return c.json({ error: 'No autorizado' }, 401);
  }

  const supabase = getSupabaseAdmin();
  const { data: { user }, error } = await supabase.auth.getUser(accessToken);

  if (error || !user) {
    return c.json({ error: 'Token inválido o expirado' }, 401);
  }

  c.set('userId', user.id);
  c.set('user', user);
  await next();
};

// Get user profile (protected route)
app.get("/make-server-ce63cab9/profile", verifyAuth, async (c) => {
  const user = c.get('user');
  return c.json({
    id: user.id,
    email: user.email,
    name: user.user_metadata?.name || 'Usuario',
  });
});

Deno.serve(app.fetch);