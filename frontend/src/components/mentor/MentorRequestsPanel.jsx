import { useEffect, useState } from 'react';
import {
  FiCheck, FiDownload, FiExternalLink, FiFileText, FiGithub,
  FiGlobe, FiLinkedin, FiMail, FiPhone, FiTarget, FiUser, FiX,
} from 'react-icons/fi';
import api from '../../services/api';

export default function MentorRequestsPanel({ onAccepted }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState('');

  const loadRequests = () => {
    setLoading(true);
    api.get('/api/mentor/requests')
      .then(({ data }) => setRequests(Array.isArray(data) ? data : []))
      .catch((err) => {
        setRequests([]);
        setFeedback(err.response?.data?.message || 'Unable to load mentorship requests.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const handleAction = async (id, action) => {
    setBusyId(id);
    setFeedback('');
    try {
      const { data } = await api.post(`/api/mentor/requests/${id}/${action}`);
      setFeedback(data?.message || `Request ${action}ed.`);
      loadRequests();
      if (action === 'accept' && onAccepted) onAccepted();
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Action failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDownloadResume = async (studentId, resumeId, fileName) => {
    try {
      const res = await api.get(`/api/mentor/students/${studentId}/resume/${resumeId}/download`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName || 'student-resume.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      setFeedback('Could not download student resume.');
    }
  };

  const pendingCount = requests.filter((r) => r.status === 'PENDING').length;

  return (
    <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#0038FF] font-mono">
            Incoming Requests
          </span>
          <h2 className="text-base font-black text-neutral-950 mt-0.5">
            Student Mentorship Requests
          </h2>
        </div>
        <span className="rounded-full bg-blue-50 border border-blue-100 px-3 py-1 text-xs font-bold text-[#0038FF]">
          {pendingCount} Pending
        </span>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800">
          {feedback}
        </div>
      )}

      {loading ? (
        <p className="text-xs text-neutral-500 py-4">Loading mentorship requests…</p>
      ) : requests.length === 0 ? (
        <p className="text-xs text-neutral-500 py-4">No student mentorship requests yet.</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {requests.map((req) => {
            const isPending = req.status === 'PENDING';
            const isAccepted = req.status === 'ACCEPTED';
            return (
              <div
                key={req.id}
                className={`rounded-2xl border p-5 space-y-4 ${
                  isPending
                    ? 'border-blue-200 bg-blue-50/20'
                    : isAccepted
                      ? 'border-emerald-200 bg-emerald-50/20'
                      : 'border-neutral-200 bg-neutral-50/40 opacity-75'
                }`}
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0038FF] text-white font-bold text-sm">
                      <FiUser size={17} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-black text-neutral-950">{req.studentName}</h3>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-neutral-500">
                        <span className="inline-flex items-center gap-1"><FiMail size={10} /> {req.studentEmail}</span>
                        {req.studentPhone && <span className="inline-flex items-center gap-1"><FiPhone size={10} /> {req.studentPhone}</span>}
                      </div>
                    </div>
                  </div>
                  <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                    isPending
                      ? 'border-amber-200 bg-amber-50 text-amber-800'
                      : isAccepted
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-rose-200 bg-rose-50 text-rose-700'
                  }`}>
                    {req.status}
                  </span>
                </div>

                {/* Academic & Career Profile */}
                <div className="grid grid-cols-2 gap-2 rounded-xl border border-neutral-100 bg-white p-3 text-xs">
                  <div>
                    <p className="text-[10px] font-bold uppercase text-neutral-400">College &amp; Degree</p>
                    <p className="font-semibold text-neutral-800 truncate">
                      {req.collegeName || '—'} {req.degree ? `· ${req.degree}` : ''}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase text-neutral-400">CGPA / Year</p>
                    <p className="font-semibold text-neutral-800">
                      {req.cgpa != null ? `${req.cgpa} CGPA` : '—'} {req.yearOfStudy ? `· Year ${req.yearOfStudy}` : ''}
                    </p>
                  </div>
                  {req.careerGoal && (
                    <div className="col-span-2 pt-1 border-t border-neutral-100 flex items-center gap-1.5 text-xs font-bold text-[#0038FF]">
                      <FiTarget size={12} /> Target Goal: {req.careerGoal}
                    </div>
                  )}
                </div>

                {/* Skills */}
                {req.skills?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {req.skills.slice(0, 8).map((skill) => (
                      <span key={skill} className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-[10px] font-bold text-neutral-700">
                        {skill}
                      </span>
                    ))}
                  </div>
                )}

                {/* Student Note */}
                {req.message && (
                  <p className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-700 italic">
                    &ldquo;{req.message}&rdquo;
                  </p>
                )}

                {/* Documents & Links (LinkedIn, Resume, GitHub) */}
                <div className="flex flex-wrap items-center gap-2 border-t border-neutral-100 pt-3">
                  {req.linkedinUrl ? (
                    <a
                      href={req.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[11px] font-bold text-[#0038FF] hover:bg-blue-100"
                    >
                      <FiLinkedin size={12} /> LinkedIn Profile <FiExternalLink size={10} />
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-[11px] text-neutral-400">
                      <FiLinkedin size={12} /> No LinkedIn attached
                    </span>
                  )}

                  {req.resumeId ? (
                    <button
                      type="button"
                      onClick={() => handleDownloadResume(req.studentId, req.resumeId, req.resumeFileName)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                    >
                      <FiFileText size={12} /> {req.resumeFileName || 'Resume'} <FiDownload size={11} />
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-[11px] text-neutral-400">
                      <FiFileText size={12} /> No Resume uploaded
                    </span>
                  )}

                  {req.githubUrl && (
                    <a
                      href={req.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-neutral-700 hover:border-neutral-300"
                    >
                      <FiGithub size={12} /> GitHub
                    </a>
                  )}
                  {req.portfolioUrl && (
                    <a
                      href={req.portfolioUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-neutral-700 hover:border-neutral-300"
                    >
                      <FiGlobe size={12} /> Portfolio
                    </a>
                  )}
                </div>

                {/* Accept / Decline */}
                {isPending && (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => handleAction(req.id, 'accept')}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0038FF] px-3 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                      <FiCheck size={13} /> Accept &amp; Assign
                    </button>
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => handleAction(req.id, 'decline')}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-bold text-neutral-600 hover:border-rose-300 hover:text-rose-600 disabled:opacity-60"
                    >
                      <FiX size={13} /> Decline
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
