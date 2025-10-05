-- AIR Wellness App - Complete Database Schema
-- This script creates all necessary tables with proper relationships and constraints

-- Enable Row Level Security
ALTER DATABASE postgres SET row_security = on;

-- Create custom types
DO $$ BEGIN
    CREATE TYPE session_type AS ENUM ('guided', 'custom', 'quick');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- =============================================
-- CORE USER TABLES
-- =============================================

-- Profiles table (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    display_name TEXT,
    first_name TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- User settings
CREATE TABLE IF NOT EXISTS user_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    notifications_enabled BOOLEAN DEFAULT true,
    reminder_time TIME DEFAULT '09:00:00',
    dark_mode BOOLEAN DEFAULT false,
    -- Removed voice constraint to allow any voice value
    voice TEXT DEFAULT 'Marcus',
    voice_agent_id TEXT DEFAULT 'a1TnjruAs5jTzdrjL8Vd',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id)
);

-- Onboarding data
CREATE TABLE IF NOT EXISTS onboarding_data (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    goal TEXT NOT NULL,
    time_available TEXT NOT NULL,
    experience_level TEXT NOT NULL,
    completed_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id)
);

-- User progress tracking
CREATE TABLE IF NOT EXISTS user_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    current_streak INTEGER DEFAULT 0,
    longest_streak INTEGER DEFAULT 0,
    total_sessions INTEGER DEFAULT 0,
    total_checkins INTEGER DEFAULT 0,
    total_minutes INTEGER DEFAULT 0,
    last_completed_date DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id)
);

-- =============================================
-- SESSION MANAGEMENT TABLES
-- =============================================

-- Saved sessions (user-created templates)
CREATE TABLE IF NOT EXISTS saved_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    duration TEXT NOT NULL,
    prompt TEXT NOT NULL,
    techniques TEXT[] DEFAULT '{}',
    -- Removed voice constraint to allow any voice value
    voice TEXT,
    background_music TEXT,
    guidance_type TEXT,
    session_duration INTEGER, -- in minutes
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Session completions (tracking actual sessions completed)
CREATE TABLE IF NOT EXISTS session_completions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    session_type session_type NOT NULL DEFAULT 'guided',
    session_id UUID REFERENCES saved_sessions(id) ON DELETE SET NULL,
    duration_minutes INTEGER NOT NULL DEFAULT 0,
    completed_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- AUDIO MANAGEMENT TABLES
-- =============================================

-- Saved audio files
CREATE TABLE IF NOT EXISTS saved_audio_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    duration TEXT NOT NULL,
    audio_data TEXT NOT NULL, -- base64 encoded audio
    file_size INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- INDEXES FOR PERFORMANCE
-- =============================================

-- User-related indexes
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);
CREATE INDEX IF NOT EXISTS idx_user_settings_user_id ON user_settings(user_id);
CREATE INDEX IF NOT EXISTS idx_onboarding_data_user_id ON onboarding_data(user_id);
CREATE INDEX IF NOT EXISTS idx_user_progress_user_id ON user_progress(user_id);

-- Session-related indexes
CREATE INDEX IF NOT EXISTS idx_saved_sessions_user_id ON saved_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_saved_sessions_created_at ON saved_sessions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_session_completions_user_id ON session_completions(user_id);
CREATE INDEX IF NOT EXISTS idx_session_completions_completed_at ON session_completions(completed_at DESC);
CREATE INDEX IF NOT EXISTS idx_session_completions_session_id ON session_completions(session_id);

-- Audio-related indexes
CREATE INDEX IF NOT EXISTS idx_saved_audio_files_user_id ON saved_audio_files(user_id);
CREATE INDEX IF NOT EXISTS idx_saved_audio_files_created_at ON saved_audio_files(created_at DESC);

-- =============================================
-- ROW LEVEL SECURITY POLICIES
-- =============================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_audio_files ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile" ON profiles
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

-- User settings policies
CREATE POLICY "Users can manage own settings" ON user_settings
    FOR ALL USING (auth.uid() = user_id);

-- Onboarding data policies
CREATE POLICY "Users can manage own onboarding data" ON onboarding_data
    FOR ALL USING (auth.uid() = user_id);

-- User progress policies
CREATE POLICY "Users can manage own progress" ON user_progress
    FOR ALL USING (auth.uid() = user_id);

-- Saved sessions policies
CREATE POLICY "Users can manage own saved sessions" ON saved_sessions
    FOR ALL USING (auth.uid() = user_id);

-- Session completions policies
CREATE POLICY "Users can manage own session completions" ON session_completions
    FOR ALL USING (auth.uid() = user_id);

-- Saved audio files policies
CREATE POLICY "Users can manage own audio files" ON saved_audio_files
    FOR ALL USING (auth.uid() = user_id);

-- =============================================
-- TRIGGERS FOR UPDATED_AT
-- =============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply triggers to all tables with updated_at
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_settings_updated_at BEFORE UPDATE ON user_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_onboarding_data_updated_at BEFORE UPDATE ON onboarding_data
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_progress_updated_at BEFORE UPDATE ON user_progress
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_saved_sessions_updated_at BEFORE UPDATE ON saved_sessions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_saved_audio_files_updated_at BEFORE UPDATE ON saved_audio_files
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- UTILITY FUNCTIONS
-- =============================================

-- Function to create a new user profile (called from auth trigger)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, display_name)
    VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'display_name', ''));
    
    -- Initialize user progress
    INSERT INTO public.user_progress (user_id)
    VALUES (NEW.id);
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to automatically create profile on user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to verify schema consistency (fixed version)
CREATE OR REPLACE FUNCTION verify_schema_consistency()
RETURNS TABLE(
    table_name TEXT,
    has_rls BOOLEAN,
    policy_count INTEGER,
    index_count INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        t.table_name::TEXT,
        COALESCE(c.relrowsecurity, false) as has_rls,
        COALESCE(pol.policy_count, 0)::INTEGER as policy_count,
        COALESCE(idx.index_count, 0)::INTEGER as index_count
    FROM information_schema.tables t
    LEFT JOIN pg_class c ON c.relname = t.table_name AND c.relkind = 'r'
    LEFT JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname = t.table_schema
    LEFT JOIN (
        SELECT schemaname, tablename, COUNT(*) as policy_count
        FROM pg_policies 
        GROUP BY schemaname, tablename
    ) pol ON pol.schemaname = t.table_schema AND pol.tablename = t.table_name
    LEFT JOIN (
        SELECT schemaname, tablename, COUNT(*) as index_count
        FROM pg_indexes 
        GROUP BY schemaname, tablename
    ) idx ON idx.schemaname = t.table_schema AND idx.tablename = t.table_name
    WHERE t.table_schema = 'public'
    AND t.table_name IN (
        'profiles', 'user_settings', 'onboarding_data', 'user_progress',
        'saved_sessions', 'session_completions', 'saved_audio_files'
    )
    ORDER BY t.table_name;
END;
$$ LANGUAGE plpgsql;

-- Function for atomic user data updates
CREATE OR REPLACE FUNCTION update_user_data(
    p_user_id UUID,
    p_display_name TEXT DEFAULT NULL,
    p_settings JSONB DEFAULT NULL,
    p_onboarding_data JSONB DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    result JSONB := '{}';
BEGIN
    -- Update profile if display_name provided
    IF p_display_name IS NOT NULL THEN
        UPDATE profiles 
        SET display_name = p_display_name
        WHERE id = p_user_id;
        
        result := result || jsonb_build_object('profile_updated', true);
    END IF;
    
    -- Update settings if provided
    IF p_settings IS NOT NULL THEN
        INSERT INTO user_settings (
            user_id, notifications_enabled, reminder_time, dark_mode, voice, voice_agent_id
        ) VALUES (
            p_user_id,
            COALESCE((p_settings->>'notificationsEnabled')::BOOLEAN, true),
            COALESCE((p_settings->>'reminderTime')::TIME, '09:00:00'),
            COALESCE((p_settings->>'darkMode')::BOOLEAN, false),
            -- Updated default voice to match current configuration without constraints
            COALESCE(p_settings->>'voice', 'Marcus'),
            COALESCE(p_settings->>'voiceAgentId', 'a1TnjruAs5jTzdrjL8Vd')
        )
        ON CONFLICT (user_id) DO UPDATE SET
            notifications_enabled = EXCLUDED.notifications_enabled,
            reminder_time = EXCLUDED.reminder_time,
            dark_mode = EXCLUDED.dark_mode,
            voice = EXCLUDED.voice,
            voice_agent_id = EXCLUDED.voice_agent_id,
            updated_at = NOW();
            
        result := result || jsonb_build_object('settings_updated', true);
    END IF;
    
    -- Update onboarding data if provided
    IF p_onboarding_data IS NOT NULL THEN
        INSERT INTO onboarding_data (
            user_id, goal, time_available, experience_level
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
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================
-- SAMPLE DATA (OPTIONAL)
-- =============================================

-- Insert some sample techniques for reference
-- This can be removed in production
INSERT INTO saved_sessions (id, user_id, title, duration, prompt, techniques) VALUES
(gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'Sample Breathing Exercise', '5 minutes', 'Guide me through a calming breathing exercise', ARRAY['Deep Breathing', 'Mindfulness'])
ON CONFLICT DO NOTHING;

-- =============================================
-- VERIFICATION
-- =============================================

-- Verify the schema was created correctly
SELECT 'Schema verification:' as status;
SELECT * FROM verify_schema_consistency();

-- Show table counts
SELECT 
    'profiles' as table_name, COUNT(*) as row_count FROM profiles
UNION ALL
SELECT 
    'user_settings' as table_name, COUNT(*) as row_count FROM user_settings
UNION ALL
SELECT 
    'onboarding_data' as table_name, COUNT(*) as row_count FROM onboarding_data
UNION ALL
SELECT 
    'user_progress' as table_name, COUNT(*) as row_count FROM user_progress
UNION ALL
SELECT 
    'saved_sessions' as table_name, COUNT(*) as row_count FROM saved_sessions
UNION ALL
SELECT 
    'session_completions' as table_name, COUNT(*) as row_count FROM session_completions
UNION ALL
SELECT 
    'saved_audio_files' as table_name, COUNT(*) as row_count FROM saved_audio_files;

SELECT 'Database schema created successfully!' as result;
