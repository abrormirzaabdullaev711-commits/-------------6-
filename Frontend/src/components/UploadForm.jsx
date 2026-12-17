import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Image as ImageIcon, Link2, Loader2, UploadCloud } from 'lucide-react';
import { SUBJECT_CATEGORIES } from './Sidebar';

const SUBJECT_OPTIONS = SUBJECT_CATEGORIES.filter((item) => item.value !== 'All').map((item) => item.value);

function isValidUrl(value) {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export default function UploadForm({ onSubmit, loading = false, serverError = '', createdVideo = null }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    subject: 'Computer Science',
    videoUrl: '',
    thumbnail: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});

  const validate = () => {
    const errors = {};
    if (!form.title.trim() || form.title.trim().length < 2) {
      errors.title = 'Title is required (at least 2 characters).';
    }
    if (!form.subject.trim()) {
      errors.subject = 'Please choose a subject category.';
    }
    if (!form.videoUrl.trim() || !isValidUrl(form.videoUrl)) {
      errors.videoUrl = 'Please enter a valid HTTP or HTTPS video URL.';
    }
    if (form.thumbnail.trim() && !isValidUrl(form.thumbnail)) {
      errors.thumbnail = 'Thumbnail must be a valid HTTP or HTTPS image URL.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    await onSubmit({
      title: form.title.trim(),
      description: form.description.trim(),
      subject: form.subject.trim(),
      videoUrl: form.videoUrl.trim(),
      thumbnail: form.thumbnail.trim(),
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-5 rounded-2xl border border-slate-800/90 bg-slate-900/75 p-6 shadow-xl sm:p-8"
    >
      {createdVideo && (
        <div className="flex flex-col gap-3 rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            <div>
              <p className="text-sm font-semibold text-emerald-200">Lesson published successfully!</p>
              <p className="text-xs text-emerald-300/80">"{createdVideo.title}" is now live on playfulEdu.</p>
            </div>
          </div>
          <Link
            to={`/videos/${createdVideo._id}`}
            className="inline-flex shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 px-3.5 py-2 text-xs font-semibold text-emerald-200 ring-1 ring-emerald-500/40 transition hover:bg-emerald-500/30"
          >
            Watch Lesson
          </Link>
        </div>
      )}

      {serverError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-sm text-rose-200"
        >
          {serverError}
        </div>
      )}

      {/* Title */}
      <div>
        <label htmlFor="title" className="mb-1.5 block text-sm font-medium text-slate-200">
          Lesson Title <span className="text-rose-400">*</span>
        </label>
        <input
          id="title"
          name="title"
          type="text"
          value={form.title}
          onChange={handleChange}
          placeholder="e.g., Understanding Dynamic Programming in 8 Minutes"
          className="w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
        />
        {fieldErrors.title && <p className="mt-1.5 text-xs text-rose-400">{fieldErrors.title}</p>}
      </div>

      {/* Subject */}
      <div>
        <label htmlFor="subject" className="mb-1.5 block text-sm font-medium text-slate-200">
          Subject <span className="text-rose-400">*</span>
        </label>
        <select
          id="subject"
          name="subject"
          value={form.subject}
          onChange={handleChange}
          className="w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-sm text-slate-100 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
        >
          {SUBJECT_OPTIONS.map((subj) => (
            <option key={subj} value={subj}>
              {subj}
            </option>
          ))}
        </select>
        {fieldErrors.subject && <p className="mt-1.5 text-xs text-rose-400">{fieldErrors.subject}</p>}
      </div>

      {/* Video URL */}
      <div>
        <label htmlFor="videoUrl" className="mb-1.5 block text-sm font-medium text-slate-200">
          Video URL <span className="text-rose-400">*</span>
        </label>
        <div className="relative">
          <Link2 className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
          <input
            id="videoUrl"
            name="videoUrl"
            type="url"
            value={form.videoUrl}
            onChange={handleChange}
            placeholder="https://example.com/lesson.mp4 or YouTube/Vimeo link"
            className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-500 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
          />
        </div>
        {fieldErrors.videoUrl && <p className="mt-1.5 text-xs text-rose-400">{fieldErrors.videoUrl}</p>}
      </div>

      {/* Thumbnail URL */}
      <div>
        <label htmlFor="thumbnail" className="mb-1.5 block text-sm font-medium text-slate-200">
          Thumbnail URL <span className="text-xs font-normal text-slate-500">(optional)</span>
        </label>
        <div className="relative">
          <ImageIcon className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
          <input
            id="thumbnail"
            name="thumbnail"
            type="url"
            value={form.thumbnail}
            onChange={handleChange}
            placeholder="https://images.unsplash.com/..."
            className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-500 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
          />
        </div>
        {fieldErrors.thumbnail && <p className="mt-1.5 text-xs text-rose-400">{fieldErrors.thumbnail}</p>}
      </div>

      {/* Description */}
      <div>
        <label htmlFor="description" className="mb-1.5 block text-sm font-medium text-slate-200">
          Description
        </label>
        <textarea
          id="description"
          name="description"
          rows={4}
          value={form.description}
          onChange={handleChange}
          placeholder="Summarize key learning outcomes, prerequisites, and formulas covered in this clip..."
          className="w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:from-blue-500 hover:to-purple-500 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Publishing Lesson...
          </>
        ) : (
          <>
            <UploadCloud className="h-4 w-4" />
            Publish Educational Clip
          </>
        )}
      </button>
    </form>
  );
}
