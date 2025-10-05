# Localhost Development Setup

## The Issue
The login button isn't working on localhost because the required environment variables are missing.

## Solution
Create a `.env.local` file in the root directory with the following content:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url_here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key_here

# Development redirect URL for localhost
NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL=http://localhost:3000/auth/callback

# Optional: Google Sheets integration
# GOOGLE_SHEETS_SPREADSHEET_ID=your_spreadsheet_id_here
# GOOGLE_SHEETS_API_KEY=your_api_key_here
```

## Steps to Fix

1. **Create the environment file:**
   ```bash
   touch .env.local
   ```

2. **Add your Supabase credentials:**
   - Get your Supabase project URL and anon key from your Supabase dashboard
   - Replace `your_supabase_project_url_here` with your actual Supabase URL
   - Replace `your_supabase_anon_key_here` with your actual anon key

3. **Restart your development server:**
   ```bash
   npm run dev
   # or
   yarn dev
   # or
   pnpm dev
   ```

## Why This Happens
- The live version works because environment variables are set in production
- Localhost needs these variables to be defined locally
- The code specifically looks for `NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL` for localhost development

## Supabase Configuration
Make sure your Supabase project has the correct redirect URLs configured:
- **Site URL:** `http://localhost:3000`
- **Redirect URLs:** `http://localhost:3000/auth/callback`

You can find these settings in your Supabase dashboard under Authentication > URL Configuration.
