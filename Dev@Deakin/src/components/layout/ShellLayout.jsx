import React from 'react';
import Navbar from './Navbar';
import './ShellLayout.css';

const ShellLayout = ({ children }) => {
  return (
    <div className="shell">
      <Navbar />
      <div className="shell__content">{children}</div>
    </div>
  );
};

export default ShellLayout;
