# Job Match Scorer

An AI-powered job board platform that matches candidates with job postings using intelligent analysis. Built with React, TypeScript, Supabase, and Groq AI.

## Features

- **Role-Based Access Control**: Separate dashboards for employers and candidates
- **AI-Powered Candidate Matching**: Intelligent scoring system using Groq's Llama 3.3 70B model
- **Real-Time Applications**: Job posting, application management, and status tracking
- **Secure Authentication**: Supabase Auth with Row Level Security (RLS)
- **Responsive Design**: Modern UI built with Tailwind CSS

---

## Setup Instructions

### Prerequisites

- Node.js 18+ and npm
- Supabase account (free tier)
- Groq API key (free at https://console.groq.com)

### Installation Steps

1. **Clone and Install Dependencies**

```bash
cd job-match-scorer
npm install
```

2. **Configure Supabase**

Create a Supabase project at https://supabase.com

- Copy your project URL and anon key
- Create `.env` file:

```bash
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

3. **Set Up Database**

In Supabase SQL Editor, run these files in order:

```bash
# 1. Create schema and RLS policies
supabase-schema.sql

# 2. Create test accounts and seed data
seed-data.sql
```

4. **Configure AI Integration**

Get a free Groq API key from https://console.groq.com

Add the key to your `.env` file:

```bash
GROQ_API_KEY=your_groq_api_key_here
```

5. **Start the Application**

```bash
# Terminal 1: Start proxy server
node proxy-server.cjs

# Terminal 2: Start frontend
npm run dev
```

Access the app at: http://localhost:5173

---

## Test Account Credentials

### Employer Account
- **Email**: `employer@test.com`
- **Password**: `password123`
- **Capabilities**: Create jobs, view applications, analyze candidates with AI

### Candidate Accounts

**Candidate 1:**
- **Email**: `candidate1@test.com`
- **Password**: `password123`
- **Profile**: Emily Rodriguez (Full-stack, 5 years experience)

**Candidate 2:**
- **Email**: `candidate2@test.com`
- **Password**: `password123`
- **Profile**: James Wilson (Backend engineer, 7 years experience)

**Candidate 3:**
- **Email**: `candidate3@test.com`
- **Password**: `password123`
- **Profile**: Sarah Chen (Frontend specialist, 3 years experience)

---

## Architecture Overview

### Technology Stack

**Frontend:**
- React 18 with TypeScript
- Vite for build tooling
- React Router v6 for navigation
- Tailwind CSS for styling
- React Context API for state management

**Backend:**
- Supabase (PostgreSQL + Auth + Realtime)
- Row Level Security (RLS) for data isolation
- Node.js Express proxy server for AI API calls

**AI Integration:**
- Groq API (Llama 3.3 70B model)
- Custom prompt engineering for candidate analysis

### Authentication Flow

```
1. User Registration/Login
   ↓
2. Supabase Auth validates credentials
   ↓
3. User profile created/fetched from 'profiles' table
   ↓
4. Role determined (employer/candidate)
   ↓
5. AuthContext provides user state to app
   ↓
6. ProtectedRoute guards role-specific pages
   ↓
7. RLS policies enforce data access rules
```

**Key Components:**

1. **AuthContext** (`src/contexts/AuthContext.tsx`)
   - Manages authentication state
   - Provides `signUp`, `signIn`, `signOut` methods
   - Fetches and stores user profile with role
   - Exposes `isEmployer` and `isCandidate` flags

2. **ProtectedRoute** (`src/App.tsx`)
   - Wraps role-specific routes
   - Redirects unauthorized users
   - Example: Employer dashboard only accessible by employers

3. **Session Management**
   - Supabase handles JWT tokens automatically
   - Persistent sessions across page refreshes
   - Automatic token refresh

### Application Flow

**Employer Workflow:**
```
Login → Dashboard → Create Job → View Applications → Analyze with AI → Update Status
```

**Candidate Workflow:**
```
Login → Browse Jobs → View Details → Submit Application → Track Status
```

---

## Database Schema

### Tables Overview

#### 1. **profiles** (User Profiles)
Stores extended user information for both employers and candidates.

```sql
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('employer', 'candidate')),
  bio TEXT,
  skills TEXT[],
  location TEXT,
  phone TEXT,
  company_name TEXT,
  experience_years INTEGER,
  resume_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Key Fields:**
- `id`: Links to Supabase Auth user
- `role`: Determines user type and permissions
- `skills`: Array of candidate skills
- `company_name`: For employers only
- `experience_years`: For candidates only

#### 2. **jobs** (Job Postings)
Stores job listings created by employers.

```sql
CREATE TABLE jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employer_id UUID NOT NULL REFERENCES profiles(id),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  requirements TEXT NOT NULL,
  location TEXT NOT NULL,
  salary_range TEXT,
  job_type TEXT NOT NULL CHECK (job_type IN ('full-time', 'part-time', 'contract', 'remote')),
  experience_required TEXT,
  skills_required TEXT[],
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Indexes:**
- `employer_id`: Fast lookup of jobs by employer
- `status`: Filter open/closed positions

#### 3. **applications** (Job Applications)
Links candidates to jobs with application details.

```sql
CREATE TABLE applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  candidate_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  cover_letter TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'accepted', 'rejected')),
  applied_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(job_id, candidate_id)
);
```

**Constraints:**
- Unique combination of `job_id` and `candidate_id` (prevent duplicate applications)
- Cascade delete (applications removed when job/candidate deleted)

#### 4. **ai_scores** (AI Analysis Results)
Stores AI-generated candidate assessments.

```sql
CREATE TABLE ai_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID UNIQUE NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  overall_score INTEGER NOT NULL CHECK (overall_score >= 0 AND overall_score <= 100),
  strengths TEXT[] NOT NULL,
  concerns TEXT[],
  explanation TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Key Features:**
- One-to-one relationship with applications
- Score validation (0-100 range)
- Structured feedback (strengths, concerns, explanation)

### Entity Relationships

```
auth.users (Supabase Auth)
    ↓ (1:1)
profiles (role: employer/candidate)
    ↓
    ├─→ jobs (if employer)
    │      ↓ (1:N)
    └─→ applications (if candidate)
           ↓ (1:1)
        ai_scores
```

---

## AI Integration

### Architecture

The AI integration uses a **proxy server pattern** to solve CORS limitations and manage API keys securely.

**Flow:**
```
Frontend → Proxy Server (localhost:3001) → Groq API → LLM Response → Frontend
```

### Proxy Server (`proxy-server.cjs`)

**Purpose:**
- Bypass CORS restrictions (browser security)
- Keep API keys server-side (not exposed to client)
- Handle API errors gracefully

**Implementation:**
```javascript
// Receives analysis request from frontend
app.post('/api/analyze', async (req, res) => {
  const { prompt } = req.body;
  
  // Forward to Groq API
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: 'Expert hiring manager prompt' },
        { role: 'user', content: prompt }
      ],
    }),
  });
  
  // Return structured JSON result
  return res.json(result);
});
```

### Prompt Engineering

**Design Philosophy:**
- Objective, data-driven analysis
- Specific matching criteria
- Actionable feedback
- Consistent JSON output format

**Prompt Structure:**

```
System Role:
"You are an expert hiring manager analyzing candidate fit objectively."

Context Provided:
1. Job Details: title, description, requirements, skills, location, experience
2. Candidate Details: name, bio, skills, experience, location

Output Format (Enforced):
{
  "overall_score": 0-100,
  "strengths": ["specific match 1", "specific match 2", "specific match 3"],
  "concerns": ["gap 1", "gap 2"],
  "explanation": "2-3 sentence summary"
}

Guidelines:
- Be objective and specific
- Base score on actual requirement matches
- Identify concrete strengths and gaps
- Provide actionable insights
```

**Example Prompt Snippet:**
```
JOB DETAILS:
Title: Senior Full-Stack Developer
Requirements: 5+ years React, Node.js, TypeScript
Skills Required: JavaScript, React, Node.js, PostgreSQL

CANDIDATE DETAILS:
Name: Emily Rodriguez
Skills: JavaScript, React, Node.js, TypeScript, PostgreSQL, AWS
Experience: 5 years

Analyze this candidate's fit...
```

### AI Service Layer (`src/lib/aiService.ts`)

**Function:**
```typescript
export async function analyzeCandidate(
  candidate: Profile,
  job: Job
): Promise<AIAnalysisResult> {
  const prompt = buildPrompt(candidate, job);
  
  const response = await fetch('http://localhost:3001/api/analyze', {
    method: 'POST',
    body: JSON.stringify({ prompt }),
  });
  
  return response.json(); // { overall_score, strengths, concerns, explanation }
}
```

**Error Handling:**
- Network failures (proxy not running)
- API errors (invalid key, rate limits)
- JSON parsing errors (malformed response)
- User-friendly error messages

### UI Integration

**ViewApplications Component:**
```typescript
const handleAnalyzeCandidate = async (application) => {
  setAnalyzingId(application.id);
  
  // Call AI service
  const aiResult = await analyzeCandidate(application.candidate, job);
  
  // Store in database
  await supabase.from('ai_scores').upsert({
    application_id: application.id,
    overall_score: aiResult.overall_score,
    strengths: aiResult.strengths,
    concerns: aiResult.concerns,
    explanation: aiResult.explanation,
  });
  
  // Refresh UI
  await fetchApplications();
};
```

**Display Features:**
- Large score badge (0-100) with color coding
- Green badges for strengths
- Yellow badges for concerns
- Detailed explanation section
- Re-analyze capability (updates existing score)

---

## Security Considerations

### Row Level Security (RLS)

Supabase RLS provides database-level authorization. Every query is automatically filtered based on the authenticated user.

#### Profiles Table Policies

**Read Policy:**
```sql
CREATE POLICY "Users can view all profiles"
  ON profiles FOR SELECT
  USING (true);
```
- Allows candidates to see employer names
- Allows employers to see candidate profiles when reviewing applications

**Update Policy:**
```sql
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);
```
- Users can only modify their own profile
- Prevents impersonation or data tampering

#### Jobs Table Policies

**Read Policy:**
```sql
CREATE POLICY "Anyone can view open jobs"
  ON jobs FOR SELECT
  USING (status = 'open');
```
- Public read access for job browsing
- Closed jobs are hidden

**Create Policy:**
```sql
CREATE POLICY "Only employers can create jobs"
  ON jobs FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'employer'
    )
  );
```
- Role verification at database level
- Cannot be bypassed by manipulating frontend

**Update/Delete Policies:**
```sql
CREATE POLICY "Employers can update own jobs"
  ON jobs FOR UPDATE
  USING (employer_id = auth.uid());

CREATE POLICY "Employers can delete own jobs"
  ON jobs FOR DELETE
  USING (employer_id = auth.uid());
```
- Employers manage only their own postings
- Prevents cross-employer data manipulation

#### Applications Table Policies

**Read Policy:**
```sql
CREATE POLICY "Employers see applications to their jobs"
  ON applications FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM jobs
      WHERE jobs.id = job_id
        AND jobs.employer_id = auth.uid()
    )
  );

CREATE POLICY "Candidates see their own applications"
  ON applications FOR SELECT
  USING (candidate_id = auth.uid());
```
- Data isolation: users see only relevant applications
- Employers: applications to their jobs only
- Candidates: their own applications only

**Create Policy:**
```sql
CREATE POLICY "Only candidates can apply"
  ON applications FOR INSERT
  WITH CHECK (
    candidate_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'candidate'
    )
  );
```
- Prevents employer accounts from submitting applications
- Users can only apply as themselves

**Update Policy:**
```sql
CREATE POLICY "Employers can update application status"
  ON applications FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM jobs
      WHERE jobs.id = job_id
        AND jobs.employer_id = auth.uid()
    )
  );
```
- Allows status updates (pending → reviewed → accepted/rejected)
- Only by the employer who owns the job

#### AI Scores Table Policies

**Read Policy:**
```sql
CREATE POLICY "Employers can view AI scores for their jobs"
  ON ai_scores FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM applications
      JOIN jobs ON jobs.id = applications.job_id
      WHERE applications.id = application_id
        AND jobs.employer_id = auth.uid()
    )
  );
```
- AI scores visible only to relevant employers
- Prevents data leakage across companies

**Create/Update Policies:**
```sql
CREATE POLICY "Employers can manage AI scores"
  ON ai_scores FOR INSERT
  WITH CHECK (...); -- Similar employer verification

CREATE POLICY "Employers can update AI scores"
  ON ai_scores FOR UPDATE
  USING (...); -- Similar employer verification
```
- Only employers can trigger AI analysis
- Scores tied to their job postings only

### Additional Security Measures

**1. Environment Variables**
- API keys never committed to code
- `.env` file in `.gitignore`
- Separate keys for dev/production

**2. API Key Protection**
- Groq API key stored in proxy server only
- Never exposed to browser
- Server-side validation

**3. Input Validation**
- TypeScript type checking
- Supabase schema constraints (CHECK clauses)
- Required field validation in UI

**4. Authentication**
- Supabase Auth handles:
  - Password hashing (bcrypt)
  - JWT token generation
  - Session management
  - CSRF protection

**5. SQL Injection Prevention**
- Supabase uses prepared statements
- Parameterized queries via TypeScript client
- No raw SQL from user input

**6. XSS Prevention**
- React automatically escapes JSX output
- No dangerouslySetInnerHTML usage
- Content Security Policy headers

---

## Project Structure

```
job-match-scorer/
├── src/
│   ├── components/        # Reusable UI components
│   ├── contexts/
│   │   └── AuthContext.tsx   # Authentication state management
│   ├── lib/
│   │   ├── supabase.ts       # Supabase client & types
│   │   └── aiService.ts      # AI integration logic
│   ├── pages/
│   │   ├── Login.tsx         # Auth page
│   │   ├── EmployerDashboard.tsx
│   │   ├── CandidateDashboard.tsx
│   │   ├── ViewApplications.tsx   # AI analysis interface
│   │   └── ...               # Other pages
│   ├── App.tsx               # Routes & ProtectedRoute
│   └── main.tsx              # App entry point
├── proxy-server.cjs          # Node.js Express server for AI API
├── supabase-schema.sql       # Database schema & RLS policies
├── seed-data.sql             # Test data
├── .env                      # Environment variables (not committed)
└── README.md                 # This file
```

---

## Development Workflow

### Running the Application

**Development Mode:**
```bash
# Terminal 1: Proxy server
node proxy-server.cjs

# Terminal 2: Frontend dev server
npm run dev
```

**Production Build:**
```bash
npm run build
npm run preview
```

### Database Migrations

When modifying the schema:
1. Update `supabase-schema.sql`
2. Test in Supabase SQL Editor
3. Apply to production carefully (downtime considerations)

### Common Tasks

**Adding a New User Role:**
1. Update `role` CHECK constraint in `profiles` table
2. Add RLS policies for the new role
3. Update TypeScript types in `src/lib/supabase.ts`
4. Create role-specific dashboard component

**Modifying AI Prompt:**
1. Edit `buildPrompt()` in `src/lib/aiService.ts`
2. Test with various candidate/job combinations
3. Validate JSON output format consistency

---

## Troubleshooting

### Common Issues

**1. "Proxy server not running" error**
```bash
# Solution: Start the proxy server
node proxy-server.cjs
```

**2. "Groq API key not configured" error**
- Add `GROQ_API_KEY=your_key_here` to your `.env` file
- Restart proxy server: `node proxy-server.cjs`

**3. Authentication errors**
- Verify `.env` file has correct Supabase credentials
- Check Supabase Auth settings (email confirmation disabled for testing)
- Clear browser local storage and retry

**4. RLS policy errors**
- Ensure `supabase-schema.sql` was executed completely
- Check user role in `profiles` table
- Verify `auth.uid()` matches profile `id`

**5. AI analysis returns errors**
- Check proxy server terminal for detailed logs
- Verify Groq API key is valid
- Ensure prompt is not too long (model token limits)

---

## Future Enhancements

- Real-time notifications for new applications
- Advanced search and filtering for jobs
- Candidate resume parsing and skill extraction
- Video interview integration
- Analytics dashboard for employers
- Mobile responsive improvements
- Automated email notifications
- Multi-language support

---

## Technologies Used

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS
- **Backend**: Supabase (PostgreSQL, Auth, Realtime)
- **AI**: Groq API (Llama 3.3 70B)
- **Routing**: React Router v6
- **State Management**: React Context API
- **Styling**: Tailwind CSS
- **Build Tool**: Vite
- **Proxy Server**: Node.js, Express, CORS

---

## License

This project is for educational and demonstration purposes.

---

## Contact & Support

For questions or issues, please refer to the documentation above or check:
- Supabase Docs: https://supabase.com/docs
- Groq API Docs: https://console.groq.com/docs
- React Docs: https://react.dev
