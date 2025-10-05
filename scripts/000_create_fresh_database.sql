-- =====================================================
-- PRODUCTION DATABASE SCHEMA - MEDITATION APP
-- =====================================================
-- Clean, optimized schema for a meditation/wellness app
-- Handles user profiles, progress tracking, sessions, and audio files

-- =====================================================
-- 1. CLEANUP EXISTING SCHEMA
-- =====================================================

-- Drop existing objects in correct dependency order
DROP TABLE IF EXISTS public.saved_audio_files CASCADE;
DROP TABLE IF EXISTS public.saved_sessions CASCADE;
DROP TABLE IF EXISTS public.weekly_progress CASCADE;
DROP TABLE IF EXISTS public.onboarding_data CASCADE;
DROP TABLE IF EXISTS public.user_progress CASCADE;
DROP TABLE IF EXISTS public.user_settings CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

-- Drop functions
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS public.handle_updated_at() CASCADE;
DROP FUNCTION IF EXISTS public.update_user_data(UUID, TEXT, JSONB, JSONB) CASCADE;
DROP FUNCTION IF EXISTS public.verify_schema_consistency() CASCADE;

-- =====================================================
-- 2. CORE TABLES
-- =====================================================

-- User profiles (extends Supabase auth.users)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL CHECK (length(display_name) > 0 AND length(display_name) <= 100),
  email TEXT NOT NULL CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- User preferences and settings
CREATE TABLE public.user_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  notifications_enabled BOOLEAN DEFAULT TRUE NOT NULL,
  reminder_time TIME DEFAULT '09:00' NOT NULL,
  dark_mode BOOLEAN DEFAULT FALSE NOT NULL,
  voice TEXT DEFAULT 'Sage' NOT NULL CHECK (voice IN ('Sage', 'Alloy', 'Echo', 'Fable', 'Onyx', 'Nova', 'Shimmer')),
  voice_agent_id TEXT DEFAULT 'sage-agent-id' NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- User progress and streak tracking
CREATE TABLE public.user_progress (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  current_streak INTEGER DEFAULT 0 NOT NULL CHECK (current_streak >= 0),
  longest_streak INTEGER DEFAULT 0 NOT NULL CHECK (longest_streak >= 0),
  total_sessions INTEGER DEFAULT 0 NOT NULL CHECK (total_sessions >= 0),
  total_checkins INTEGER DEFAULT 0 NOT NULL CHECK (total_checkins >= 0),
  total_minutes INTEGER DEFAULT 0 NOT NULL CHECK (total_minutes >= 0),
  last_completed_date DATE,
  last_session_date DATE,
  onboarding_completed BOOLEAN DEFAULT FALSE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  
  -- Ensure last_completed_date is not in the future
  CONSTRAINT check_last_completed_date_not_future 
    CHECK (last_completed_date IS NULL OR last_completed_date <= CURRENT_DATE),
  CONSTRAINT check_last_session_date_not_future 
    CHECK (last_session_date IS NULL OR last_session_date <= CURRENT_DATE)
);

-- Onboarding questionnaire data
CREATE TABLE public.onboarding_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  goal TEXT CHECK (goal IN ('Reduce stress & anxiety', 'Improve focus', 'Better sleep', 'Emotional balance', 'General wellness')),
  time_available TEXT CHECK (time_available IN ('1', '3', '5', '10')),
  experience_level TEXT CHECK (experience_level IN ('Complete beginner', 'Some experience', 'Intermediate', 'Advanced')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  
  -- One onboarding record per user
  UNIQUE(user_id)
);

-- Daily progress tracking for detailed analytics
CREATE TABLE public.weekly_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL CHECK (date <= CURRENT_DATE),
  completed BOOLEAN DEFAULT FALSE NOT NULL,
  session_duration_minutes INTEGER DEFAULT 0 CHECK (session_duration_minutes >= 0),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  
  -- One record per user per date
  UNIQUE(user_id, date)
);

-- Custom meditation sessions created by users
CREATE TABLE public.saved_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (length(title) > 0 AND length(title) <= 200),
  duration TEXT NOT NULL CHECK (duration IN ('1', '3', '5', '10', '15', '20', '30')),
  prompt TEXT NOT NULL CHECK (length(prompt) > 0 AND length(prompt) <= 2000),
  techniques TEXT[] DEFAULT '{}' CHECK (array_length(techniques, 1) <= 10),
  voice TEXT CHECK (voice IN ('Sage', 'Alloy', 'Echo', 'Fable', 'Onyx', 'Nova', 'Shimmer')),
  background_music TEXT,
  guidance_type TEXT CHECK (guidance_type IN ('Guided', 'Unguided', 'Body Scan', 'Breathing', 'Visualization')),
  session_duration INTEGER CHECK (session_duration > 0 AND session_duration <= 1800), -- Max 30 minutes
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Audio files generated by the app
CREATE TABLE public.saved_audio_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (length(title) > 0 AND length(title) <= 200),
  audio_data_base64 TEXT NOT NULL CHECK (length(audio_data_base64) > 0),
  audio_duration INTEGER CHECK (audio_duration > 0 AND audio_duration <= 1800), -- Max 30 minutes
  prompt TEXT CHECK (length(prompt) <= 2000),
  voice_used TEXT CHECK (voice_used IN ('Sage', 'Alloy', 'Echo', 'Fable', 'Onyx', 'Nova', 'Shimmer')),
  file_size_bytes INTEGER CHECK (file_size_bytes > 0),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- =====================================================
-- 3. ROW LEVEL SECURITY
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.onboarding_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_audio_files ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- 4. RLS POLICIES
-- =====================================================

-- Profiles policies (id-based)
CREATE POLICY "profiles_own_data" ON public.profiles
  FOR ALL USING (auth.uid() = id);

-- User settings policies (user_id-based)
CREATE POLICY "user_settings_own_data" ON public.user_settings
  FOR ALL USING (auth.uid() = user_id);

-- User progress policies (user_id-based)
CREATE POLICY "user_progress_own_data" ON public.user_progress
  FOR ALL USING (auth.uid() = user_id);

-- Onboarding data policies (user_id-based)
CREATE POLICY "onboarding_data_own_data" ON public.onboarding_data
  FOR ALL USING (auth.uid() = user_id);

-- Weekly progress policies (user_id-based)
CREATE POLICY "weekly_progress_own_data" ON public.weekly_progress
  FOR ALL USING (auth.uid() = user_id);

-- Saved sessions policies (user_id-based)
CREATE POLICY "saved_sessions_own_data" ON public.saved_sessions
  FOR ALL USING (auth.uid() = user_id);

-- Saved audio files policies (user_id-based)
CREATE POLICY "saved_audio_files_own_data" ON public.saved_audio_files
  FOR ALL USING (auth.uid() = user_id);

-- =====================================================
-- 5. TRIGGER FUNCTIONS
-- =====================================================

-- Generic updated_at trigger function
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- User creation trigger function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Create user profile
  INSERT INTO public.profiles (id, display_name, email)
  VALUES (
    NEW.id,
    COALESCE(
      NEW.raw_user_meta_data ->> 'display_name',
      COALESCE(
        NEW.raw_user_meta_data ->> 'first_name', -- Fallback for old data
        split_part(NEW.email, '@', 1)
      )
    ),
    NEW.email
  )
  ON CONFLICT (id) DO NOTHING;

  -- Create default user settings
  INSERT INTO public.user_settings (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  -- Create user progress record
  INSERT INTO public.user_progress (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't fail user creation
    RAISE WARNING 'Error creating user records: %', SQLERRM;
    RETURN NEW;
END;
$$;

-- =====================================================
-- 6. TRIGGERS
-- =====================================================

-- Updated_at triggers for all tables
CREATE TRIGGER profiles_updated_at 
  BEFORE UPDATE ON public.profiles 
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER user_settings_updated_at 
  BEFORE UPDATE ON public.user_settings 
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER user_progress_updated_at 
  BEFORE UPDATE ON public.user_progress 
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER onboarding_data_updated_at 
  BEFORE UPDATE ON public.onboarding_data 
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER weekly_progress_updated_at 
  BEFORE UPDATE ON public.weekly_progress 
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER saved_sessions_updated_at 
  BEFORE UPDATE ON public.saved_sessions 
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER saved_audio_files_updated_at 
  BEFORE UPDATE ON public.saved_audio_files 
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- User creation trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- =====================================================
-- 7. PERFORMANCE INDEXES
-- =====================================================

-- Foreign key indexes (automatically created, but explicit for clarity)
CREATE INDEX IF NOT EXISTS idx_onboarding_data_user_id ON public.onboarding_data(user_id);
CREATE INDEX IF NOT EXISTS idx_weekly_progress_user_id ON public.weekly_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_saved_sessions_user_id ON public.saved_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_saved_audio_files_user_id ON public.saved_audio_files(user_id);

-- Query optimization indexes
CREATE INDEX IF NOT EXISTS idx_user_progress_last_completed_date ON public.user_progress(last_completed_date);
CREATE INDEX IF NOT EXISTS idx_user_progress_current_streak ON public.user_progress(current_streak);
CREATE INDEX IF NOT EXISTS idx_weekly_progress_date ON public.weekly_progress(date);
CREATE INDEX IF NOT EXISTS idx_weekly_progress_user_date ON public.weekly_progress(user_id, date);
CREATE INDEX IF NOT EXISTS idx_saved_sessions_created_at ON public.saved_sessions(created_at);
CREATE INDEX IF NOT EXISTS idx_saved_audio_files_created_at ON public.saved_audio_files(created_at);

-- =====================================================
-- 8. UTILITY FUNCTIONS
-- =====================================================

-- Atomic user data update function
CREATE OR REPLACE FUNCTION public.update_user_data(
  p_user_id UUID,
  p_display_name TEXT DEFAULT NULL,
  p_settings JSONB DEFAULT NULL,
  p_onboarding_data JSONB DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result JSONB := '{}';
  updated_count INTEGER := 0;
BEGIN
  -- Validate user exists
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_user_id) THEN
    RAISE EXCEPTION 'User % does not exist', p_user_id;
  END IF;

  -- Update profile
  IF p_display_name IS NOT NULL AND length(trim(p_display_name)) > 0 THEN
    UPDATE public.profiles 
    SET display_name = trim(p_display_name), updated_at = NOW()
    WHERE id = p_user_id;
    
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    IF updated_count > 0 THEN
      result := result || jsonb_build_object('profile_updated', true);
    END IF;
  END IF;
  
  -- Update settings
  IF p_settings IS NOT NULL THEN
    INSERT INTO public.user_settings (
      user_id, 
      notifications_enabled, 
      reminder_time, 
      dark_mode, 
      voice, 
      voice_agent_id
    ) VALUES (
      p_user_id,
      COALESCE((p_settings->>'notificationsEnabled')::boolean, true),
      COALESCE((p_settings->>'reminderTime')::time, '09:00'),
      COALESCE((p_settings->>'darkMode')::boolean, false),
      COALESCE(p_settings->>'voice', 'Sage'),
      COALESCE(p_settings->>'voiceAgentId', 'sage-agent-id')
    )
    ON CONFLICT (user_id) DO UPDATE SET
      notifications_enabled = EXCLUDED.notifications_enabled,
      -- Fixed bug: reminder_time was incorrectly set to notifications_enabled
      reminder_time = EXCLUDED.reminder_time,
      dark_mode = EXCLUDED.dark_mode,
      voice = EXCLUDED.voice,
      voice_agent_id = EXCLUDED.voice_agent_id,
      updated_at = NOW();
    
    result := result || jsonb_build_object('settings_updated', true);
  END IF;
  
  -- Update onboarding data
  IF p_onboarding_data IS NOT NULL THEN
    INSERT INTO public.onboarding_data (
      user_id,
      goal,
      time_available,
      experience_level
    ) VALUES (
      p_user_id,
      p_onboarding_data->>'goal',
      p_onboarding_data->>'timeAvailable',
      p_onboarding_data->>'experienceLevel'
    )
    ON CONFLICT (user_id) DO UPDATE SET
      goal = EXCLUDED.goal,
      time_available = EXCLUDED.time_available,
      experience_level = EXCLUDED.experience_level,
      updated_at = NOW();
    
    result := result || jsonb_build_object('onboarding_updated', true);
  END IF;
  
  RETURN result;
EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Error updating user data: %', SQLERRM;
END;
$$;

-- Get user streak data with calculations
CREATE OR REPLACE FUNCTION public.get_user_streak_data(p_user_id UUID)
RETURNS TABLE(
  current_streak INTEGER,
  longest_streak INTEGER,
  total_sessions INTEGER,
  total_checkins INTEGER,
  total_minutes INTEGER,
  last_completed_date DATE,
  is_completed_today BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    up.current_streak,
    up.longest_streak,
    up.total_sessions,
    up.total_checkins,
    up.total_minutes,
    up.last_completed_date,
    (up.last_completed_date = CURRENT_DATE) as is_completed_today
  FROM public.user_progress up
  WHERE up.user_id = p_user_id;
END;
$$;

-- Schema verification function
CREATE OR REPLACE FUNCTION public.verify_schema_consistency()
RETURNS TABLE(
  table_name TEXT,
  primary_key_column TEXT,
  foreign_key_columns TEXT[],
  rls_enabled BOOLEAN,
  policy_count INTEGER,
  index_count INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    t.table_name::TEXT,
    COALESCE(pk.column_name::TEXT, 'N/A') as primary_key_column,
    COALESCE(
      ARRAY(
        SELECT fk.column_name::TEXT 
        FROM information_schema.key_column_usage fk
        WHERE fk.table_name = t.table_name 
        AND fk.table_schema = 'public'
        AND fk.constraint_name IN (
          SELECT constraint_name 
          FROM information_schema.table_constraints tc
          WHERE tc.table_name = fk.table_name 
          AND tc.constraint_type = 'FOREIGN KEY'
        )
      ), 
      ARRAY[]::TEXT[]
    ) as foreign_key_columns,
    -- Fixed RLS check to use pg_class instead of non-existent information_schema column
    COALESCE(c.relrowsecurity, false) as rls_enabled,
    (SELECT COUNT(*)::INTEGER FROM pg_policies WHERE tablename = t.table_name) as policy_count,
    (SELECT COUNT(*)::INTEGER FROM pg_indexes WHERE tablename = t.table_name AND schemaname = 'public') as index_count
  FROM information_schema.tables t
  -- Added join with pg_class to get RLS information
  LEFT JOIN pg_class c ON c.relname = t.table_name AND c.relnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
  LEFT JOIN information_schema.key_column_usage pk ON (
    pk.table_name = t.table_name 
    AND pk.table_schema = 'public'
    AND pk.constraint_name IN (
      SELECT constraint_name 
      FROM information_schema.table_constraints tc
      WHERE tc.table_name = pk.table_name 
      AND tc.constraint_type = 'PRIMARY KEY'
    )
  )
  WHERE t.table_schema = 'public' 
  AND t.table_type = 'BASE TABLE'
  AND t.table_name IN ('profiles', 'user_settings', 'user_progress', 'onboarding_data', 'saved_sessions', 'saved_audio_files', 'weekly_progress')
  ORDER BY t.table_name;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- 9. VERIFICATION AND COMPLETION
-- =====================================================

-- Verify schema setup
SELECT * FROM public.verify_schema_consistency();

-- Final success message
DO $$
DECLARE
  table_count INTEGER;
  policy_count INTEGER;
  index_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO table_count FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE';
  SELECT COUNT(*) INTO policy_count FROM pg_policies WHERE schemaname = 'public';
  SELECT COUNT(*) INTO index_count FROM pg_indexes WHERE schemaname = 'public';
  
  RAISE NOTICE '=====================================================';
  RAISE NOTICE 'PRODUCTION DATABASE SCHEMA CREATED SUCCESSFULLY';
  RAISE NOTICE '=====================================================';
  RAISE NOTICE 'Tables created: %', table_count;
  RAISE NOTICE 'RLS policies: %', policy_count;
  RAISE NOTICE 'Indexes created: %', index_count;
  RAISE NOTICE '';
  RAISE NOTICE '✅ Optimized for meditation app use cases';
  RAISE NOTICE '✅ Proper data validation and constraints';
  RAISE NOTICE '✅ Performance indexes for common queries';
  RAISE NOTICE '✅ Atomic update functions for data integrity';
  RAISE NOTICE '✅ Error handling and logging';
  RAISE NOTICE '';
  RAISE NOTICE 'Schema is ready for production deployment!';
  RAISE NOTICE '=====================================================';
END $$;
