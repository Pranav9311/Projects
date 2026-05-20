import React, { useMemo, useState } from 'react';
import { uploadTutorial } from '../../services/tutorialService';
import extractThumbnail from '../../utils/extractThumbnail';
import { useAuth } from '../../contexts/AuthContext';

const MAX_SIZE_MB = 500;

const UploadTutorial = ({ onUploaded }) => {
  const { currentUser } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');

  const isDisabled = useMemo(
    () => uploading || !title.trim() || !description.trim() || !file,
    [uploading, title, description, file]
  );

  const handleFileChange = (event) => {
    const selected = event.target.files?.[0];
    if (!selected) return;
    const sizeMb = selected.size / (1024 * 1024);
    if (sizeMb > MAX_SIZE_MB) {
      setError(`File exceeds ${MAX_SIZE_MB}MB limit.`);
      setFile(null);
      return;
    }
    if (!selected.type.startsWith('video/')) {
      setError('Please upload a video file.');
      setFile(null);
      return;
    }
    setError('');
    setFile(selected);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!file || !currentUser) return;
    try {
      setUploading(true);
      setProgress(0);
      setError('');

      let thumbnailBlob = null;
      try {
        thumbnailBlob = await extractThumbnail(file);
      } catch (thumbErr) {
        console.warn('Thumbnail extraction failed, continuing without thumbnail', thumbErr);
      }

      const tutorialId = await uploadTutorial({
        currentUser,
        file,
        thumbnailBlob,
        metadata: {
          title: title.trim(),
          description: description.trim(),
          tags: tags
            .split(',')
            .map((tag) => tag.trim())
            .filter(Boolean),
        },
        onProgress: setProgress,
      });

      setTitle('');
      setDescription('');
      setTags('');
      setFile(null);
      setProgress(0);
      onUploaded?.(tutorialId);
    } catch (err) {
      console.error('Tutorial upload failed', err);
      setError(err.message || 'Failed to upload tutorial.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-slate-700">Title</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700">Description</label>
        <textarea
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700">Tags (comma separated)</label>
        <input
          type="text"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700">Video file</label>
        <input
          type="file"
          accept="video/*"
          onChange={handleFileChange}
          className="mt-1 w-full"
          required
        />
        <p className="text-xs text-slate-400 mt-1">Max {MAX_SIZE_MB}MB. MP4 recommended.</p>
      </div>

      {progress > 0 && (
        <div>
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Upload progress</span>
            <span>{progress}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full bg-indigo-500" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      {error && <div className="text-sm text-red-600">{error}</div>}

      <button
        type="submit"
        disabled={isDisabled}
        className="px-4 py-2 bg-indigo-600 text-white font-semibold rounded-lg disabled:bg-indigo-300"
      >
        {uploading ? 'Uploading…' : 'Upload tutorial'}
      </button>
    </form>
  );
};

export default UploadTutorial;
