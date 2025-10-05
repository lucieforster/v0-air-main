# Code Updates Required for Schema Consistency

After running the `010_fix_schema_inconsistencies.sql` script, you need to update the following code files to match the standardized schema:

## 1. Update Database Manager (lib/database-manager.ts)

### Fix Profile Updates
\`\`\`typescript
// OLD (line 265-277):
if (userData.first_name) {
  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      display_name: userData.first_name,  // This is correct
    })
    .eq("id", userId)
}

// NEW - Update the parameter name for consistency:
if (userData.display_name) {  // Change from first_name to display_name
  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      display_name: userData.display_name,
    })
    .eq("id", userId)
}
\`\`\`

### Fix User Data Retrieval
\`\`\`typescript
// OLD (line 379-380):
const userData = {
  first_name: profileData?.display_name || "",  // This is correct

// NEW - Update variable name for consistency:
const userData = {
  display_name: profileData?.display_name || "",  // Change first_name to display_name
\`\`\`

## 2. Update Settings Screen (components/settings-screen.tsx)

### Fix Settings Update Call
\`\`\`typescript
// OLD (line 170-184):
await DatabaseManager.updateUserSettings(user.id, {
  first_name: newSettings.firstName,  // Change this
  settings: {
    // ... other settings
  },
  onboarding_data: {
    // ... onboarding data
  },
})

// NEW:
await DatabaseManager.updateUserSettings(user.id, {
  display_name: newSettings.firstName,  // Change first_name to display_name
  settings: {
    // ... other settings
  },
  onboarding_data: {
    // ... onboarding data
  },
})
\`\`\`

## 3. Update Sync User Data API (app/api/sync-user-data/route.ts)

### Fix Profile Field Reference
\`\`\`typescript
// OLD (line 43):
firstName: profile.display_name || "", // Using display_name instead of first_name

// NEW - This is already correct, but update the variable name:
firstName: profile.display_name || "", // This is correct - display_name is the right field
\`\`\`

## 4. Update N8N Users API (app/api/n8n/users/route.ts)

### Fix Profile Field Selection
\`\`\`typescript
// OLD (line 10-15):
const { data: users, error } = await supabase.from("profiles").select(`
    id,
    first_name,  // Change this
    email,
    created_at,
    updated_at,
    // ... rest of query
`)

// NEW:
const { data: users, error } = await supabase.from("profiles").select(`
    id,
    display_name,  // Change first_name to display_name
    email,
    created_at,
    updated_at,
    // ... rest of query
`)
\`\`\`

## 5. Update Auth Form (components/auth-form.tsx)

### Fix User Creation Metadata
\`\`\`typescript
// OLD - wherever user metadata is set:
const { data, error } = await supabase.auth.signUp({
  email,
  password,
  options: {
    data: {
      first_name: name,  // Change this
    },
  },
})

// NEW:
const { data, error } = await supabase.auth.signUp({
  email,
  password,
  options: {
    data: {
      display_name: name,  // Change first_name to display_name
    },
  },
})
\`\`\`

## 6. Update Database Manager Interface

### Fix UserSettings Interface
\`\`\`typescript
// OLD (lib/database-manager.ts line 33-40):
export interface UserSettings {
  firstName: string  // Change this
  notificationsEnabled: boolean
  reminderTime: string
  theme: string
  voice: string
  voiceAgentId: string
}

// NEW:
export interface UserSettings {
  displayName: string  // Change firstName to displayName for consistency
  notificationsEnabled: boolean
  reminderTime: string
  theme: string
  voice: string
  voiceAgentId: string
}
\`\`\`

## 7. Update All References to firstName

Search and replace the following patterns across the codebase:

### In Components:
- `settings.firstName` → `settings.displayName`
- `userData.first_name` → `userData.display_name`
- `profile.first_name` → `profile.display_name`

### In Database Operations:
- `first_name` → `display_name` (in SQL queries and column references)
- `firstName` → `displayName` (in TypeScript interfaces and variables)

## 8. Add Database Transaction Support

### Create a new database function for atomic updates:

\`\`\`sql
-- Add this to your database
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
BEGIN
  -- Update profile
  IF p_display_name IS NOT NULL THEN
    UPDATE public.profiles 
    SET display_name = p_display_name, updated_at = NOW()
    WHERE id = p_user_id;
    
    result := result || jsonb_build_object('profile_updated', true);
  END IF;
  
  -- Update settings
  IF p_settings IS NOT NULL THEN
    INSERT INTO public.user_settings (
      user_id, 
      notifications_enabled, 
      reminder_time, 
      dark_mode, 
      voice, 
      voice_agent_id,
      updated_at
    ) VALUES (
      p_user_id,
      COALESCE((p_settings->>'notificationsEnabled')::boolean, true),
      COALESCE(p_settings->>'reminderTime', '09:00'),
      COALESCE((p_settings->>'darkMode')::boolean, false),
      COALESCE(p_settings->>'voice', 'Sage'),
      COALESCE(p_settings->>'voiceAgentId', 'sage-agent-id'),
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
  
  -- Update onboarding data
  IF p_onboarding_data IS NOT NULL THEN
    INSERT INTO public.onboarding_data (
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
$$;
\`\`\`

### Update DatabaseManager to use the transaction function:

\`\`\`typescript
// NEW method in DatabaseManager
static async updateUserSettingsAtomic(userId: string, userData: any): Promise<void> {
  console.log("[v0] updateUserSettingsAtomic called with:", userData)

  try {
    const { createClient } = await import("@/lib/supabase/client")
    const supabase = createClient()

    const { data, error } = await supabase.rpc('update_user_data', {
      p_user_id: userId,
      p_display_name: userData.display_name,
      p_settings: userData.settings ? {
        notificationsEnabled: userData.settings.notificationsEnabled,
        reminderTime: userData.settings.reminderTime,
        darkMode: userData.settings.darkMode,
        voice: userData.settings.voice,
        voiceAgentId: userData.settings.voiceAgentId,
      } : null,
      p_onboarding_data: userData.onboarding_data ? {
        goal: userData.onboarding_data.goal,
        timeAvailable: userData.onboarding_data.timeAvailable,
        experienceLevel: userData.onboarding_data.experienceLevel,
      } : null,
    })

    if (error) {
      console.error("[v0] Error in atomic update:", error)
      throw error
    }

    console.log("[v0] Successfully updated user data atomically:", data)
  } catch (error) {
    console.error("[v0] Error in updateUserSettingsAtomic:", error)
    throw error
  }
}
\`\`\`

## 9. Testing Checklist

After making these changes, test the following:

- [ ] User registration creates profile with correct display_name
- [ ] Settings updates work correctly
- [ ] Profile updates work correctly
- [ ] Data sync to Google Sheets works
- [ ] RLS policies allow proper access
- [ ] No data corruption occurs during updates
- [ ] All API endpoints return consistent data

## 10. Migration Verification

Run this query to verify the schema is consistent:

\`\`\`sql
SELECT * FROM public.verify_schema_consistency();
\`\`\`

This should show all tables with consistent primary keys and RLS policies.
