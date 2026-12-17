import { useEffect, useState } from 'react';
import {
  FiSearch, FiCheck, FiBriefcase, FiMail, FiClock,
  FiLinkedin, FiUserCheck, FiShield, FiAlertCircle, FiSend, FiX,
} from 'react-icons/fi';
import AppLayout from '../components/layout/AppLayout';
import api from '../services/api';
import { Alert } from '../components/ui';

export default function MentorSelectionPage() {
  const [mentors, setMentors] = useState([]);
  const [assignedMentor, setAssignedMentor] = useState(null);
  const [requests, setRequests] = useState([]);
  const [query, setQuery] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [requestTarget, setRequestTarget] = useState(null);
  const [note, setNote] = useState('');

  const loadData = () => {
    Promise.all([
      api.get('/api/student/mentor'),
      api.get('/api/student/mentor/requests').catch(() => ({ data: { assignedMentor: null, requests: [] } })),
    ])
      .then(([mRes, rRes]) => {
        setMentors(Array.isArray(mRes.data) ? mRes.data : []);
        const payload = rRes.data || {};
        setAssignedMentor(payload.assignedMentor || null);
        setRequests(Array.isArray(payload.requests) ? payload.requests : []);
      })
      .catch(() => setMessage('Unable to retrieve verified advisors.'));
  };

  useEffect(() => {
    loadData();
  }, []);

  const shown = mentors.filter(m =>
    JSON.stringify(m).toLowerCase().includes(query.toLowerCase())
  );

  const requestForMentor = (email) =>
    requests.find((r) => (r.mentorEmail || '').toLowerCase() === (email || '').toLowerCase());

  const sendRequest = async (e) => {
    e.preventDefault();
    if (!requestTarget) return;
    setLoading(true);
    try {
      const { data } = await api.post('/api/student/mentor', {
        mentorEmail: requestTarget.email,
        message: note.trim() || null,
      });
      setMessage(data?.message || `Mentorship request sent to ${requestTarget.email}.`);
      setRequestTarget(null);
      setNote('');
      loadData();
    } catch (err) {
      setMessage(err.response?.data?.message || 'Unable to send mentorship request.');
    } finally {
      setLoading(false);
    }
  };

  const cancelRequest = async (requestId) => {
    setLoading(true);
    try {
      const { data } = await api.delete(`/api/student/mentor/requests/${requestId}`);
      setMessage(data?.message || 'Mentorship request cancelled.');
      loadData();
    } catch (err) {
      setMessage(err.response?.data?.message || 'Unable to cancel request.');
    } finally {
      setLoading(false);
    }
  };

  const removeAssignedMentor = async () => {
    setLoading(true);
    try {
      const { data } = await api.delete('/api/student/mentor/assigned');
      setMessage(data?.message || 'Current mentor removed.');
      loadData();
    } catch (err) {
      setMessage(err.response?.data?.message || 'Unable to remove mentor.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
        
        {/* ── Header Ribbon ── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 pb-5">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 font-mono">
              Advisor Directory
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight text-neutral-950 mt-0.5">
              Verified Mentor Network
            </h1>
            <p className="text-xs text-neutral-500 mt-1">
              Connect with audited industry advisors to guide your trajectory and skill roadmap.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono text-neutral-500 bg-neutral-100 px-3 py-1.5 rounded-lg">
            <FiShield className="text-[#0038FF]" size={13} />
            <span>{mentors.length} Verified Mentors Available</span>
          </div>
        </div>

        {/* ── Search Toolbar ── */}
        <div className="relative max-w-xl">
          <FiSearch size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by advisor name, domain, institution, or company..."
            className="w-full rounded-lg border border-neutral-200 bg-white pl-10 pr-4 py-2.5 text-xs text-neutral-900 placeholder-neutral-400 outline-none focus:border-transparent focus:ring-2 focus:ring-[#0038FF] transition-all shadow-2xs"
          />
        </div>

        {/* Feedback Alert */}
        {message && (
          <Alert variant={message.toLowerCase().includes('sent') || message.toLowerCase().includes('assigned') || message.toLowerCase().includes('removed') ? 'success' : 'info'} className="text-xs">
            {message}
          </Alert>
        )}

        {/* Active Assigned Mentor Banner */}
        {assignedMentor && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-5 py-3.5">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <FiUserCheck size={16} />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Assigned Mentor</p>
                <p className="text-sm font-bold text-neutral-900">
                  {assignedMentor.name} <span className="text-xs font-normal text-neutral-500">({assignedMentor.email})</span>
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={removeAssignedMentor}
              className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-60"
            >
              Remove Current Mentor
            </button>
          </div>
        )}

        {/* ── Mentor Grid ── */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((m) => {
            const req = requestForMentor(m.email);
            const isAssignedToThis = assignedMentor && (assignedMentor.email || '').toLowerCase() === (m.email || '').toLowerCase();
            const hasOtherAssigned = Boolean(assignedMentor && !isAssignedToThis);
            const isPending = req?.status === 'PENDING';
            return (
              <article
                key={m.id || m.email}
                className={`bg-white border rounded-2xl p-6 flex flex-col justify-between transition-all ${
                  isAssignedToThis
                    ? 'border-emerald-300 ring-2 ring-emerald-500/10 shadow-md'
                    : isPending
                      ? 'border-amber-300 ring-2 ring-amber-500/10 shadow-sm'
                      : 'border-neutral-200/90 hover:border-neutral-300 hover:shadow-xs shadow-2xs'
                }`}
              >
                <div className="space-y-4">
                  {/* Top Row: Name + Verified Tag */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold tracking-tight text-neutral-950">
                        {m.fullName}
                      </h2>
                      <p className="text-xs font-mono text-neutral-400 flex items-center gap-1.5 mt-0.5">
                        <FiMail size={12} />
                        <span>{m.email}</span>
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-[10px] font-bold font-mono uppercase tracking-wider shrink-0">
                      <FiCheck size={10} strokeWidth={3} />
                      Verified
                    </span>
                  </div>

                  {/* Company & Role */}
                  <div className="flex items-center gap-2 text-xs font-medium text-neutral-700 bg-[#F8FAFC] border border-neutral-200/60 rounded-lg px-3 py-2">
                    <FiBriefcase size={13} className="text-[#0038FF] shrink-0" />
                    <span className="truncate">
                      {m.jobTitle || 'Industry Mentor'} · <strong className="text-neutral-900">{m.company || 'Enterprise'}</strong>
                    </span>
                  </div>

                  {/* Competency / Domain Tags */}
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 font-mono">
                      Domain Competencies
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {(m.expertise ? m.expertise.split(',') : ['Career Guidance', 'Systems']).map((skill, idx) => (
                        <span 
                          key={idx}
                          className="inline-flex items-center px-2.5 py-0.5 rounded bg-neutral-100 border border-neutral-200/80 text-[11px] font-medium text-neutral-700 font-mono"
                        >
                          {skill.trim()}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* LinkedIn / Public URL link if present */}
                  {m.linkedinUrl && (
                    <a
                      href={m.linkedinUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-[#0038FF] hover:underline pt-1 font-mono text-[11px]"
                    >
                      <FiLinkedin size={12} />
                      <span>Verified Profile Link</span>
                    </a>
                  )}
                </div>

                {/* Card Action CTA */}
                <div className="border-t border-neutral-100 pt-4 mt-5">
                  {isAssignedToThis ? (
                    <div className="flex items-center gap-2">
                      <div className="flex-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold py-2.5 flex items-center justify-center gap-1.5">
                        <FiCheck size={14} strokeWidth={2.5} />
                        <span>Assigned Mentor</span>
                      </div>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={removeAssignedMentor}
                        className="rounded-lg border border-rose-200 bg-white px-3 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50"
                      >
                        Remove
                      </button>
                    </div>
                  ) : hasOtherAssigned ? (
                    <button
                      type="button"
                      disabled
                      className="w-full rounded-lg bg-neutral-100 border border-neutral-200 text-neutral-400 text-xs font-semibold py-2.5 cursor-not-allowed"
                    >
                      Remove current mentor to request
                    </button>
                  ) : isPending ? (
                    <div className="flex items-center gap-2">
                      <div className="flex-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold py-2.5 flex items-center justify-center gap-1.5">
                        <FiClock size={13} />
                        <span>Request Pending</span>
                      </div>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => cancelRequest(req.id)}
                        className="rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-xs font-semibold text-neutral-600 hover:border-rose-300 hover:text-rose-600"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setRequestTarget(m)}
                      disabled={loading}
                      className="w-full rounded-lg text-xs font-semibold py-2.5 transition-all flex items-center justify-center gap-2 bg-[#0038FF] hover:bg-blue-700 active:scale-[0.99] text-white shadow-sm shadow-blue-500/20"
                    >
                      <FiSend size={13} />
                      <span>{req?.status === 'DECLINED' ? 'Request Again' : 'Request Mentor'}</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {/* Empty State */}
        {!shown.length && !message && (
          <div className="rounded-2xl border border-dashed border-neutral-300 p-12 text-center bg-white">
            <FiAlertCircle size={28} className="mx-auto text-neutral-400 mb-3" />
            <h3 className="text-sm font-bold text-neutral-900">No mentors match your search</h3>
            <p className="text-xs text-neutral-500 mt-1">Try querying a different technical skill, company name, or domain.</p>
          </div>
        )}
      </div>

      {/* Request Mentor Modal */}
      {requestTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-2 border-b border-neutral-100 pb-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#0038FF]">Mentorship Request</p>
                <h3 className="text-base font-black text-neutral-950">Request {requestTarget.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setRequestTarget(null)}
                className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-100"
              >
                <FiX size={16} />
              </button>
            </div>

            <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3 text-xs text-neutral-700 leading-relaxed">
              Your <strong>Candidate Profile</strong>, <strong>LinkedIn link</strong>, and <strong>latest uploaded resume</strong> will be shared with {requestTarget.name} for review before they accept.
            </div>

            <form onSubmit={sendRequest} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-1">
                  Note to Mentor (Optional)
                </label>
                <textarea
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Share your target career goal or what guidance you are looking for..."
                  className="w-full rounded-xl border border-neutral-200 p-3 text-xs text-neutral-800 outline-none focus:border-[#0038FF]"
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRequestTarget(null)}
                  className="rounded-lg px-4 py-2 text-xs font-bold text-neutral-600 hover:bg-neutral-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0038FF] px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  <FiSend size={12} />
                  {loading ? 'Sending…' : 'Send Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
}