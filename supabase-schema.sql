-- Job Match Scorer Database Schema
-- This SQL file sets up the complete database structure with RLS policies

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- 1. PROFILES TABLE (User Information)
-- ============================================
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('employer', 'candidate')),
  company_name TEXT, -- Only for employers
  phone TEXT,
  location TEXT,
  bio TEXT,
  resume_url TEXT, -- Only for candidates
  skills TEXT[], -- Array of skills for candidates
  experience_years INTEGER, -- For candidates
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 2. JOBS TABLE
-- ============================================
CREATE TABLE jobs (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  employer_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  requirements TEXT NOT NULL,
  location TEXT NOT NULL,
  job_type TEXT NOT NULL CHECK (job_type IN ('full-time', 'part-time', 'contract', 'internship')),
  salary_range TEXT,
  experience_required TEXT,
  skills_required TEXT[], -- Array of required skills
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed', 'draft')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 3. APPLICATIONS TABLE
-- ============================================
CREATE TABLE applications (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  job_id UUID REFERENCES jobs(id) ON DELETE CASCADE NOT NULL,
  candidate_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  cover_letter TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'rejected', 'accepted')),
  applied_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(job_id, candidate_id) -- Prevent duplicate applications
);

-- ============================================
-- 4. AI_SCORES TABLE (Employer-only data)
-- ============================================
CREATE TABLE ai_scores (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  application_id UUID REFERENCES applications(id) ON DELETE CASCADE NOT NULL UNIQUE,
  overall_score INTEGER NOT NULL CHECK (overall_score >= 0 AND overall_score <= 100),
  strengths TEXT[] NOT NULL, -- Array of top 3 strengths
  concerns TEXT[] NOT NULL, -- Array of concerns/red flags
  explanation TEXT NOT NULL, -- Full AI explanation
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 5. CREATE INDEXES FOR PERFORMANCE
-- ============================================
CREATE INDEX idx_jobs_employer_id ON jobs(employer_id);
CREATE INDEX idx_jobs_status ON jobs(status);
CREATE INDEX idx_applications_job_id ON applications(job_id);
CREATE INDEX idx_applications_candidate_id ON applications(candidate_id);
CREATE INDEX idx_ai_scores_application_id ON ai_scores(application_id);

-- ============================================
-- 6. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_scores ENABLE ROW LEVEL SECURITY;

-- PROFILES POLICIES
-- Users can read their own profile
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- Users can insert their own profile (during signup)
CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Employers can view candidate profiles who applied to their jobs
CREATE POLICY "Employers can view applicant profiles"
  ON profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM jobs j
      INNER JOIN applications a ON a.job_id = j.id
      WHERE j.employer_id = auth.uid()
      AND a.candidate_id = profiles.id
    )
  );

-- JOBS POLICIES
-- Anyone can view open jobs
CREATE POLICY "Anyone can view open jobs"
  ON jobs FOR SELECT
  USING (status = 'open' OR employer_id = auth.uid());

-- Employers can insert their own jobs
CREATE POLICY "Employers can create jobs"
  ON jobs FOR INSERT
  WITH CHECK (
    employer_id = auth.uid() AND
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'employer')
  );

-- Employers can update their own jobs
CREATE POLICY "Employers can update own jobs"
  ON jobs FOR UPDATE
  USING (employer_id = auth.uid());

-- Employers can delete their own jobs
CREATE POLICY "Employers can delete own jobs"
  ON jobs FOR DELETE
  USING (employer_id = auth.uid());

-- APPLICATIONS POLICIES
-- Candidates can view their own applications
CREATE POLICY "Candidates can view own applications"
  ON applications FOR SELECT
  USING (candidate_id = auth.uid());

-- Employers can view applications to their jobs
CREATE POLICY "Employers can view job applications"
  ON applications FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM jobs
      WHERE jobs.id = applications.job_id
      AND jobs.employer_id = auth.uid()
    )
  );

-- Candidates can create applications
CREATE POLICY "Candidates can create applications"
  ON applications FOR INSERT
  WITH CHECK (
    candidate_id = auth.uid() AND
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'candidate')
  );

-- Employers can update application status
CREATE POLICY "Employers can update application status"
  ON applications FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM jobs
      WHERE jobs.id = applications.job_id
      AND jobs.employer_id = auth.uid()
    )
  );

-- AI_SCORES POLICIES
-- CRITICAL: Only employers can view AI scores for their job applications
CREATE POLICY "Employers can view AI scores for their jobs"
  ON ai_scores FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM applications a
      INNER JOIN jobs j ON j.id = a.job_id
      WHERE a.id = ai_scores.application_id
      AND j.employer_id = auth.uid()
    )
  );

-- Only employers can insert AI scores
CREATE POLICY "Employers can insert AI scores"
  ON ai_scores FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM applications a
      INNER JOIN jobs j ON j.id = a.job_id
      WHERE a.id = ai_scores.application_id
      AND j.employer_id = auth.uid()
    )
  );

-- Only employers can update AI scores
CREATE POLICY "Employers can update AI scores"
  ON ai_scores FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM applications a
      INNER JOIN jobs j ON j.id = a.job_id
      WHERE a.id = ai_scores.application_id
      AND j.employer_id = auth.uid()
    )
  );

-- ============================================
-- 7. FUNCTIONS AND TRIGGERS
-- ============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_jobs_updated_at
  BEFORE UPDATE ON jobs
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_ai_scores_updated_at
  BEFORE UPDATE ON ai_scores
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 8. GRANT PERMISSIONS
-- ============================================

-- Grant necessary permissions to authenticated users
GRANT ALL ON profiles TO authenticated;
GRANT ALL ON jobs TO authenticated;
GRANT ALL ON applications TO authenticated;
GRANT ALL ON ai_scores TO authenticated;
