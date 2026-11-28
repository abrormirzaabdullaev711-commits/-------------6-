import { useState } from 'react';
import { UploadCloud } from 'lucide-react';
import { extractErrorMessage } from '../api/client';
import { videosApi } from '../api/educlipApi';
import UploadForm from '../components/UploadForm';

export default function UploadVideoPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [createdVideo, setCreatedVideo] = useState(null);

  const handleUpload = async (payload) => {
    setLoading(true);
    setError('');
    setCreatedVideo(null);
    try {
      const data = await videosApi.create(payload);
      setCreatedVideo(data.video);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to upload educational clip.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600/25 to-purple-600/25 text-indigo-300 ring-1 ring-indigo-500/40">
          <UploadCloud className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">Upload Educational Clip</h1>
          <p className="mt-1 text-sm text-slate-400">
            Share a concise, high-impact video lesson with the EduClip learning community.
          </p>
        </div>
      </div>

      <UploadForm
        onSubmit={handleUpload}
        loading={loading}
        serverError={error}
        createdVideo={createdVideo}
      />
    </div>
  );
}
