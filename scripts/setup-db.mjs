/**
 * Supabase Migration – Citizen Vault
 * Run once: node scripts/setup-db.mjs
 *
 * Creates:
 *   - documents table with RLS
 *   - Storage bucket: citizen-documents (uses existing private bucket)
 */

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://aveccymrgsgonpjfdcos.supabase.co'
// Use the SERVICE_ROLE key for DDL (anon key cannot create tables)
// If you don't have the service role key, run the SQL manually in the Supabase dashboard.
const SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || ''

if (!SERVICE_KEY) {
  console.log('\n⚠️  SUPABASE_SERVICE_KEY not set.')
  console.log('   Please run the SQL below manually in the Supabase SQL Editor:\n')
  printSQL()
  process.exit(0)
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false },
})

async function main() {
  console.log('🚀 Running Citizen Vault migration…\n')

  const sql = buildSQL()

  const { error } = await supabase.rpc('exec_sql', { sql })
  if (error) {
    console.error('❌ Migration failed via RPC, printing SQL for manual run:\n')
    printSQL()
  } else {
    console.log('✅ Migration complete!')
  }
}

function buildSQL() {
  return `
-- Enable UUID extension (already enabled in Supabase by default)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── Documents table ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.documents (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  file_name   text NOT NULL,
  category    text NOT NULL CHECK (category IN ('Aadhaar','PAN','Pension','Insurance','Medical','Other')),
  file_path   text NOT NULL,
  file_size   bigint NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- ── Row-Level Security ───────────────────────────────────
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

-- Users can only SELECT their own documents
CREATE POLICY IF NOT EXISTS "Users can view own documents"
  ON public.documents FOR SELECT
  USING (auth.uid() = user_id);

-- Users can only INSERT their own documents
CREATE POLICY IF NOT EXISTS "Users can insert own documents"
  ON public.documents FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can only DELETE their own documents
CREATE POLICY IF NOT EXISTS "Users can delete own documents"
  ON public.documents FOR DELETE
  USING (auth.uid() = user_id);

-- ── Index ────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS documents_user_id_idx ON public.documents(user_id);
CREATE INDEX IF NOT EXISTS documents_created_at_idx ON public.documents(created_at DESC);

-- ── Citizen Profiles table (Phase 6) ────────────────────
CREATE TABLE IF NOT EXISTS public.citizen_profiles (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name     text,
  age           integer CHECK (age >= 0 AND age <= 150),
  gender        text CHECK (gender IN ('Male','Female','Other','Prefer not to say')),
  state         text,
  occupation    text,
  annual_income bigint CHECK (annual_income >= 0),
  is_disabled   boolean NOT NULL DEFAULT false,
  is_senior     boolean NOT NULL DEFAULT false,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

-- ── RLS for citizen_profiles ─────────────────────────────
ALTER TABLE public.citizen_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY IF NOT EXISTS "Users can view own profile"
  ON public.citizen_profiles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can insert own profile"
  ON public.citizen_profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can update own profile"
  ON public.citizen_profiles FOR UPDATE
  USING (auth.uid() = user_id);

-- ── Grant to authenticated role ──────────────────────────
GRANT SELECT, INSERT, UPDATE, DELETE
  ON public.citizen_profiles
  TO authenticated;

-- ── Index ────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS citizen_profiles_user_id_idx ON public.citizen_profiles(user_id);
  `
}

function printSQL() {
  console.log('━'.repeat(60))
  console.log(buildSQL())
  console.log('━'.repeat(60))
  console.log('\nAlso ensure the following Storage bucket exists:')
  console.log('  Bucket name : citizen-documents')
  console.log('  Public      : false (private)')
  console.log('\nStorage policies needed (in Supabase dashboard → Storage → Policies):')
  console.log('  SELECT : (auth.uid() = owner) or user_id column matches')
  console.log('  INSERT : auth.role() = \'authenticated\'')
  console.log('  DELETE : auth.uid() = owner\n')
}

main().catch(console.error)
