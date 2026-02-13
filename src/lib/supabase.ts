import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Types for our database tables
export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: 'employer' | 'candidate';
  company_name?: string;
  phone?: string;
  location?: string;
  bio?: string;
  resume_url?: string;
  skills?: string[];
  experience_years?: number;
  created_at: string;
  updated_at: string;
}

export interface Job {
  id: string;
  employer_id: string;
  title: string;
  description: string;
  requirements: string;
  location: string;
  job_type: 'full-time' | 'part-time' | 'contract' | 'internship';
  salary_range?: string;
  experience_required?: string;
  skills_required?: string[];
  status: 'open' | 'closed' | 'draft';
  created_at: string;
  updated_at: string;
}

export interface Application {
  id: string;
  job_id: string;
  candidate_id: string;
  cover_letter?: string;
  status: 'pending' | 'reviewed' | 'rejected' | 'accepted';
  applied_at: string;
}

export interface AIScore {
  id: string;
  application_id: string;
  overall_score: number;
  strengths: string[];
  concerns: string[];
  explanation: string;
  created_at: string;
  updated_at: string;
}

// Extended types for joined queries
export interface ApplicationWithDetails extends Application {
  job?: Job;
  candidate?: Profile;
  ai_score?: AIScore;
}

export interface JobWithApplications extends Job {
  applications?: ApplicationWithDetails[];
}
