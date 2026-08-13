import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

// Load .env file from root
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error("Supabase URL or Anon Key is missing in .env file.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

const adminEmail = 'superadmin@dinemitra.com';
const adminPassword = 'SuperAdminSecure123!';

async function createSuperAdmin() {
  console.log(`Registering super admin user: ${adminEmail}...`);
  
  const { data, error } = await supabase.auth.signUp({
    email: adminEmail,
    password: adminPassword,
    options: {
      data: {
        fullName: 'Super Administrator',
        role: 'super_admin',
        onboardingStep: 5,
        isVerified: true
      }
    }
  });

  if (error) {
    console.error("Sign up failed:", error.message);
    process.exit(1);
  }

  const user = data.user;
  if (!user) {
    console.error("Sign up failed: User object is null.");
    process.exit(1);
  }

  console.log(`User created with ID: ${user.id}. Inserting profile...`);

  // Check if profile exists first to prevent conflicts
  const { data: existingProfile } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', user.id)
    .maybeSingle();

  if (!existingProfile) {
    const { error: profileError } = await supabase.from('profiles').insert([{
      id: user.id,
      full_name: 'Super Administrator',
      email: adminEmail,
      role: 'super_admin',
      status: 'active',
      profile_image: `pwd:${adminPassword}`
    }]);

    if (profileError) {
      console.error("Profile insertion failed:", profileError.message);
      process.exit(1);
    }
  }

  console.log("Super admin user and profile created successfully!");
}

createSuperAdmin();
