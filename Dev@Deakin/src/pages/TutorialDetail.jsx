import React, { useEffect, useMemo, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  subscribeTutorial,
  recordView,
  rateTutorial,
  getUserRating,
} from '../services/tutorialService';
import TutorialRating from '../components/tutorials/TutorialRating';

const TutorialDetail = () => {
  const { tutorialId } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [tutorial, setTutorial] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [ratingError, setRatingError] = useState('');
  const [userRating, setUserRating] = useState(null);
  const [isRating, setIsRating] = useState(false);

  useEffect(() => {
    if (!tutorialId) return;
    const unsubscribe = subscribeTutorial(tutorialId, (data) => {
      setTutorial(data);
      setLoading(false);
      if (!data) {
        setError('Tutorial not found.');
      }
    });
    return unsubscribe;
  }, [tutorialId]);

  useEffect(() => {
    if (!tutorialId || !currentUser) return;
    recordView({ tutorialId, uid: currentUser.uid }).catch((err) =>
      console.error('Failed to record view', err)
    );
    getUserRating({ tutorialId, uid: currentUser.uid })
      .then(setUserRating)
      .catch((err) => console.error('Failed to fetch user rating', err));
  }, [tutorialId, currentUser]);

  const averageRating = useMemo(() => {
    if (!tutorial?.ratings?.count) return 0;
    return (tutorial.ratings.total || 0) / tutorial.ratings.count;
  }, [tutorial]);

  const handleRate = async (stars) => {
    if (!currentUser) {
      setRatingError('Log in to rate tutorials.');
      return;
    }
    try {
      setIsRating(true);
      setRatingError('');
      await rateTutorial({ tutorialId, uid: currentUser.uid, stars });
      setUserRating({ stars });
    } catch (err) {
      setRatingError(err.message || 'Unable to save rating.');
    } finally {
      setIsRating(false);
    }
  };

  if (loading) {
    return <div className="max-w-4xl mx-auto px-4 py-8">Loading tutorial…</div>;
  }

  if (error || !tutorial) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-4">
        <p className="text-red-600">{error || 'Tutorial unavailable.'}</p>
        <Link to="/tutorials" className="text-indigo-600 hover:text-indigo-700 text-sm font-semibold">
          Back to tutorials
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="text-sm text-indigo-600 hover:text-indigo-700"
      >
        ← Back
      </button>
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="aspect-video bg-black">
          {tutorial.videoURL ? (
            <video controls src={tutorial.videoURL} className="w-full h-full" poster={tutorial.thumbnailURL} />
          ) : (
            <div className="flex items-center justify-center h-full text-slate-400">Video unavailable</div>
          )}
        </div>
        <div className="p-6 space-y-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{tutorial.title}</h1>
            <p className="text-sm text-slate-500 mt-1">
              By {tutorial.uploaderName || 'Unknown'} • {tutorial.views || 0} views
            </p>
          </div>

          <p className="text-sm text-slate-600 whitespace-pre-wrap">{tutorial.description}</p>

          <div>
            <TutorialRating
              average={averageRating}
              count={tutorial.ratings?.count || 0}
              onRate={handleRate}
              disabled={isRating}
            />
            {userRating?.stars && (
              <p className="text-xs text-slate-500 mt-1">You rated this {userRating.stars}★</p>
            )}
            {ratingError && <p className="text-xs text-red-600 mt-1">{ratingError}</p>}
          </div>

          {tutorial.tags?.length ? (
            <div className="flex flex-wrap gap-2">
              {tutorial.tags.map((tag) => (
                <span key={tag} className="inline-flex items-center px-3 py-1 rounded-full bg-slate-100 text-xs text-slate-600">
                  #{tag}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default TutorialDetail;
