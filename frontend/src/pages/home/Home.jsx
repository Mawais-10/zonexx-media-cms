import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Monitor, FolderOpen, Briefcase, Loader } from 'lucide-react';
import { getAllSolutions } from '../../api/solutions.api';
import { getAllPlayers } from '../../api/players.api';
import { getAllMedia } from '../../api/media.api';
import './Home.css';

function Home() {
  const [solutions, setSolutions] = useState([]);
  const [players, setPlayers] = useState([]);
  const [mediaItems, setMediaItems] = useState([]);
  const [loading, setLoading] = useState({ solutions: true, players: true, media: true });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    fetchSolutions();
    fetchPlayers();
    fetchMedia();
  }, []);

  const fetchSolutions = async () => {
    try {
      const res = await getAllSolutions();
      setSolutions(res?.data || []);
    } catch (err) {
      setErrors((p) => ({ ...p, solutions: 'Failed to load solutions' }));
    } finally {
      setLoading((p) => ({ ...p, solutions: false }));
    }
  };

  const fetchPlayers = async () => {
    try {
      const res = await getAllPlayers();
      // VNNOX returns { data: { rows: [...], total: N } }
      const apiData = res?.data;
      const rows = apiData?.rows || apiData?.data || [];
      setPlayers(Array.isArray(rows) ? rows.slice(0, 5) : []);
    } catch (err) {
      setErrors((p) => ({ ...p, players: 'Failed to load screens' }));
    } finally {
      setLoading((p) => ({ ...p, players: false }));
    }
  };

  const fetchMedia = async () => {
    try {
      const res = await getAllMedia();
      setMediaItems(res?.data || []);
    } catch (err) {
      setErrors((p) => ({ ...p, media: 'Failed to load media' }));
    } finally {
      setLoading((p) => ({ ...p, media: false }));
    }
  };

  const renderLoading = () => (
    <div className="loading-state">
      <Loader size={24} className="spinner-icon" />
      <p>Loading…</p>
    </div>
  );

  const formatFileSize = (bytes) => {
    if (!bytes) return '';
    if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(1)} MB`;
    if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${bytes} B`;
  };

  return (
    <div className="home-container">
      <div className="main-content">
        {/* ──── Screens Module (REAL VNNOX DATA) ──── */}
        <div className="module-card screens-module">
          <div className="module-header">
            <div className="module-icon"><Monitor size={22} /></div>
            <h3>My Screens</h3>
            <Link to="/screens"><button className="btn-primary">View All</button></Link>
          </div>
          <div className={`module-content ${players.length ? 'has-list' : ''}`}>
            {loading.players ? renderLoading() : errors.players ? (
              <div className="error-state"><p>{errors.players}</p></div>
            ) : players.length > 0 ? (
              <div className="module-list">
                {players.map((p, i) => {
                  const isOnline = p.onlineStatus === 1;
                  return (
                    <div key={p.playerId || i} className="module-list-item">
                      <div className="item-icon-badge"><Monitor size={18} /></div>
                      <div className="item-info">
                        <h4>{p.name || `Screen ${i + 1}`}</h4>
                        <p>
                          <span className={`status-dot ${isOnline ? 'online' : 'offline'}`} />
                          {isOnline ? 'Online' : 'Offline'}
                          {p.width && p.height ? ` · ${p.width}×${p.height}` : ''}
                          {p.productName ? ` · ${p.productName}` : ''}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty-state">
                <Monitor size={44} className="empty-icon" />
                <p>No screens found</p>
              </div>
            )}
          </div>
          <div className="module-footer">
            <Link to="/screens" className="view-all-link">View All Screens →</Link>
          </div>
        </div>

        {/* ──── Solutions Module ──── */}
        <div className="module-card solutions-module">
          <div className="module-header">
            <div className="module-icon"><Briefcase size={22} /></div>
            <h3>My Solutions</h3>
            <Link to="/solutions"><button className="btn-primary">+ New Solution</button></Link>
          </div>
          <div className={`module-content ${solutions.length ? 'has-list' : ''}`}>
            {loading.solutions ? renderLoading() : errors.solutions ? (
              <div className="error-state"><p>{errors.solutions}</p></div>
            ) : solutions.length > 0 ? (
              <div className="solutions-list">
                {solutions.slice(0, 3).map((sol) => (
                  <div key={sol.id} className="solution-item">
                    <div className="solution-thumbnail">
                      {(sol.programName || 'S').charAt(0).toUpperCase()}
                    </div>
                    <div className="solution-info">
                      <h4>{sol.programName}</h4>
                      <p>{sol.programWidth}×{sol.programHeight}</p>
                    </div>
                    <Link to="/scheduling">
                      <button className="btn-publish">Publish</button>
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <Briefcase size={44} className="empty-icon" />
                <p>No solutions yet — create one!</p>
              </div>
            )}
          </div>
          <div className="module-footer">
            <Link to="/solutions" className="view-all-link">View All Solutions →</Link>
          </div>
        </div>

        {/* ──── Media Module ──── */}
        <div className="module-card media-module">
          <div className="module-header">
            <div className="module-icon"><FolderOpen size={22} /></div>
            <h3>My Media</h3>
            <Link to="/media"><button className="btn-primary">Upload Media</button></Link>
          </div>
          <div className={`module-content ${mediaItems.length ? 'has-list' : ''}`}>
            {loading.media ? renderLoading() : errors.media ? (
              <div className="error-state"><p>{errors.media}</p></div>
            ) : mediaItems.length > 0 ? (
              <div className="module-list">
                {mediaItems.slice(0, 3).map((m) => (
                  <div key={m.id} className="module-list-item">
                    <div className="item-icon-badge"><FolderOpen size={18} /></div>
                    <div className="item-info">
                      <h4>{m.name}</h4>
                      <p>{m.type || 'File'} {m.size ? `· ${formatFileSize(m.size)}` : ''}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <FolderOpen size={44} className="empty-icon" />
                <p>No media uploaded yet</p>
              </div>
            )}
          </div>
          <div className="module-footer">
            <Link to="/media" className="view-all-link">View Media Library →</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Home;