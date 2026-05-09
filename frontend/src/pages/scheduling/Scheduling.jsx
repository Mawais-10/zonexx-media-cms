import React, { useState, useEffect, useCallback } from 'react';
import { Calendar, Plus, Trash2, Send, X, Clock, RefreshCw, Monitor, Wifi, WifiOff, CheckCircle, XCircle, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { getAllSchedules, createSchedule, deleteSchedule } from '../../api/scheduling.api';
import { getAllSolutions } from '../../api/solutions.api';
import { getAllPlayers } from '../../api/players.api';
import '../home/Home.css';
import '../solutions/Solutions.css';
import './Scheduling.css';

function Scheduling() {
  const [schedules, setSchedules] = useState([]);
  const [solutions, setSolutions] = useState([]);
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [createModal, setCreateModal] = useState(false);
  const [delModal, setDelModal] = useState({ open: false, sched: null });
  const [submitting, setSubmitting] = useState(false);
  const [expandedSched, setExpandedSched] = useState({});
  const [form, setForm] = useState({ scheduleName:'', programId:'', playerIds:[], startTime:'', endTime:'', repeatType:'once' });

  const notify = (msg,type='success') => { setToast({msg,type}); setTimeout(()=>setToast(null),3000); };
  const handleField = e => setForm(p=>({...p,[e.target.name]:e.target.value}));
  const togglePlayer = pid => setForm(p=>({...p, playerIds: p.playerIds.includes(pid) ? p.playerIds.filter(x=>x!==pid) : [...p.playerIds,pid]}));

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sr,solr,pr] = await Promise.allSettled([getAllSchedules(), getAllSolutions(), getAllPlayers()]);
      if (sr.status==='fulfilled') setSchedules(sr.value?.data || []);
      if (solr.status==='fulfilled') setSolutions(solr.value?.data || []);
      if (pr.status==='fulfilled') { const d=pr.value?.data; setPlayers(d?.rows||d?.data||(Array.isArray(d)?d:[])); }
    } catch {}
    finally { setLoading(false); }
  }, []);
  useEffect(() => { fetchAll(); }, [fetchAll]);

  const submitCreate = async () => {
    if (!form.scheduleName.trim()) return notify('Name required','error');
    if (!form.programId) return notify('Select a solution','error');
    if (!form.playerIds.length) return notify('Select players','error');
    setSubmitting(true);
    try {
      await createSchedule({ ...form, scheduleName: form.scheduleName.trim(), startTime: form.startTime || new Date().toISOString() });
      notify('Schedule created!'); setCreateModal(false); fetchAll();
      setForm({ scheduleName:'', programId:'', playerIds:[], startTime:'', endTime:'', repeatType:'once' });
    } catch { notify('Failed','error'); }
    finally { setSubmitting(false); }
  };

  const confirmDel = async () => {
    setSubmitting(true);
    try { await deleteSchedule(delModal.sched.id); notify('Deleted!'); setDelModal({open:false,sched:null}); fetchAll(); }
    catch { notify('Failed','error'); }
    finally { setSubmitting(false); }
  };

  const getSolName = pid => { const s = solutions.find(x => String(x.id) === String(pid)); return s?.programName || pid; };
  const getPlayerName = pid => { const p = players.find(x => String(x.playerId) === String(pid)); return p?.name || pid; };
  const getPlayerStatus = pid => { const p = players.find(x => String(x.playerId) === String(pid)); return p?.onlineStatus === 1; };
  const toggleSchedExpand = id => setExpandedSched(prev => ({ ...prev, [id]: !prev[id] }));

  const statusConfig = {
    published: { icon: <CheckCircle size={14} />, label: 'Published', color: 'var(--success)' },
    pending: { icon: <AlertCircle size={14} />, label: 'Pending', color: 'var(--warning)' },
    failed: { icon: <XCircle size={14} />, label: 'Failed', color: 'var(--danger)' },
    active: { icon: <CheckCircle size={14} />, label: 'Active', color: 'var(--success)' },
    paused: { icon: <AlertCircle size={14} />, label: 'Paused', color: 'var(--warning)' },
  };

  const onlineInSelection = form.playerIds.filter(pid => getPlayerStatus(pid)).length;
  const offlineInSelection = form.playerIds.length - onlineInSelection;

  return (
    <div className="scheduling-page">
      <div className="scheduling-header">
        <div className="header-content"><h1>Scheduling</h1><p>Publish solutions to screens on schedule — view device availability</p></div>
        <div className="header-actions">
          <button className="btn-primary" onClick={fetchAll}><RefreshCw size={16}/></button>
          <button className="btn-primary" onClick={()=>{setForm({scheduleName:'',programId:'',playerIds:[],startTime:'',endTime:'',repeatType:'once'});setCreateModal(true);}}><Plus size={16}/> New Schedule</button>
        </div>
      </div>
      <div className="scheduling-container">
        {loading ? <div className="loading-container"><div className="spinner"/><p>Loading…</p></div>
        : schedules.length > 0 ? (
          <div className="schedule-list">
            {schedules.map(s => {
              const sc = statusConfig[s.status] || statusConfig.pending;
              const isExpanded = expandedSched[s.id];
              return (
                <div key={s.id} className={`schedule-card status-${s.status || 'pending'}`}>
                  <div className="schedule-card-main" onClick={() => toggleSchedExpand(s.id)}>
                    <div className="schedule-card-left">
                      <div className="schedule-icon"><Calendar size={22}/></div>
                      <div className="schedule-details">
                        <h3>{s.scheduleName}</h3>
                        <p className="schedule-solution">Solution: <strong>{getSolName(s.programId)}</strong></p>
                        <div className="schedule-meta-row">
                          <span><Clock size={12}/> {s.repeatType}</span>
                          <span><Monitor size={12}/> {s.playerIds?.length||0} player(s)</span>
                          <span className={`sched-status-badge ${s.status || 'pending'}`} style={{ color: sc.color }}>
                            {sc.icon} {sc.label}
                          </span>
                        </div>
                        <div className="schedule-times">
                          {s.startTime && <span className="time-tag">📅 Start: {new Date(s.startTime).toLocaleString()}</span>}
                          {s.endTime && <span className="time-tag">🏁 End: {new Date(s.endTime).toLocaleString()}</span>}
                        </div>
                      </div>
                    </div>
                    <div className="schedule-card-right">
                      <button className="action-button delete" onClick={(e)=>{e.stopPropagation();setDelModal({open:true,sched:s});}}><Trash2 size={14}/></button>
                      {isExpanded ? <ChevronUp size={16} className="expand-icon" /> : <ChevronDown size={16} className="expand-icon" />}
                    </div>
                  </div>

                  {/* Expanded Details */}
                  {isExpanded && (
                    <div className="schedule-expanded">
                      <div className="expanded-section">
                        <h4>Assigned Players</h4>
                        <div className="assigned-players-grid">
                          {(s.playerIds || []).map(pid => {
                            const isOnline = getPlayerStatus(pid);
                            return (
                              <div key={pid} className={`assigned-player ${isOnline ? 'online' : 'offline'}`}>
                                {isOnline ? <Wifi size={12}/> : <WifiOff size={12}/>}
                                <span className="ap-name">{getPlayerName(pid)}</span>
                                <span className={`ap-status ${isOnline ? 'online' : 'offline'}`}>{isOnline ? 'Online' : 'Offline'}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                      {s.createdAt && (
                        <div className="expanded-footer">
                          <span>Created: {new Date(s.createdAt).toLocaleString()}</span>
                          {s.updatedAt && <span>Updated: {new Date(s.updatedAt).toLocaleString()}</span>}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="empty-state-full"><Calendar size={56} className="empty-icon"/><h2>No Schedules</h2><p>Create your first schedule to publish content to screens</p>
            <button className="btn-primary" onClick={()=>setCreateModal(true)}><Plus size={16}/> New Schedule</button>
          </div>
        )}
      </div>

      {/* Create Modal */}
      {createModal && (
        <div className="modal-overlay" onClick={()=>setCreateModal(false)}>
          <div className="modal-content modal-wide" onClick={e=>e.stopPropagation()}>
            <div className="modal-header"><h3>Create Schedule</h3><button className="modal-close" onClick={()=>setCreateModal(false)}><X size={18}/></button></div>
            <div className="form-grid">
              <label className="form-field full-width"><span>Name *</span><input type="text" name="scheduleName" value={form.scheduleName} onChange={handleField} placeholder="Schedule name"/></label>
              <label className="form-field full-width"><span>Solution *</span>
                <select name="programId" value={form.programId} onChange={handleField}>
                  <option value="">— Select Solution —</option>
                  {solutions.map(s=><option key={s.id} value={s.id}>{s.programName} ({s.programWidth}×{s.programHeight})</option>)}
                </select>
              </label>
              <label className="form-field"><span>Start Time</span><input type="datetime-local" name="startTime" value={form.startTime} onChange={handleField}/></label>
              <label className="form-field"><span>End Time</span><input type="datetime-local" name="endTime" value={form.endTime} onChange={handleField}/></label>
              <label className="form-field full-width"><span>Repeat</span>
                <select name="repeatType" value={form.repeatType} onChange={handleField}><option value="once">Once</option><option value="daily">Daily</option><option value="weekly">Weekly</option></select>
              </label>
            </div>

            <div className="form-section-label">
              Select Players *
              {form.playerIds.length > 0 && (
                <span className="player-count-info">
                  ({onlineInSelection} online, {offlineInSelection} offline)
                </span>
              )}
            </div>
            <div className="player-select-list">
              {players.length>0 ? players.map(p => {
                const isOnline = p.onlineStatus === 1;
                const isSelected = form.playerIds.includes(p.playerId);
                return (
                  <label key={p.playerId} className={`player-select-item ${isSelected?'selected':''} ${isOnline ? '' : 'player-offline'}`}>
                    <input type="checkbox" checked={isSelected} onChange={()=>togglePlayer(p.playerId)}/>
                    <div className="player-select-info">
                      <span className="player-select-name">{p.name}</span>
                      <span className={`player-select-status ${isOnline ? 'online' : 'offline'}`}>
                        {isOnline ? <><Wifi size={10}/> Online</> : <><WifiOff size={10}/> Offline</>}
                      </span>
                    </div>
                    {!isOnline && isSelected && (
                      <span className="player-offline-warn">⚠ May not receive</span>
                    )}
                  </label>
                );
              }) : <p className="no-players-msg">No players available</p>}
            </div>

            {offlineInSelection > 0 && (
              <div className="offline-selection-warning">
                <AlertCircle size={14}/>
                <span>{offlineInSelection} offline player(s) selected — they may not receive the published content until they come online.</span>
              </div>
            )}

            <div className="modal-actions">
              <button className="btn-secondary" onClick={()=>setCreateModal(false)}>Cancel</button>
              <button className="btn-primary" onClick={submitCreate} disabled={submitting}><Send size={14}/> {submitting?'Creating…':'Create & Publish'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {delModal.open && (
        <div className="modal-overlay" onClick={()=>setDelModal({open:false,sched:null})}>
          <div className="modal-content" onClick={e=>e.stopPropagation()}>
            <div className="modal-header"><h3>Delete Schedule</h3><button className="modal-close" onClick={()=>setDelModal({open:false,sched:null})}><X size={18}/></button></div>
            <p className="modal-body-text">Delete "<strong>{delModal.sched?.scheduleName}</strong>"? This cannot be undone.</p>
            <div className="modal-actions">
              <button className="btn-secondary" onClick={()=>setDelModal({open:false,sched:null})}>Cancel</button>
              <button className="btn-primary delete-confirm" onClick={confirmDel} disabled={submitting}>{submitting?'…':'Delete'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}
export default Scheduling;
