import React, { useState, useEffect, useCallback } from 'react';
import { Monitor, Power, Volume2, Sun, RefreshCw, Wifi, WifiOff, Activity, ChevronDown, ChevronUp, AlertTriangle, Cpu, Thermometer } from 'lucide-react';
import { getAllPlayers, getPlayerDiagnosis, controlPlayer } from '../../api/players.api';
import '../home/Home.css';
import './Screens.css';

function Screens() {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [controlling, setControlling] = useState(null);
  const [expandedDiag, setExpandedDiag] = useState({});
  const [diagData, setDiagData] = useState({});
  const [diagLoading, setDiagLoading] = useState({});

  const showToast = (msg, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };

  const fetchPlayers = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const res = await getAllPlayers();
      const d = res?.data;
      const rows = d?.rows || d?.data || (Array.isArray(d) ? d : []);
      setPlayers(rows);
    } catch { setError('Failed to load screens'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchPlayers(); }, [fetchPlayers]);

  const sendControl = async (playerId, action, value) => {
    setControlling(playerId + action);
    try { await controlPlayer(playerId, action, value); showToast(`${action} command sent!`); }
    catch { showToast(`Failed: ${action}`, 'error'); }
    finally { setControlling(null); }
  };

  const toggleDiagnosis = async (playerId) => {
    const isExpanded = expandedDiag[playerId];
    setExpandedDiag(prev => ({ ...prev, [playerId]: !isExpanded }));

    if (!isExpanded && !diagData[playerId]) {
      setDiagLoading(prev => ({ ...prev, [playerId]: true }));
      try {
        const res = await getPlayerDiagnosis([playerId]);
        // Support both { data: [...] } and [...] formats
        const data = res?.data || (Array.isArray(res) ? res : null);
        const playerDiag = Array.isArray(data) ? data.find(d => d.playerId === playerId) : data;
        
        if (playerDiag) {
          setDiagData(prev => ({ ...prev, [playerId]: playerDiag }));
        } else {
          setDiagData(prev => ({ ...prev, [playerId]: { diagnosis: { error: 'No diagnosis data found for this device' } } }));
        }
      } catch (err) {
        console.error('Diagnosis fetch error:', err);
        setDiagData(prev => ({ ...prev, [playerId]: { diagnosis: { error: 'Failed to fetch diagnosis' } } }));
      }
      finally { setDiagLoading(prev => ({ ...prev, [playerId]: false })); }
    }
  };

  const onlineCount = players.filter(p => p.onlineStatus === 1).length;
  const offlineCount = players.length - onlineCount;

  return (
    <div className="screens-page">
      <div className="screens-header">
        <div className="header-content">
          <h1>Screens & Players</h1>
          <p>Real-time device monitoring & control from VNNOX</p>
        </div>
        <div className="header-actions">
          {players.length > 0 && (
            <div className="status-summary">
              <span className="summary-badge online"><Wifi size={12} /> {onlineCount} Online</span>
              <span className="summary-badge offline"><WifiOff size={12} /> {offlineCount} Offline</span>
            </div>
          )}
          <button className="btn-primary" onClick={fetchPlayers}><RefreshCw size={16} /> Refresh</button>
        </div>
      </div>
      <div className="screens-container">
        {error && <div className="error-state"><p>{error}</p></div>}
        {loading ? (
          <div className="loading-container"><div className="spinner" /><p>Loading screens from VNNOX…</p></div>
        ) : players.length > 0 ? (
          <div className="screens-grid">
            {players.map((player) => {
              const isOnline = player.onlineStatus === 1;
              const isDiagExpanded = expandedDiag[player.playerId];
              const diag = diagData[player.playerId]?.diagnosis;
              const isDiagLoading = diagLoading[player.playerId];

              return (
                <div key={player.playerId} className={`screen-card ${isOnline ? 'online' : 'offline'}`}>
                  <div className="screen-card-top">
                    <div className="screen-status-badge">
                      {isOnline ? <><Wifi size={14} /><span>Online</span></> : <><WifiOff size={14} /><span>Offline</span></>}
                      {isOnline && <span className="pulse-dot" />}
                    </div>
                  </div>
                  <div className="screen-card-body">
                    <div className="screen-icon-wrap"><Monitor size={32} /></div>
                    <h3>{player.name}</h3>
                    <div className="screen-meta">
                      {player.width && <span>{player.width}×{player.height}</span>}
                      {player.productName && <span>{player.productName}</span>}
                      {player.ip && <span>IP: {player.ip}</span>}
                      {player.sn && <span>SN: {player.sn}</span>}
                      {player.version && <span>v{player.version}</span>}
                    </div>
                    {player.lastOnlineTime && (
                      <p className="last-seen-time">
                        {isOnline ? '🟢 Connected' : `🔴 Last seen: ${player.lastOnlineTime}`}
                      </p>
                    )}
                    {!isOnline && (
                      <div className="offline-warning">
                        <AlertTriangle size={14} />
                        <span>Device is offline — controls disabled</span>
                      </div>
                    )}
                  </div>

                  {/* Controls */}
                  <div className="screen-card-controls">
                    <button className="control-btn" onClick={() => sendControl(player.playerId, 'screenOn')} disabled={controlling === player.playerId + 'screenOn' || !isOnline}><Power size={14} /> On</button>
                    <button className="control-btn off" onClick={() => sendControl(player.playerId, 'screenOff')} disabled={controlling === player.playerId + 'screenOff' || !isOnline}><Power size={14} /> Off</button>
                    <button className="control-btn" onClick={() => sendControl(player.playerId, 'restart')} disabled={controlling === player.playerId + 'restart' || !isOnline}><RefreshCw size={14} /></button>
                    <button className="control-btn" onClick={() => sendControl(player.playerId, 'volume', 50)} disabled={controlling === player.playerId + 'volume' || !isOnline}><Volume2 size={14} /></button>
                    <button className="control-btn" onClick={() => sendControl(player.playerId, 'brightness', 80)} disabled={controlling === player.playerId + 'brightness' || !isOnline}><Sun size={14} /></button>
                  </div>

                  {/* Diagnosis Toggle */}
                  <button className="diagnosis-toggle" onClick={() => toggleDiagnosis(player.playerId)}>
                    <Activity size={14} />
                    <span>Device Diagnosis</span>
                    {isDiagExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>

                  {/* Diagnosis Panel */}
                  {isDiagExpanded && (
                    <div className="diagnosis-panel">
                      {isDiagLoading ? (
                        <div className="diag-loading"><div className="spinner" style={{ width: 20, height: 20 }} /><span>Checking…</span></div>
                      ) : diag?.error ? (
                        <div className="diag-error"><AlertTriangle size={14} /><span>{diag.error}</span></div>
                      ) : diag ? (
                        <div className="diag-grid">
                          <div className="diag-item"><Sun size={14} /><span className="diag-label">Brightness</span><span className="diag-value">{diag.brightness ?? 'N/A'}</span></div>
                          <div className="diag-item"><Volume2 size={14} /><span className="diag-label">Volume</span><span className="diag-value">{diag.volume ?? 'N/A'}</span></div>
                          <div className="diag-item"><Monitor size={14} /><span className="diag-label">Resolution</span><span className="diag-value">{diag.resolution || `${player.width || '?'}×${player.height || '?'}`}</span></div>
                          <div className="diag-item"><Cpu size={14} /><span className="diag-label">Firmware</span><span className="diag-value">{diag.firmware || player.version || 'N/A'}</span></div>
                          <div className="diag-item"><Wifi size={14} /><span className="diag-label">IP Address</span><span className="diag-value">{diag.ip || player.ip || 'N/A'}</span></div>
                          <div className="diag-item"><Thermometer size={14} /><span className="diag-label">MAC</span><span className="diag-value">{diag.mac || 'N/A'}</span></div>
                        </div>
                      ) : (
                        <div className="diag-error"><span>No diagnosis data</span></div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : !error && (
          <div className="empty-state-full"><Monitor size={56} className="empty-icon" /><h2>No Screens Found</h2><p>No players registered on VNNOX</p></div>
        )}
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}

export default Screens;
