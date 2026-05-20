import React from 'react';
import { Link } from 'react-router-dom';

const ratingAverage = (ratings) => {
  if (!ratings?.count) return 0;
  return (ratings.total || 0) / ratings.count;
};

const TutorialCard = ({ tutorial }) => {
  const average = ratingAverage(tutorial.ratings);
  const stars = Array.from({ length: 5 }, (_, idx) => idx < Math.round(average));

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
      <div className="aspect-video bg-slate-100">
        {tutorial.thumbnailURL ? (
          <img src={tutorial.thumbnailURL} alt={tutorial.title} className="w-full h-full object-cover" />
        ) : (
          <div className="flex items-center justify-center h-full text-slate-400 text-sm">No thumbnail</div>
        )}
      </div>
      <div className="p-4 space-y-2">
        <h3 className="text-lg font-semibold text-slate-900 line-clamp-2">{tutorial.title}</h3>
        <p className="text-xs text-slate-500">By {tutorial.uploaderName || 'Unknown'}</p>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>{tutorial.views || 0} views</span>
          <span aria-hidden="true">•</span>
          <div className="flex items-center gap-1">
            {stars.map((filled, idx) => (
              <span key={idx} className={filled ? 'text-amber-400' : 'text-slate-300'}>★</span>
            ))}
            <span>{average.toFixed(1)}</span>
          </div>
        </div>
        <Link
          to={`/tutorials/${tutorial.id}`}
          className="inline-flex items-center justify-center w-full text-sm font-semibold text-indigo-600 hover:text-indigo-700"
        >
          Open tutorial
        </Link>
      </div>
    </div>
  );
};

export default TutorialCard;
