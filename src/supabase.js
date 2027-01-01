import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL || 'https://wdcidomsgkkrprkvyljd.supabase.co'
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_O64PiyYmx109YRZhVSDbiA_fOmjsdr-'
export const supabase = createClient(url, key)
export const BUCKET = 'walidesign-media'
export const publicUrl = (path) => path ? supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl : ''
