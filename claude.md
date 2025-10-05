# AIR - Daily Micro-Rituals

## Project Overview

AIR is a luxury-minimalist wellness application designed for high-performing individuals who seek daily micro-rituals for mental wellness. The app provides AI-powered guided meditation sessions, breathing exercises, and mindfulness practices tailored to each user's goals, experience level, and available time.

**Core Value Proposition:**
- Personalized daily check-in sessions
- Custom AI-generated meditation sessions with voice synthesis
- Streak tracking and progress monitoring
- Saved session library for favorite practices
- Conversational wellness agent for support

## Core Technologies

### Frontend Stack
- **Next.js 14.2.16** - React framework with App Router
- **React 18** - UI library
- **TypeScript 5** - Type safety
- **Tailwind CSS 4.1.9** - Utility-first styling with custom design tokens
- **shadcn/ui** - Component library (New York style, neutral base)
- **Radix UI** - Headless UI primitives

### Backend & Database
- **Supabase** - PostgreSQL database, authentication, and real-time features
- **Supabase SSR** - Server-side authentication with cookie management
- **n8n Workflows** - External automation and AI integration
- **ElevenLabs** - Voice synthesis API (via n8n)

### Additional Libraries
- **react-hook-form** + **zod** - Form validation
- **date-fns** - Date manipulation
- **lucide-react** - Icon library
- **sonner** - Toast notifications
- **next-themes** - Theme management
- **Vercel Analytics** - Usage tracking

## Application Architecture

### Directory Structure

\`\`\`
v0-air/
├── app/                      # Next.js App Router
│   ├── api/                  # API routes
│   │   ├── ai/voice/         # Voice generation endpoint
│   │   ├── auth/             # Authentication callbacks
│   │   ├── n8n/              # n8n webhook proxies
│   │   └── sync-*/           # Data synchronization endpoints
│   ├── auth/                 # Authentication pages
│   ├── home/                 # Main dashboard
│   ├── custom-session/       # Session generator
│   ├── onboarding/           # First-time user flow
│   ├── progress/             # Streak & stats view
│   ├── settings/             # User preferences
│   ├── layout.tsx            # Root layout with providers
│   ├── page.tsx              # Landing/auth page
│   └── globals.css           # Global styles & design tokens
├── components/               # React components
│   ├── ui/                   # shadcn/ui components
│   ├── auth-form.tsx         # Email/password authentication
│   ├── home-screen.tsx       # Main dashboard logic
│   ├── custom-session-screen.tsx  # Session creation
│   ├── onboarding-flow.tsx   # User setup wizard
│   ├── settings-screen.tsx   # Settings management
│   ├── global-audio-player.tsx    # Audio playback system
│   ├── conversational-agent.tsx   # Chat interface
│   └── streak-tracker.tsx    # Progress visualization
├── lib/                      # Utility libraries
│   ├── supabase/             # Supabase client setup
│   │   ├── client.ts         # Browser client
│   │   ├── server.ts         # Server client
│   │   └── middleware.ts     # Session refresh
│   ├── database-manager.ts   # Data persistence layer
│   ├── audio-manager.ts      # Audio file operations
│   ├── streak-manager.ts     # Streak calculation
│   ├── google-sheets.ts      # External sync
│   ├── notification-manager.ts    # Push notifications
│   └── voice-config.ts       # Voice options config
├── scripts/                  # Database migrations
├── types/                    # TypeScript definitions
├── middleware.ts             # Next.js middleware for auth
└── components.json           # shadcn/ui configuration
\`\`\`

### Authentication Flow

1. **Landing Page** ([app/page.tsx](app/page.tsx))
   - Displays AuthForm component
   - Handles email/password or magic link sign-in/sign-up

2. **Middleware** ([middleware.ts](middleware.ts))
   - Runs on every request (except static assets)
   - Refreshes Supabase session cookies
   - Ensures authenticated state consistency

3. **Protected Routes**
   - All routes except `/` and `/auth/*` require authentication
   - Redirects unauthenticated users to landing page

4. **User Profile Creation**
   - Automatic profile creation via database trigger
   - Initial data stored in `profiles`, `user_settings`, `user_progress` tables

## Key Features

### 1. Daily Check-In System

**Flow:**
- User clicks Play button on home screen
- Fetches personalized audio session from `/api/ai/voice`
- API sends user context to n8n workflow (goals, experience, time preference)
- n8n generates meditation script and synthesizes voice via ElevenLabs
- Returns base64-encoded audio
- Plays through global audio player
- On completion, marks check-in complete and updates streak

**Components:**
- [components/home-screen.tsx](components/home-screen.tsx) - Main interface
- [lib/streak-manager.ts](lib/streak-manager.ts) - Streak logic
- [components/global-audio-player.tsx](components/global-audio-player.tsx) - Playback

### 2. Custom Session Generator

**Features:**
- Text prompt input for session description
- Technique selection (Visualization, Mindfulness, Body Scan, etc.)
- Voice selection (Marcus, Sarah, Lucie)
- Background music options (Forest, Ocean, Rain, Silence)
- Guidance type (Narrative, Minimal, Subtle Cues)
- Duration slider (1-60 minutes)

**Flow:**
1. User configures session parameters
2. Generates AI script based on preferences
3. Creates audio with selected voice
4. Option to save to library
5. Playback with global player

**Component:** [components/custom-session-screen.tsx](components/custom-session-screen.tsx)

### 3. Streak Tracking & Progress

**Metrics:**
- Current daily streak
- Longest streak achieved
- Total sessions completed
- Total check-ins
- Total minutes practiced
- Weekly completion calendar

**Data Source:**
- Stored in Supabase `user_progress` table
- Real-time sync with n8n `/api/n8n/progress` endpoint
- Displayed on home screen and dedicated progress page

**Components:**
- [components/streak-tracker.tsx](components/streak-tracker.tsx)
- [lib/streak-manager.ts](lib/streak-manager.ts)

### 4. Saved Audio Library

**Features:**
- Save generated sessions with metadata
- Browse saved sessions by creation date
- Play directly from library
- Delete unwanted sessions
- Auto-save daily check-ins option

**Storage:**
- Audio stored as base64 in `saved_audio_files` table
- Includes title, duration, prompt, voice used
- User-scoped access via RLS policies

**Component:** [components/saved-sessions-tab.tsx](components/saved-sessions-tab.tsx)

### 5. Conversational Wellness Agent

**Capabilities:**
- Text or voice input via Web Speech API
- Contextual responses about wellness
- Session recommendations
- Breathing exercise guidance
- Mental health support

**Implementation:**
- Simulated responses (can be connected to AI API)
- Voice recognition with `webkitSpeechRecognition`
- Floating chat toggle button

**Component:** [components/conversational-agent.tsx](components/conversational-agent.tsx)

## Database Schema

### Core Tables (Supabase PostgreSQL)

#### `profiles`
\`\`\`sql
id UUID PRIMARY KEY (references auth.users)
display_name TEXT
created_at TIMESTAMP
updated_at TIMESTAMP
\`\`\`

#### `user_settings`
\`\`\`sql
user_id UUID PRIMARY KEY (references auth.users)
notifications_enabled BOOLEAN DEFAULT false
reminder_time TEXT DEFAULT '09:00'
dark_mode BOOLEAN DEFAULT false
voice TEXT DEFAULT 'Marcus'
voice_agent_id TEXT DEFAULT 'a1TnjruAs5jTzdrjL8Vd'
created_at TIMESTAMP
updated_at TIMESTAMP
\`\`\`

#### `onboarding_data`
\`\`\`sql
id UUID PRIMARY KEY
user_id UUID REFERENCES auth.users
goal TEXT
time_available TEXT (numeric value as string, e.g., "3")
experience_level TEXT
created_at TIMESTAMP
updated_at TIMESTAMP
\`\`\`

#### `user_progress`
\`\`\`sql
user_id UUID PRIMARY KEY (references auth.users)
current_streak INTEGER DEFAULT 0
longest_streak INTEGER DEFAULT 0
total_sessions INTEGER DEFAULT 0
total_checkins INTEGER DEFAULT 0
total_minutes INTEGER DEFAULT 0
last_completed_date TEXT (YYYY-MM-DD format)
created_at TIMESTAMP
updated_at TIMESTAMP
\`\`\`

#### `saved_sessions`
\`\`\`sql
id UUID PRIMARY KEY
user_id UUID REFERENCES auth.users
title TEXT
duration TEXT
prompt TEXT
techniques TEXT[]
voice TEXT
background_music TEXT
guidance_type TEXT
session_duration INTEGER
created_at TIMESTAMP
\`\`\`

#### `saved_audio_files`
\`\`\`sql
id UUID PRIMARY KEY
user_id UUID REFERENCES auth.users
title TEXT
audio_data_base64 TEXT (large base64 string)
audio_duration INTEGER (seconds)
prompt TEXT
voice_used TEXT
created_at TIMESTAMP
updated_at TIMESTAMP
\`\`\`

#### `weekly_progress`
\`\`\`sql
id UUID PRIMARY KEY
user_id UUID REFERENCES auth.users
date TEXT (YYYY-MM-DD)
completed BOOLEAN
created_at TIMESTAMP
\`\`\`

### Row-Level Security (RLS)

All tables use the pattern:
\`\`\`sql
auth.uid() = user_id
\`\`\`

This ensures users can only access their own data.

## API Routes

### `/api/ai/voice` (POST)

**Purpose:** Generate personalized meditation audio

**Request Body:**
\`\`\`typescript
{
  transcript: string          // User input or default prompt
  userEmail: string           // User identifier
  firstName: string           // Personalization
  goals: string               // Onboarding goal
  experience: string          // Experience level
  duration: string            // Session length in minutes
  agentVoice: string          // Voice name (Marcus, Sarah, Lucie)
  voiceAgent: string          // ElevenLabs agent ID
}
\`\`\`

**Flow:**
1. Validates authentication
2. Constructs payload with user context
3. Sends to n8n webhook: `https://pinfire.app.n8n.cloud/webhook/e3f9e755-80c4-4bc5-9466-7dae715b4051`
4. n8n generates meditation script (likely using OpenAI)
5. n8n synthesizes audio via ElevenLabs with selected voice
6. Returns base64-encoded MP3

**Response:**
\`\`\`typescript
{
  responseText: string
  responseAudioBase64: string
  responseType: string
  metadata?: any
}
\`\`\`

### `/api/n8n/progress` (GET)

**Purpose:** Fetch user progress/streak data

**Query Params:**
- `user_id`: UUID of authenticated user

**Returns:**
\`\`\`typescript
{
  progress: [{
    user_id: string
    current_streak: number
    longest_streak: number
    total_sessions: number
    total_checkins: number
    total_minutes: number
    last_completed_date: string
  }]
}
\`\`\`

### `/api/n8n/*` (Various)

Additional n8n proxy endpoints for:
- User data synchronization
- Analytics tracking
- Session completion webhooks
- Google Sheets integration

## Component Architecture

### Global Providers

#### AudioPlayerProvider

**Location:** [components/global-audio-player.tsx](components/global-audio-player.tsx)

**Purpose:**
- Centralized audio playback management
- Queue system for multiple tracks
- Persistent player UI across pages

**Context API:**
\`\`\`typescript
{
  playTrack: (track, onComplete?) => void
  addToQueue: (track, onComplete?) => void
  playDirectly: (track, onComplete?) => void
  pauseTrack: () => void
  resumeTrack: () => void
  stopTrack: () => void
  skipToNext: () => void
  clearQueue: () => void
  isPlaying: boolean
  currentTrack: SavedAudioFile | null
  currentTime: number
  duration: number
  progress: number
  queueLength: number
}
\`\`\`

**Features:**
- Base64 to Blob conversion for audio playback
- Automatic queue progression
- Completion callbacks for streak tracking
- Fixed position player UI (bottom of screen)
- Time formatting and progress tracking

**Usage Pattern:**
\`\`\`typescript
const { playDirectly, isPlaying, duration } = useAudioPlayer()

playDirectly(audioTrack, () => {
  // Called when audio completes
  completeCheckIn(duration)
})
\`\`\`

### Main Screens

#### HomeScreen
- Welcome message with time-based greeting
- Large play/pause button for daily check-in
- Audio loading state
- Save to library button
- Streak counter (bottom left)
- "For You" button for custom sessions (bottom center)
- Settings and progress icons (top right)
- Chat toggle for conversational agent

#### CustomSessionScreen
- Tabbed interface: "Create New" vs "Saved Sessions"
- Session configuration form
- Real-time audio generation
- Session preview and playback
- Save to library functionality

#### OnboardingFlow
- 3-step wizard
- Goal selection
- Time availability
- Experience level
- Saves to `onboarding_data` table

#### SettingsScreen
- Display name editing
- Email (read-only)
- Notification preferences
- Reminder time picker
- Voice preference selection
- Onboarding data editing (expandable)
- Account deletion
- Sign out

### UI Component Library

**shadcn/ui components** (New York style):
- Button, Input, Label, Textarea
- Card, Dialog, Popover, Tooltip
- RadioGroup, Switch, Progress
- ScrollArea, Toast, Toaster
- And more...

**Configuration:** [components.json](components.json)
- Style: `new-york`
- Base color: `neutral`
- CSS variables: enabled
- Icon library: `lucide-react`

## Design System

### Color Palette

**CSS Variables** ([app/globals.css](app/globals.css)):

Light mode:
\`\`\`css
--background: oklch(1 0 0)           /* Pure white */
--foreground: oklch(0.145 0 0)       /* Near black */
--primary: oklch(0.205 0 0)          /* Dark gray */
--muted: oklch(0.97 0 0)             /* Light gray */
--color-sage: #7a9b7a                /* Brand green */
--color-sage-hover: #6b8a6b          /* Brand green hover */
\`\`\`

Dark mode:
\`\`\`css
--background: oklch(0.145 0 0)       /* Dark background */
--foreground: oklch(0.985 0 0)       /* Light text */
--primary: oklch(0.985 0 0)          /* Light primary */
--muted: oklch(0.269 0 0)            /* Dark muted */
\`\`\`

### Typography

**Font:** Inter (variable font)
- Light weight (200-300) for headings
- Regular weight (400) for body text
- Custom classes:
  - `.luxury-heading` - Large, light headings
  - `.luxury-text` - Body text with refined spacing

### Brand Aesthetic

**Luxury Minimalism:**
- Generous white space
- Subtle shadows
- Smooth transitions
- Muted color palette
- Focus on content clarity
- Restrained use of color (sage green accent)
- Rounded corners (0.625rem radius)

## State Management

### Client-Side State

1. **React Context:**
   - AudioPlayerProvider (global audio state)

2. **Component State:**
   - Form inputs (useState)
   - Loading states
   - UI toggles

3. **localStorage Fallback:**
   - Used when Supabase unavailable
   - Legacy support for pre-auth usage

### Server-Side State

1. **Supabase Database:**
   - Source of truth for user data
   - Real-time subscriptions available (not currently used)

2. **Session Management:**
   - Supabase auth cookies
   - Refreshed via middleware on each request

### Data Sync Pattern

\`\`\`typescript
// Read pattern
const userData = await DatabaseManager.getUserData(userId)

// Write pattern
await DatabaseManager.updateUserSettings(userId, {
  display_name: "New Name",
  settings: { voice: "Sarah" },
  onboarding_data: { goal: "Focus" }
})
\`\`\`

**DatabaseManager** ([lib/database-manager.ts](lib/database-manager.ts)):
- Abstraction layer over Supabase
- Handles auth checks
- Graceful fallback to localStorage
- Atomic update functions available

## Voice Integration

### Available Voices

Configured in [lib/voice-config.ts](lib/voice-config.ts):

\`\`\`typescript
[
  {
    name: "Marcus",
    description: "Rich, grounding tones",
    agentId: "a1TnjruAs5jTzdrjL8Vd"
  },
  {
    name: "Sarah",
    description: "A gentle, soothing voice",
    agentId: "zA6D7RyKdc2EClouEMkP"
  },
  {
    name: "Lucie",
    description: "Nurturing and comforting",
    agentId: "gt7R9unMYqdQYtFbuUW5"
  }
]
\`\`\`

**Default:** Marcus

### Voice Generation Flow

1. User triggers session generation
2. Frontend sends request to `/api/ai/voice`
3. API constructs context with user preferences + voice selection
4. n8n workflow receives payload
5. AI generates meditation script (personalized)
6. ElevenLabs synthesizes audio with selected voice agent
7. Audio returned as base64 MP3
8. Frontend converts to Blob and plays via Audio API

## External Integrations

### n8n Automation Platform

**Webhook URL:** `https://pinfire.app.n8n.cloud/webhook/e3f9e755-80c4-4bc5-9466-7dae715b4051`

**Purpose:**
- AI meditation script generation
- Voice synthesis orchestration
- External data sync (Google Sheets)
- Analytics event tracking

**Benefits:**
- No-code workflow automation
- Easy integration updates
- Decoupled AI logic from frontend
- Cost-effective scaling

### ElevenLabs Voice AI

**Integration:** Via n8n workflow

**Features:**
- High-quality voice synthesis
- Multiple voice agents
- Emotional tone control
- Fast generation (<10s for 3-5 min audio)

### Google Sheets Sync

**Purpose:** User data backup and analytics

**Manager:** [lib/google-sheets.ts](lib/google-sheets.ts)

**Synced Data:**
- User ID, email, name
- Onboarding preferences
- Streak data
- Session counts
- Last activity

**API Endpoints:**
- `/api/sync-to-sheets`
- `/api/sync-user-data`
- `/api/sync-all-users`
- `/api/sync-progress`

## Development Notes

### Important Patterns

1. **Always Check Auth:**
   \`\`\`typescript
   const { data: { user } } = await supabase.auth.getUser()
   if (!user) {
     router.push("/")
     return
   }
   \`\`\`

2. **Use DatabaseManager:**
   \`\`\`typescript
   // Do this
   await DatabaseManager.getUserData(userId)

   // Not this
   await supabase.from("profiles").select("*")
   \`\`\`

3. **Audio Playback:**
   \`\`\`typescript
   // Use global player
   const { playDirectly } = useAudioPlayer()

   // Not local Audio elements
   \`\`\`

4. **Date Handling:**
   \`\`\`typescript
   // Always use YYYY-MM-DD format
   const today = getLocalDateString() // "2025-10-05"
   \`\`\`

5. **Error Handling:**
   - Always wrap Supabase calls in try/catch
   - Provide user feedback via toast notifications
   - Log errors with `[v0]` prefix for debugging

### Environment Variables Required

\`\`\`env
NEXT_PUBLIC_SUPABASE_URL=<your-supabase-project-url>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-supabase-anon-key>
\`\`\`

Optional:
\`\`\`env
GOOGLE_SHEETS_SPREADSHEET_ID=<spreadsheet-id>
GOOGLE_SHEETS_API_KEY=<api-key>
\`\`\`

### Build Configuration

**next.config.mjs:**
- ESLint: Ignored during builds
- TypeScript: Errors ignored during builds
- Images: Unoptimized (for static export compatibility)

**Why:** Rapid iteration during v0.app development

### Database Migrations

**Location:** [scripts/](scripts/)

**Key Files:**
- `000_create_fresh_database.sql` - Complete schema
- `README.md` - Deployment instructions

**Important:**
- Use RLS policies on all tables
- Foreign keys reference `auth.users(id)`
- Timestamps use automatic triggers

### PWA Support

**Manifest:** [public/manifest.json](public/manifest.json)

**Features:**
- Installable on mobile devices
- Standalone display mode
- Portrait orientation locked
- Custom app icons

### Performance Considerations

1. **Audio Storage:**
   - Base64 encoding increases size by ~33%
   - Consider blob storage for production scale
   - Current limit: ~10MB per audio file

2. **Data Fetching:**
   - No React Query/SWR currently
   - Manual refresh on visibility change
   - Could benefit from optimistic updates

3. **Bundle Size:**
   - Large Radix UI component library
   - Consider dynamic imports for heavy components

## Core User Flows

### First-Time User

1. Lands on `/` (auth page)
2. Signs up with email + password or magic link
3. Redirected to `/onboarding`
4. Completes 3-step wizard
5. Redirected to `/home`
6. Sees welcome message and play button
7. Clicks play → generates first daily check-in
8. Audio plays → completes → streak starts

### Returning User

1. Lands on `/` (auth page)
2. Signs in
3. Redirected to `/home`
4. Sees current streak and completion status
5. If already completed today: See checkmark, can generate custom session
6. If not completed: Can play daily check-in

### Custom Session Creation

1. Click "For You" button from home
2. Or navigate to `/custom-session`
3. Enter prompt or select techniques
4. Choose voice, background, duration
5. Click "Generate Session"
6. Preview and play
7. Option to save to library

### Managing Settings

1. Click settings icon (top right)
2. Update display name
3. Change voice preference
4. Toggle notifications
5. Expand and edit onboarding preferences
6. Save changes → syncs to Supabase

## Testing Strategy

**Current State:**
- No automated tests
- Manual testing during development

**Recommendations:**
- Unit tests for streak calculation logic
- Integration tests for API routes
- E2E tests for critical flows (sign-up, check-in)
- Audio playback testing across browsers

## Deployment

**Platform:** Vercel

**Repository:** GitHub (`v0-air`)

**Automatic Deployment:**
- Push to `main` → deploys to production
- Preview deployments for PRs

**Build Command:** `next build`

**Environment:**
- Supabase environment variables set in Vercel dashboard
- No secrets in codebase

## Future Enhancements

**Potential Features:**
1. Social sharing of streaks
2. Community challenges
3. Session categories and tags
4. Advanced analytics dashboard
5. Offline mode with service worker
6. Apple Health / Google Fit integration
7. Premium subscription tier
8. Multi-language support
9. Customizable session templates
10. Breathing exercise animations

**Technical Improvements:**
1. Add automated testing
2. Implement React Query for data fetching
3. Add error boundary components
4. Optimize bundle size
5. Implement proper audio streaming
6. Add TypeScript strict mode
7. Implement rate limiting on API routes
8. Add comprehensive logging/monitoring
9. Optimize database queries with indexes
10. Implement caching strategy

## Additional Resources

- **Supabase Dashboard:** Access database, auth, storage
- **n8n Workflows:** Automation logic and AI integration
- **ElevenLabs:** Voice synthesis management
- **Vercel Dashboard:** Deployment logs and analytics
- **v0.app:** Original design and iteration platform

---

**Last Updated:** 2025-10-05

**Project Status:** Active development

**Primary Developer:** AI-assisted via v0.app
