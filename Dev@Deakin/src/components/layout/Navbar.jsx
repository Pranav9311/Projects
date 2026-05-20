import React from 'react';
import { NavLink } from 'react-router-dom';
import { FiCompass, FiFilePlus } from 'react-icons/fi';
import './Navbar.css';

const Navbar = () => {
  return (
    <header className="navbar">
      <div className="navbar__branding">
        <span className="navbar__logo">Dev@Deakin</span>
        <span className="navbar__tagline">Share and discover knowledge</span>
      </div>
      <nav className="navbar__links">
        <NavLink to="/create" className={({ isActive }) => `navbar__link ${isActive ? 'is-active' : ''}`}>
          <FiFilePlus />
          Create
        </NavLink>
        <NavLink to="/find" className={({ isActive }) => `navbar__link ${isActive ? 'is-active' : ''}`}>
          <FiCompass />
          Find
        </NavLink>
      </nav>
    </header>
  );
};

export default Navbar;
