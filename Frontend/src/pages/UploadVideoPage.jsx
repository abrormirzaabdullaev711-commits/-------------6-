import { useState } from 'react';
import { UploadCloud } from 'lucide-react';
import { extractErrorMessage } from '../api/client';
import { videosApi } from '../api/playfuleduApi';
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
      setError(extractErrorMessage(err, 'Failed to upload lesson.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="anim-slide-up flex items-start gap-3">
        <div className="anim-pulse-glow flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-600/25 to-purple-600/25 text-cyan-300 ring-1 ring-cyan-500/40">
          <UploadCloud className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-black text-white">Upload playfulEdu Lesson</h1>
          <p className="mt-1 text-sm text-slate-400">
            Share a focused video lesson (+20 XP) with the playfulEdu learning community.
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
