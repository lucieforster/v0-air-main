# Database Setup

## Fresh Database Deployment

This directory contains a single, consolidated SQL script for setting up the database from scratch.

### Files

- `000_create_fresh_database.sql` - Complete database setup script
- `011_update_code_for_schema_consistency.md` - Code update guide

### Deployment Steps

1. **Run the database script**:
   \`\`\`sql
   -- Execute this in your Supabase SQL editor
   \i scripts/000_create_fresh_database.sql
   \`\`\`

2. **Update your application code** following the guide in `011_update_code_for_schema_consistency.md`

3. **Verify the setup**:
   \`\`\`sql
   -- Run this to verify everything is set up correctly
   SELECT * FROM public.verify_schema_consistency();
   \`\`\`

### What This Script Creates

✅ **Consistent Schema**:
- `profiles` table with `display_name` (not `first_name`)
- `user_settings` with `user_id` as primary key
- `user_progress` with `user_id` as primary key
- `onboarding_data` with separate `id` and `user_id` foreign key
- `saved_sessions` with separate `id` and `user_id` foreign key
- `saved_audio_files` with separate `id` and `user_id` foreign key
- `weekly_progress` for detailed tracking

✅ **Standardized RLS Policies**:
- All policies use `auth.uid() = user_id` pattern
- Consistent across all tables

✅ **Performance Optimizations**:
- Proper indexes on foreign keys
- Indexes on commonly queried columns
- Data validation constraints

✅ **Utility Functions**:
- `update_user_data()` for atomic updates
- `verify_schema_consistency()` for monitoring
- Automatic user creation triggers

### Key Benefits

- **No Migration Complexity**: Single script, no version conflicts
- **Data Integrity**: Proper constraints and validation
- **Consistent Authentication**: Standardized RLS policies
- **Atomic Operations**: Transaction-safe updates
- **Performance**: Optimized indexes and queries

### Schema Summary

| Table | Primary Key | Foreign Key | RLS Pattern |
|-------|-------------|-------------|-------------|
| `profiles` | `id` | - | `auth.uid() = id` |
| `user_settings` | `user_id` | `auth.users(id)` | `auth.uid() = user_id` |
| `user_progress` | `user_id` | `auth.users(id)` | `auth.uid() = user_id` |
| `onboarding_data` | `id` | `user_id → auth.users(id)` | `auth.uid() = user_id` |
| `saved_sessions` | `id` | `user_id → auth.users(id)` | `auth.uid() = user_id` |
| `saved_audio_files` | `id` | `user_id → auth.users(id)` | `auth.uid() = user_id` |
| `weekly_progress` | `id` | `user_id → auth.users(id)` | `auth.uid() = user_id` |

This schema eliminates all the inconsistencies that could cause data corruption and provides a solid foundation for your application.
