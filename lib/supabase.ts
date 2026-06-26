import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

export const adminClient = createClient(supabaseUrl, serviceRoleKey, {
  db: { schema: 'robot_registry' },
  auth: { autoRefreshToken: false, persistSession: false },
})
