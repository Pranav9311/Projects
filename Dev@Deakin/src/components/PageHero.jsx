import React from 'react';
import './Header.css';

const accentClassMap = {
  primary: '',
  emerald: 'header-card--emerald',
  magenta: 'header-card--magenta',
  slate: 'header-card--slate',
};

const PageHero = ({ title, subtitle, icon, accent = 'primary' }) => {
  const accentClass = accentClassMap[accent] ?? accentClassMap.primary;

  return (
    <section className={`header-card ${accentClass}`.trim()}>
      {icon && <div className="header-card__icon">{icon}</div>}
      <div>
        <h1 className="header-card__title">{title}</h1>
        {subtitle && <p className="header-card__subtitle">{subtitle}</p>}
      </div>
    </section>
  );
};

export default PageHero;
