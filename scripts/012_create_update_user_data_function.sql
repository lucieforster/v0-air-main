-- Create the missing update_user_data function
-- This function handles atomic updates to user profile, settings, and onboarding data

CREATE OR REPLACE FUNCTION public.update_user_data(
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
        SET display_name = p_display_name,
            updated_at = NOW()
        WHERE id = p_user_id;
        
        result := result || jsonb_build_object('profile_updated', true);
    END IF;
    
    -- Update settings if provided
    IF p_settings IS NOT NULL THEN
        INSERT INTO user_settings (
            user_id, 
            notifications_enabled, 
            reminder_time, 
            dark_mode, 
            voice, 
            voice_agent_id,
            updated_at
        ) VALUES (
            p_user_id,
            COALESCE((p_settings->>'notificationsEnabled')::BOOLEAN, true),
            COALESCE((p_settings->>'reminderTime')::TIME, '09:00:00'),
            COALESCE((p_settings->>'darkMode')::BOOLEAN, false),
            COALESCE(p_settings->>'voice', 'Marcus'),
            COALESCE(p_settings->>'voiceAgentId', 'a1TnjruAs5jTzdrjL8Vd'),
            NOW()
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
            user_id, 
            goal, 
            time_available, 
            experience_level,
            updated_at
        ) VALUES (
            p_user_id,
            p_onboarding_data->>'goal',
            p_onboarding_data->>'timeAvailable',
            p_onboarding_data->>'experienceLevel',
            NOW()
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

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.update_user_data(UUID, TEXT, JSONB, JSONB) TO authenticated;

-- Verify the function was created
SELECT 'Function public.update_user_data created successfully!' as result;
