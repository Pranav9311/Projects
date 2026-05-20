import React, { useState } from 'react';
import useTutorials from '../hooks/useTutorials';
import { useAuth } from '../contexts/AuthContext';
import UploadTutorial from '../components/tutorials/UploadTutorial';
import TutorialCard from '../components/tutorials/TutorialCard';

const TutorialsPage = () => {
  const { tutorials, loading } = useTutorials();
  const { currentUser } = useAuth();
  const [showUpload, setShowUpload] = useState(false);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Tutorials</h1>
          <p className="text-sm text-slate-500">
            Watch community-made tutorials or upload your own with view tracking and ratings.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowUpload((open) => !open)}
          className="self-start md:self-auto inline-flex items-center px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold text-sm"
        >
          {showUpload ? 'Close upload form' : 'Upload tutorial'}
        </button>
      </header>

      {showUpload && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6">
          {currentUser ? (
            <UploadTutorial onUploaded={() => setShowUpload(false)} />
          ) : (
            <p className="text-sm text-slate-500">
              Log in to upload tutorials.
            </p>
          )}
        </div>
      )}

      <section>
        <h2 className="text-xl font-semibold text-slate-800 mb-4">Latest tutorials</h2>
        {loading ? (
          <div className="text-slate-500 text-sm">Loading tutorials…</div>
        ) : tutorials.length ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {tutorials.map((tutorial) => (
              <TutorialCard key={tutorial.id} tutorial={tutorial} />
            ))}
          </div>
        ) : (
          <div className="text-sm text-slate-500">No tutorials yet. Be the first to upload!</div>
        )}
      </section>
    </div>
  );
};

export default TutorialsPage;
