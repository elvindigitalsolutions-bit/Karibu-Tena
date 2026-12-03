import { createClient } from '@supabase/supabase-js'
import { config, hasSupabase } from './config'

// One shared client. Null when Supabase is not set up yet.
export const supabase = hasSupabase
  ? createClient(config.supabaseUrl, config.supabaseAnonKey)
  : null
