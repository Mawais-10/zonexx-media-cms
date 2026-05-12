import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { Monitor, FolderOpen, Briefcase, Calendar, User, Send } from 'lucide-react';
import '../pages/home/Home.css';

function Navigation() {
  const location = useLocation();
  const isActive = (path) => location.pathname === path;

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <Link to="/"><h1>VNNOX</h1></Link>
      </div>

      <div className="navbar-menu">
        <Link to="/" className={`nav-item ${isActive('/') ? 'active' : ''}`}>
          <Monitor size={18} />
          <span>Workplace</span>
        </Link>
        <Link to="/screens" className={`nav-item ${isActive('/screens') ? 'active' : ''}`}>
          <Monitor size={18} />
          <span>Screens</span>
        </Link>
        <Link to="/solutions" className={`nav-item ${isActive('/solutions') ? 'active' : ''}`}>
          <Briefcase size={18} />
          <span>Solutions</span>
        </Link>
        <Link to="/media" className={`nav-item ${isActive('/media') ? 'active' : ''}`}>
          <FolderOpen size={18} />
          <span>Media</span>
        </Link>
        <Link to="/scheduling" className={`nav-item ${isActive('/scheduling') ? 'active' : ''}`}>
          <Calendar size={18} />
          <span>Scheduling</span>
        </Link>
        <Link to="/publish" className={`nav-item ${isActive('/publish') ? 'active' : ''}`}>
          <Send size={18} />
          <span>Publish</span>
        </Link>
      </div>

      <div className="navbar-actions">
        <button className="nav-btn">
          <User size={18} />
        </button>
      </div>
    </nav>
  );
}

export default Navigation;
