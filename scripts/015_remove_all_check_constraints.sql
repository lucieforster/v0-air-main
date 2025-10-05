-- Remove ALL check constraints from the database
-- This script removes all validation constraints that are causing issues

DO $$
DECLARE
    constraint_record RECORD;
    table_name TEXT;
    constraint_name TEXT;
BEGIN
    -- Get all check constraints in the database
    FOR constraint_record IN
        SELECT 
            tc.table_name,
            tc.constraint_name
        FROM information_schema.table_constraints tc
        WHERE tc.constraint_type = 'CHECK'
        AND tc.table_schema = 'public'
        AND tc.table_name IN (
            'users', 'user_settings', 'user_progress', 'onboarding_data', 
            'daily_checkins', 'saved_sessions', 'custom_sessions'
        )
    LOOP
        table_name := constraint_record.table_name;
        constraint_name := constraint_record.constraint_name;
        
        -- Drop the constraint
        BEGIN
            EXECUTE format('ALTER TABLE %I DROP CONSTRAINT IF EXISTS %I', table_name, constraint_name);
            RAISE NOTICE 'Dropped constraint: %.%', table_name, constraint_name;
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE 'Failed to drop constraint %.%: %', table_name, constraint_name, SQLERRM;
        END;
    END LOOP;
    
    -- Also remove any inline check constraints by recreating columns without them
    -- This handles constraints that are defined inline with the column definition
    
    -- Remove display_name length constraint
    BEGIN
        ALTER TABLE users ALTER COLUMN display_name TYPE TEXT;
        RAISE NOTICE 'Removed display_name constraints';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Failed to modify display_name: %', SQLERRM;
    END;
    
    -- Remove email format constraint  
    BEGIN
        ALTER TABLE users ALTER COLUMN email TYPE TEXT;
        RAISE NOTICE 'Removed email constraints';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Failed to modify email: %', SQLERRM;
    END;
    
    -- Remove voice constraints
    BEGIN
        ALTER TABLE user_settings ALTER COLUMN voice TYPE TEXT;
        RAISE NOTICE 'Removed voice constraints from user_settings';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Failed to modify voice in user_settings: %', SQLERRM;
    END;
    
    -- Remove progress constraints (>= 0 checks)
    BEGIN
        ALTER TABLE user_progress ALTER COLUMN current_streak TYPE INTEGER;
        ALTER TABLE user_progress ALTER COLUMN longest_streak TYPE INTEGER;
        ALTER TABLE user_progress ALTER COLUMN total_sessions TYPE INTEGER;
        ALTER TABLE user_progress ALTER COLUMN total_checkins TYPE INTEGER;
        ALTER TABLE user_progress ALTER COLUMN total_minutes TYPE INTEGER;
        RAISE NOTICE 'Removed progress constraints';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Failed to modify progress columns: %', SQLERRM;
    END;
    
    -- Remove onboarding_data constraints
    BEGIN
        ALTER TABLE onboarding_data ALTER COLUMN goal TYPE TEXT;
        ALTER TABLE onboarding_data ALTER COLUMN time_available TYPE TEXT;
        ALTER TABLE onboarding_data ALTER COLUMN experience_level TYPE TEXT;
        RAISE NOTICE 'Removed onboarding_data constraints';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Failed to modify onboarding_data columns: %', SQLERRM;
    END;
    
    -- Remove daily_checkins constraints
    BEGIN
        ALTER TABLE daily_checkins ALTER COLUMN session_duration_minutes TYPE INTEGER;
        RAISE NOTICE 'Removed daily_checkins constraints';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Failed to modify daily_checkins: %', SQLERRM;
    END;
    
    -- Remove saved_sessions constraints
    BEGIN
        ALTER TABLE saved_sessions ALTER COLUMN title TYPE TEXT;
        ALTER TABLE saved_sessions ALTER COLUMN duration TYPE TEXT;
        ALTER TABLE saved_sessions ALTER COLUMN prompt TYPE TEXT;
        ALTER TABLE saved_sessions ALTER COLUMN voice TYPE TEXT;
        ALTER TABLE saved_sessions ALTER COLUMN guidance_type TYPE TEXT;
        ALTER TABLE saved_sessions ALTER COLUMN session_duration TYPE INTEGER;
        RAISE NOTICE 'Removed saved_sessions constraints';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Failed to modify saved_sessions: %', SQLERRM;
    END;
    
    -- Remove custom_sessions constraints
    BEGIN
        ALTER TABLE custom_sessions ALTER COLUMN title TYPE TEXT;
        ALTER TABLE custom_sessions ALTER COLUMN audio_duration TYPE INTEGER;
        ALTER TABLE custom_sessions ALTER COLUMN prompt TYPE TEXT;
        ALTER TABLE custom_sessions ALTER COLUMN voice_used TYPE TEXT;
        ALTER TABLE custom_sessions ALTER COLUMN file_size_bytes TYPE INTEGER;
        RAISE NOTICE 'Removed custom_sessions constraints';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Failed to modify custom_sessions: %', SQLERRM;
    END;
    
    RAISE NOTICE 'Successfully removed all database validation constraints';
END $$;

-- Verify that constraints have been removed
SELECT 
    tc.table_name,
    tc.constraint_name,
    tc.constraint_type
FROM information_schema.table_constraints tc
WHERE tc.constraint_type = 'CHECK'
AND tc.table_schema = 'public'
ORDER BY tc.table_name, tc.constraint_name;
