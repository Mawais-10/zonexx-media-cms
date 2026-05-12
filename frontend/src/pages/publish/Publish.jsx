import React, { useState, useEffect, useCallback } from 'react';
import { Send, Image, Film } from 'lucide-react';
import { getAllSolutions, publishSolution } from '../../api/solutions.api';
import { getAllPlayers } from '../../api/players.api';
import '../home/Home.css';
import '../solutions/Solutions.css';
import './Publish.css';

const DAY_NAMES = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

function Publish() {
  const [solutions, setSolutions] = useState([]);
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [selectedSolId, setSelectedSolId] = useState('');
  const [selectedPlayers, setSelectedPlayers] = useState([]);
  const [globalStart, setGlobalStart] = useState(new Date().toISOString().split('T')[0]);
  const [globalEnd, setGlobalEnd] = useState('2060-12-31');

  const notify = (msg, type='success') => { setToast({msg,type}); setTimeout(()=>setToast(null),3000); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [sr, pr] = await Promise.allSettled([getAllSolutions(), getAllPlayers()]);
      if (sr.status==='fulfilled') setSolutions(sr.value?.data||[]);
      if (pr.status==='fulfilled') { const d=pr.value?.data; setPlayers(d?.rows||d?.data||[]); }
    } catch {}
    finally { setLoading(false); }
  }, []);
  useEffect(()=>{ fetchData(); },[fetchData]);

  const selectedSol = solutions.find(s => String(s.id) === selectedSolId);
  const togglePlayer = (pid) => setSelectedPlayers(p => p.includes(pid) ? p.filter(x=>x!==pid) : [...p,pid]);

  const formatDays = (days=[]) => {
    if(!days.length) return 'No days';
    if(days.length===7) return 'Everyday';
    return days.map(d => DAY_NAMES[d]||d).join(', ');
  };

  const handlePublish = async () => {
    if (!selectedSolId) return notify('Select a solution','error');
    if (!selectedPlayers.length) return notify('Select at least one player','error');
    setSubmitting(true);
    try {
      const globalSchedule = {
        startDate: globalStart,
        endDate: globalEnd,
        plans: [{ weekDays:[0,1,2,3,4,5,6], startTime:'00:00:00', endTime:'23:59:59' }]
      };
      await publishSolution(selectedSolId, selectedPlayers, globalSchedule);
      notify('Published successfully to VNNOX! 🚀');
      setSelectedPlayers([]);
      fetchData();
    } catch (err) {
      notify(err?.response?.data?.message || 'Publish failed','error');
    } finally { setSubmitting(false); }
  };

  if (loading) return <div className="publish-page"><div className="loading-container"><div className="spinner"/><p>Loading…</p></div></div>;

  return (
    <div className="publish-page">
      <div className="publish-header">
        <h1>Publish to VNNOX</h1>
        <p>Select a solution, choose target screens, and publish</p>
      </div>
      <div className="publish-container">
        {/* Step 1: Select Solution */}
        <div className="publish-step">
          <div className="publish-step-title"><span className="publish-step-num">1</span><h3>Select Solution</h3></div>
          <select className="publish-select" value={selectedSolId} onChange={e=>setSelectedSolId(e.target.value)}>
            <option value="">— Choose a solution —</option>
            {solutions.map(s=><option key={s.id} value={s.id}>{s.programName} ({s.programWidth}×{s.programHeight}) — {s.pages?.length||0} page(s)</option>)}
          </select>

          {/* Preview */}
          {selectedSol && selectedSol.pages?.length > 0 && (
            <div className="sol-preview">
              {selectedSol.pages.map((page, i) => (
                <div className="sol-preview-page" key={i}>
                  <h4>📄 {page.name || `Page ${i+1}`}</h4>
                  {(page.schedules||[]).map((sched, si) => (
                    <div key={si}>
                      {(sched.plans||[]).map((plan, pi) => (
                        <div className="sol-preview-sched" key={pi}>
                          📅 {formatDays(plan.weekDays)}: {plan.startTime?.substring(0,5)||'00:00'} – {plan.endTime?.substring(0,5)||'23:59'}
                        </div>
                      ))}
                    </div>
                  ))}
                  <div className="sol-preview-widgets">
                    {(page.widgets||[]).map((w,wi) => (
                      <span key={wi}>{w.type==='VIDEO'?'🎥':'🖼'}</span>
                    ))}
                    <span>{page.widgets?.length||0} widget(s)</span>
                  </div>
                </div>
              ))}
              {(!selectedSol.pages.some(p => p.widgets?.length > 0)) && (
                <div className="sol-preview-note">⚠ This solution has no widgets/media. Add media to pages before publishing.</div>
              )}
            </div>
          )}
          {selectedSol && (!selectedSol.pages?.length) && (
            <div className="sol-preview-note" style={{marginTop:12}}>⚠ This solution has no pages. Edit it first to add pages and media.</div>
          )}
        </div>

        {/* Step 2: Select Players */}
        <div className="publish-step">
          <div className="publish-step-title"><span className="publish-step-num">2</span><h3>Select Target Screens</h3></div>
          <div className="publish-players">
            {players.length > 0 ? players.map(p => (
              <label key={p.playerId} className={`publish-player ${selectedPlayers.includes(p.playerId)?'selected':''}`}>
                <input type="checkbox" checked={selectedPlayers.includes(p.playerId)} onChange={()=>togglePlayer(p.playerId)}/>
                <div className="publish-player-info">
                  <span className="publish-player-name">{p.name}</span>
                  <span className={`publish-player-status`}>{p.onlineStatus===1?'🟢 Online':'🔴 Offline'}</span>
                </div>
              </label>
            )) : <p className="no-sol-msg">No players available</p>}
          </div>
        </div>

        {/* Step 3: Global Schedule */}
        <div className="publish-step">
          <div className="publish-step-title"><span className="publish-step-num">3</span><h3>Global Program Schedule</h3></div>
          <div className="global-sched-row">
            <label className="form-field"><span>Start Date</span><input type="date" value={globalStart} onChange={e=>setGlobalStart(e.target.value)}/></label>
            <label className="form-field"><span>End Date</span><input type="date" value={globalEnd} onChange={e=>setGlobalEnd(e.target.value)}/></label>
          </div>
          <div className="sol-preview-note" style={{marginTop:12}}>
            ℹ Per-page schedules (Validity Range) override this global schedule for each individual page.
          </div>
        </div>

        {/* Publish Button */}
        <div className="publish-actions">
          <button className="btn-publish-main" onClick={handlePublish} disabled={submitting || !selectedSolId || !selectedPlayers.length}>
            <Send size={18}/> {submitting ? 'Publishing…' : '🚀 Publish to VNNOX'}
          </button>
        </div>
      </div>

      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}

export default Publish;
