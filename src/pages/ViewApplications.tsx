import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import type { Job, ApplicationWithDetails, Profile, AIScore } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { analyzeCandidate } from '../lib/aiService';

interface ApplicationWithScore extends ApplicationWithDetails {
  candidate?: Profile;
  ai_score?: AIScore;
}

const ViewApplications: React.FC = () => {
  const { jobId } = useParams<{ jobId: string }>();
  const { } = useAuth();
  const navigate = useNavigate();
  const [job, setJob] = useState<Job | null>(null);
  const [applications, setApplications] = useState<ApplicationWithScore[]>([]);
  const [loading, setLoading] = useState(true);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchJobAndApplications();
  }, [jobId]);

  const fetchJobAndApplications = async () => {
    try {
      const { data: jobData, error: jobError } = await supabase
        .from('jobs')
        .select('*')
        .eq('id', jobId)
        .single();

      if (jobError) throw jobError;
      setJob(jobData);

      const { data: applicationsData, error: applicationsError } = await supabase
        .from('applications')
        .select(`
          *,
          candidate:profiles!applications_candidate_id_fkey (*),
          ai_score:ai_scores (*)
        `)
        .eq('job_id', jobId)
        .order('applied_at', { ascending: false });

      if (applicationsError) throw applicationsError;
      
      const formattedApplications = applicationsData.map((app: any) => ({
        ...app,
        ai_score: Array.isArray(app.ai_score) ? app.ai_score[0] : app.ai_score,
      }));
      
      setApplications(formattedApplications || []);
    } catch (error) {
      console.error('Error fetching applications:', error);
      setError('Failed to load applications');
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeCandidate = async (application: ApplicationWithScore) => {
    if (!application.candidate || !job) return;

    setAnalyzingId(application.id);
    setError('');

    try {
      const aiResult = await analyzeCandidate(application.candidate, job);

      const { data: existingScore } = await supabase
        .from('ai_scores')
        .select('id')
        .eq('application_id', application.id)
        .single();

      if (existingScore) {
        const { error: updateError } = await supabase
          .from('ai_scores')
          .update({
            overall_score: aiResult.overall_score,
            strengths: aiResult.strengths,
            concerns: aiResult.concerns,
            explanation: aiResult.explanation,
          })
          .eq('application_id', application.id);

        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from('ai_scores')
          .insert({
            application_id: application.id,
            overall_score: aiResult.overall_score,
            strengths: aiResult.strengths,
            concerns: aiResult.concerns,
            explanation: aiResult.explanation,
          });

        if (insertError) throw insertError;
      }

      await fetchJobAndApplications();
    } catch (err: any) {
      console.error('Error analyzing candidate:', err);
      setError(err.message || 'Failed to analyze candidate');
    } finally {
      setAnalyzingId(null);
    }
  };

  const handleUpdateStatus = async (applicationId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('applications')
        .update({ status: newStatus })
        .eq('id', applicationId);

      if (error) throw error;

      setApplications((prev) =>
        prev.map((app) =>
          app.id === applicationId ? { ...app, status: newStatus as any } : app
        )
      );
    } catch (error) {
      console.error('Error updating application status:', error);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'bg-green-50 text-green-800 border-4 border-green-500';
    if (score >= 60) return 'bg-yellow-50 text-yellow-800 border-4 border-yellow-500';
    return 'bg-red-50 text-red-800 border-4 border-red-500';
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-2xl font-bold text-gray-700">Loading...</div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-2xl font-bold text-red-600">Job not found</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      <header className="bg-white shadow-lg border-b-4 border-blue-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <button
            onClick={() => navigate('/dashboard')}
            className="text-blue-600 hover:text-blue-700 font-semibold mb-4 inline-flex items-center"
          >
            <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
            </svg>
            Back to Dashboard
          </button>
          <div>
            <h1 className="text-3xl font-extrabold text-gray-900">{job.title}</h1>
            <p className="text-gray-600 text-lg mt-1">{applications.length} Application{applications.length !== 1 ? 's' : ''}</p>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {error && (
          <div className="mb-6 bg-red-50 border-l-4 border-red-500 p-4 rounded">
            <p className="text-red-700 font-medium">{error}</p>
          </div>
        )}

        {applications.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-xl p-16 text-center">
            <p className="text-xl text-gray-600">No applications yet for this job.</p>
          </div>
        ) : (
          <div className="space-y-8">
            {applications.map((application) => (
              <div key={application.id} className="bg-white rounded-2xl shadow-2xl p-8 border-2 border-gray-200">
                {/* Candidate Header */}
                <div className="flex justify-between items-start mb-6 pb-6 border-b-2 border-gray-200">
                  <div className="flex items-start space-x-4">
                    <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-3xl font-bold shadow-lg">
                      {application.candidate?.full_name?.charAt(0) || 'C'}
                    </div>
                    <div>
                      <h3 className="text-3xl font-extrabold text-gray-900 mb-1">
                        {application.candidate?.full_name}
                      </h3>
                      <p className="text-base text-gray-600 mb-1">{application.candidate?.email}</p>
                      {application.candidate?.location && (
                        <p className="text-base text-gray-600">{application.candidate.location}</p>
                      )}
                      {application.candidate?.experience_years !== undefined && (
                        <p className="text-base font-semibold text-blue-600 mt-2">
                          {application.candidate.experience_years} years experience
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col items-end space-y-3">
                    <select
                      value={application.status}
                      onChange={(e) => handleUpdateStatus(application.id, e.target.value)}
                      className="text-sm font-bold border-2 border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    >
                      <option value="pending">Pending</option>
                      <option value="reviewed">Reviewed</option>
                      <option value="accepted">Accepted</option>
                      <option value="rejected">Rejected</option>
                    </select>
                    <span className="text-sm text-gray-500">
                      Applied: {new Date(application.applied_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                {/* Candidate Details */}
                {application.candidate?.bio && (
                  <div className="mb-6 bg-blue-50 rounded-xl p-6 border-2 border-blue-200">
                    <p className="text-sm font-bold text-gray-900 mb-2">About</p>
                    <p className="text-base text-gray-800">{application.candidate.bio}</p>
                  </div>
                )}

                {application.candidate?.skills && application.candidate.skills.length > 0 && (
                  <div className="mb-6">
                    <p className="text-sm font-bold text-gray-900 mb-3">Skills</p>
                    <div className="flex flex-wrap gap-2">
                      {application.candidate.skills.map((skill, idx) => (
                        <span
                          key={idx}
                          className="px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-bold rounded-full shadow-md"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {application.cover_letter && (
                  <div className="mb-6 bg-purple-50 rounded-xl p-6 border-2 border-purple-200">
                    <p className="text-sm font-bold text-gray-900 mb-2">Cover Letter</p>
                    <p className="text-base text-gray-800 whitespace-pre-wrap">
                      {application.cover_letter}
                    </p>
                  </div>
                )}

                {/* AI Analysis Section */}
                <div className="mt-8 pt-8 border-t-4 border-gray-300">
                  {application.ai_score ? (
                    <div>
                      <div className="flex justify-between items-center mb-6">
                        <h4 className="text-2xl font-extrabold text-gray-900 flex items-center">
                          <svg className="w-8 h-8 mr-3 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M13 7H7v6h6V7z" />
                            <path fillRule="evenodd" d="M7 2a1 1 0 012 0v1h2V2a1 1 0 112 0v1h2a2 2 0 012 2v2h1a1 1 0 110 2h-1v2h1a1 1 0 110 2h-1v2a2 2 0 01-2 2h-2v1a1 1 0 11-2 0v-1H9v1a1 1 0 11-2 0v-1H5a2 2 0 01-2-2v-2H2a1 1 0 110-2h1V9H2a1 1 0 010-2h1V5a2 2 0 012-2h2V2zM5 5h10v10H5V5z" clipRule="evenodd" />
                          </svg>
                          AI-Powered Analysis
                        </h4>
                        <button
                          onClick={() => handleAnalyzeCandidate(application)}
                          disabled={analyzingId === application.id}
                          className="text-blue-600 hover:text-blue-700 font-bold px-4 py-2 hover:bg-blue-50 rounded-lg transition disabled:text-gray-400"
                        >
                          {analyzingId === application.id ? '⟳ Re-analyzing...' : '⟳ Re-analyze'}
                        </button>
                      </div>

                      <div className="bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 rounded-2xl p-8 border-4 border-blue-300">
                        {/* Score Badge */}
                        <div className="flex flex-col items-center mb-8">
                          <div className={`${getScoreColor(application.ai_score.overall_score)} rounded-3xl px-12 py-8 shadow-2xl`}>
                            <div className="text-center">
                              <div className="text-6xl font-black mb-2">
                                {application.ai_score.overall_score}<span className="text-4xl">/100</span>
                              </div>
                              <div className="text-xl font-bold">
                                {application.ai_score.overall_score >= 80 ? '⭐ EXCELLENT MATCH' :
                                 application.ai_score.overall_score >= 60 ? '👍 GOOD MATCH' : '⚠️ MODERATE MATCH'}
                              </div>
                            </div>
                          </div>
                          <p className="text-gray-700 mt-4 text-lg font-medium text-center max-w-2xl">
                            AI-powered compatibility score based on job requirements and candidate qualifications
                          </p>
                        </div>

                        {/* Strengths and Concerns */}
                        <div className="grid md:grid-cols-2 gap-6 mb-6">
                          <div className="bg-white rounded-xl p-6 border-4 border-green-400 shadow-lg">
                            <h5 className="text-xl font-extrabold text-green-800 mb-4 flex items-center">
                              <svg className="w-6 h-6 mr-2" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                              </svg>
                              Top Strengths
                            </h5>
                            <ul className="space-y-3">
                              {application.ai_score.strengths.map((strength, idx) => (
                                <li key={idx} className="flex items-start bg-green-50 p-3 rounded-lg">
                                  <span className="flex-shrink-0 w-7 h-7 bg-green-500 text-white rounded-full flex items-center justify-center text-sm font-bold mr-3">
                                    {idx + 1}
                                  </span>
                                  <span className="text-sm font-medium text-gray-900">{strength}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {application.ai_score.concerns.length > 0 && (
                            <div className="bg-white rounded-xl p-6 border-4 border-yellow-400 shadow-lg">
                              <h5 className="text-xl font-extrabold text-yellow-800 mb-4 flex items-center">
                                <svg className="w-6 h-6 mr-2" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                </svg>
                                Concerns
                              </h5>
                              <ul className="space-y-3">
                                {application.ai_score.concerns.map((concern, idx) => (
                                  <li key={idx} className="flex items-start bg-yellow-50 p-3 rounded-lg">
                                    <svg className="w-5 h-5 text-yellow-600 mr-3 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                    </svg>
                                    <span className="text-sm font-medium text-gray-900">{concern}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>

                        {/* Summary */}
                        <div className="bg-white rounded-xl p-6 border-4 border-blue-400 shadow-lg">
                          <h5 className="text-xl font-extrabold text-blue-900 mb-3 flex items-center">
                            <svg className="w-6 h-6 mr-2" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                            </svg>
                            Summary
                          </h5>
                          <p className="text-base text-gray-800 leading-relaxed italic">
                            {application.ai_score.explanation}
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center">
                      <button
                        onClick={() => handleAnalyzeCandidate(application)}
                        disabled={analyzingId === application.id}
                        className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-5 px-8 rounded-2xl font-extrabold text-xl hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 shadow-2xl transition"
                      >
                        {analyzingId === application.id ? (
                          <span className="flex items-center justify-center">
                            <svg className="animate-spin h-7 w-7 mr-3" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                            Analyzing with AI...
                          </span>
                        ) : (
                          <span className="flex items-center justify-center">
                            <svg className="w-7 h-7 mr-3" fill="currentColor" viewBox="0 0 20 20">
                              <path d="M13 7H7v6h6V7z" />
                              <path fillRule="evenodd" d="M7 2a1 1 0 012 0v1h2V2a1 1 0 112 0v1h2a2 2 0 012 2v2h1a1 1 0 110 2h-1v2h1a1 1 0 110 2h-1v2a2 2 0 01-2 2h-2v1a1 1 0 11-2 0v-1H9v1a1 1 0 11-2 0v-1H5a2 2 0 01-2-2v-2H2a1 1 0 110-2h1V9H2a1 1 0 010-2h1V5a2 2 0 012-2h2V2zM5 5h10v10H5V5z" clipRule="evenodd" />
                            </svg>
                            ✨ ANALYZE CANDIDATE WITH AI ✨
                          </span>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default ViewApplications;
