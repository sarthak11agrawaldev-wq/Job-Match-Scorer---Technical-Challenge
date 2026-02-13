import type { Profile, Job } from './supabase';

interface AIAnalysisResult {
  overall_score: number;
  strengths: string[];
  concerns: string[];
  explanation: string;
}

const PROXY_URL = 'http://localhost:3001';

export async function analyzeCandidate(
  candidate: Profile,
  job: Job
): Promise<AIAnalysisResult> {
  const prompt = buildPrompt(candidate, job);
  
  const response = await fetch(`${PROXY_URL}/api/analyze`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ prompt }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to analyze candidate');
  }

  const result = await response.json();
  
  return {
    overall_score: result.overall_score,
    strengths: result.strengths.slice(0, 3),
    concerns: result.concerns || [],
    explanation: result.explanation,
  };
}

function buildPrompt(candidate: Profile, job: Job): string {
  return `You are an expert hiring manager analyzing a candidate's fit for a job position. Provide a detailed, objective assessment.

JOB DETAILS:
Title: ${job.title}
Description: ${job.description}
Requirements: ${job.requirements}
Location: ${job.location}
Job Type: ${job.job_type}
Experience Required: ${job.experience_required || 'Not specified'}
Skills Required: ${job.skills_required?.join(', ') || 'Not specified'}

CANDIDATE DETAILS:
Name: ${candidate.full_name}
Location: ${candidate.location || 'Not specified'}
Bio: ${candidate.bio || 'Not provided'}
Skills: ${candidate.skills?.join(', ') || 'Not specified'}
Experience: ${candidate.experience_years ? `${candidate.experience_years} years` : 'Not specified'}

Please analyze this candidate's fit for the job and provide your assessment in the following JSON format:
{
  "overall_score": <number between 0-100>,
  "strengths": [
    "<strength 1: specific reason why candidate fits>",
    "<strength 2: specific reason why candidate fits>",
    "<strength 3: specific reason why candidate fits>"
  ],
  "concerns": [
    "<concern 1: specific gap or red flag>",
    "<concern 2: specific gap or red flag>"
  ],
  "explanation": "<2-3 sentence summary of the overall assessment>"
}

Guidelines:
- Be objective and specific
- Base the score on actual matches between candidate and job requirements
- Strengths should highlight specific skills, experience, or qualifications that match
- Concerns should identify gaps, missing requirements, or potential red flags
- If there are no concerns, the array can be empty
- Explanation should be concise and actionable

Respond ONLY with the JSON object, no additional text.`;
}
