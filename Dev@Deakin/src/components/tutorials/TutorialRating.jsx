import React, { useState } from 'react';

const StarButton = ({ index, filled, onClick, disabled }) => (
  <button
    type="button"
    onClick={() => onClick(index + 1)}
    disabled={disabled}
    className={`text-2xl transition ${filled ? 'text-amber-400' : 'text-slate-300'} ${disabled ? 'cursor-not-allowed' : 'hover:text-amber-300'}`}
    aria-label={`Rate ${index + 1} star${index === 0 ? '' : 's'}`}
  >
    ★
  </button>
);

const TutorialRating = ({ average, count, onRate, disabled }) => {
  const [hovered, setHovered] = useState(0);

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1">
        {Array.from({ length: 5 }, (_, idx) => (
          <span
            key={idx}
            onMouseEnter={() => setHovered(idx + 1)}
            onMouseLeave={() => setHovered(0)}
          >
            <StarButton
              index={idx}
              filled={idx < (hovered || Math.round(average))}
              onClick={onRate}
              disabled={disabled}
            />
          </span>
        ))}
      </div>
      <p className="text-xs text-slate-500">
        {count > 0 ? `${count} rating${count === 1 ? '' : 's'} • Average ${average.toFixed(1)}` : 'No ratings yet'}
      </p>
    </div>
  );
};

export default TutorialRating;
