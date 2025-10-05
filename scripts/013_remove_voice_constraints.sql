-- Remove voice constraints from all tables
-- This allows users to select any voice option without database restrictions

-- Remove constraint from user_settings table
ALTER TABLE user_settings DROP CONSTRAINT IF EXISTS user_settings_voice_check;

-- Remove constraint from saved_sessions table  
ALTER TABLE saved_sessions DROP CONSTRAINT IF EXISTS saved_sessions_voice_check;

-- Also remove any other voice-related constraints that might exist
DO $$
DECLARE
    constraint_record RECORD;
BEGIN
    -- Find and drop all voice-related check constraints
    FOR constraint_record IN 
        SELECT constraint_name, table_name 
        FROM information_schema.table_constraints 
        WHERE constraint_type = 'CHECK' 
        AND constraint_name LIKE '%voice%'
        AND table_schema = 'public'
    LOOP
        EXECUTE format('ALTER TABLE %I DROP CONSTRAINT IF EXISTS %I', 
                      constraint_record.table_name, 
                      constraint_record.constraint_name);
        RAISE NOTICE 'Dropped constraint % from table %', 
                     constraint_record.constraint_name, 
                     constraint_record.table_name;
    END LOOP;
END $$;

-- Verify constraints have been removed
SELECT 
    table_name,
    constraint_name,
    constraint_type
FROM information_schema.table_constraints 
WHERE constraint_type = 'CHECK' 
AND constraint_name LIKE '%voice%'
AND table_schema = 'public';

-- If no rows are returned, all voice constraints have been successfully removed
SELECT 'Voice constraints successfully removed!' as result;
