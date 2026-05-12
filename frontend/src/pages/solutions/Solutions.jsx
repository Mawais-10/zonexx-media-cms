import React, { useState, useEffect, useCallback } from 'react';
import { Briefcase, Edit3, Trash2, Plus, X, Send, Image, Film, ChevronDown, ChevronUp, ArrowUp, ArrowDown, Clock, Calendar, Check } from 'lucide-react';
import { getAllSolutions, createSolution, updateSolution, deleteSolution } from '../../api/solutions.api';
import { getAllPlayers } from '../../api/players.api';
import { getAllMedia } from '../../api/media.api';
import { publishNow } from '../../api/scheduling.api';
import '../home/Home.css';
import './Solutions.css';

const typeLabels = { 1: 'Regular', 5: 'Ultra-long-screen', 6: 'Splicing Screen' };
const ANIM_OPTS = [
  { label: 'None', value: 'NONE' }, { label: 'Left to Right', value: 'LEFT_TO_RIGHT' },
  { label: 'Right to Left', value: 'RIGHT_TO_LEFT' }, { label: 'Top to Bottom', value: 'TOP_TO_BOTTOM' },
  { label: 'Bottom to Top', value: 'BOTTOM_TO_TOP' }, { label: 'Fade In', value: 'FADE_IN' },
];
const DAYS = [{ l:'Sun',v:0 },{ l:'Mon',v:1 },{ l:'Tue',v:2 },{ l:'Wed',v:3 },{ l:'Thu',v:4 },{ l:'Fri',v:5 },{ l:'Sat',v:6 }];

const mkPage = (n=1) => ({
  id: Date.now()+Math.random(), name:`Page ${n}`, repeatCount:1,
  schedules:[{ startDate:new Date().toISOString().split('T')[0], endDate:'2060-12-31',
    plans:[{ weekDays:[0,1,2,3,4,5,6], startTime:'00:00', endTime:'23:59' }] }],
  widgets:[]
});

const mkWidget = (m) => ({
  type: m.type||'PICTURE', url: m.url, md5: m.md5||'', size: m.size||0,
  name: m.name||'', duration: m.type==='VIDEO'?0:15000, zIndex:1,
  layout:{ x:'0%',y:'0%',width:'100%',height:'100%' },
  inAnimation:{ type:'NONE', duration:1000 }
});

function Solutions() {
  const [solutions, setSolutions] = useState([]);
  const [players, setPlayers] = useState([]);
  const [mediaLib, setMediaLib] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Modals
  const [deleteModal, setDeleteModal] = useState({ open:false, solution:null });
  const [publishModal, setPublishModal] = useState({ open:false, solution:null });
  const [selectedPlayers, setSelectedPlayers] = useState([]);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [mediaPicker, setMediaPicker] = useState(false);

  // Editor state
  const [edName, setEdName] = useState('');
  const [edType, setEdType] = useState('1');
  const [edW, setEdW] = useState('1920');
  const [edH, setEdH] = useState('1080');
  const [pages, setPages] = useState([mkPage()]);
  const [activePage, setActivePage] = useState(0);
  const [expandedWidget, setExpandedWidget] = useState(null);

  const notify = (msg,type='success') => { setToast({msg,type}); setTimeout(()=>setToast(null),3000); };

  const fetchData = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const [sr,pr,mr] = await Promise.allSettled([getAllSolutions(), getAllPlayers(), getAllMedia()]);
      if (sr.status==='fulfilled') setSolutions(sr.value?.data||[]);
      else setError('Failed to load solutions');
      if (pr.status==='fulfilled') { const d=pr.value?.data; setPlayers(d?.rows||d?.data||[]); }
      if (mr.status==='fulfilled') setMediaLib(mr.value?.data||[]);
    } catch { setError('Failed to load data'); }
    finally { setLoading(false); }
  }, []);
  useEffect(()=>{ fetchData(); },[fetchData]);

  // Editor open/close
  const openCreate = () => {
    setEditingId(null); setEdName(''); setEdType('1'); setEdW('1920'); setEdH('1080');
    setPages([mkPage()]); setActivePage(0); setExpandedWidget(null); setEditorOpen(true);
  };
  const openEdit = (sol) => {
    setEditingId(sol.id); setEdName(sol.programName||''); setEdType(String(sol.programCreateType||1));
    setEdW(String(sol.programWidth||1920)); setEdH(String(sol.programHeight||1080));
    const pg = sol.pages?.length ? sol.pages.map((p,i)=>({...p, id:Date.now()+i+Math.random(),
      schedules: p.schedules?.length ? p.schedules : mkPage().schedules,
      widgets: p.widgets||[]
    })) : [mkPage()];
    setPages(pg); setActivePage(0); setExpandedWidget(null); setEditorOpen(true);
  };
  const closeEditor = () => { setEditorOpen(false); setEditingId(null); };

  const saveEditor = async () => {
    if(!edName.trim()) return notify('Name required','error');
    setSubmitting(true);
    const cleanPages = pages.map(p => {
      const { id, ...rest } = p;
      return { ...rest, schedules: rest.schedules.map(s=>({
        ...s, plans: s.plans.map(pl=>({ ...pl,
          startTime: pl.startTime.length===5 ? pl.startTime+':00' : pl.startTime,
          endTime: pl.endTime.length===5 ? pl.endTime+':00' : pl.endTime,
        }))
      }))};
    });
    const data = { programName:edName.trim(), programCreateType:Number(edType), programWidth:Number(edW)||1920, programHeight:Number(edH)||1080, pages:cleanPages };
    try {
      if(editingId) await updateSolution(editingId, data);
      else await createSolution(data);
      notify(editingId?'Solution updated!':'Solution created!');
      closeEditor(); fetchData();
    } catch { notify('Failed to save','error'); }
    finally { setSubmitting(false); }
  };

  // Page ops
  const addPage = () => { const np=mkPage(pages.length+1); setPages(p=>[...p,np]); setActivePage(pages.length); };
  const removePage = (i) => { if(pages.length<=1) return; const np=[...pages]; np.splice(i,1); setPages(np); setActivePage(Math.min(activePage, np.length-1)); };
  const updatePage = (i,field,val) => { const np=[...pages]; np[i]={...np[i],[field]:val}; setPages(np); };

  // Schedule ops
  const updateScheduleField = (si,field,val) => {
    const pg={...pages[activePage]}; const sc=[...pg.schedules]; sc[si]={...sc[si],[field]:val}; pg.schedules=sc;
    const np=[...pages]; np[activePage]=pg; setPages(np);
  };
  const addPlan = (si) => {
    const pg={...pages[activePage]}; const sc=[...pg.schedules]; const s={...sc[si]};
    s.plans=[...s.plans,{weekDays:[1,2,3,4,5],startTime:'08:00',endTime:'20:00'}];
    sc[si]=s; pg.schedules=sc; const np=[...pages]; np[activePage]=pg; setPages(np);
  };
  const removePlan = (si,pi) => {
    const pg={...pages[activePage]}; const sc=[...pg.schedules]; const s={...sc[si]};
    if(s.plans.length<=1) return; s.plans=s.plans.filter((_,j)=>j!==pi);
    sc[si]=s; pg.schedules=sc; const np=[...pages]; np[activePage]=pg; setPages(np);
  };
  const updatePlan = (si,pi,field,val) => {
    const pg={...pages[activePage]}; const sc=[...pg.schedules]; const s={...sc[si]};
    const plans=[...s.plans]; plans[pi]={...plans[pi],[field]:val};
    s.plans=plans; sc[si]=s; pg.schedules=sc; const np=[...pages]; np[activePage]=pg; setPages(np);
  };
  const toggleDay = (si,pi,day) => {
    const pg={...pages[activePage]}; const sc=[...pg.schedules]; const s={...sc[si]};
    const plans=[...s.plans]; const p={...plans[pi]};
    p.weekDays = p.weekDays.includes(day) ? p.weekDays.filter(d=>d!==day) : [...p.weekDays,day].sort();
    plans[pi]=p; s.plans=plans; sc[si]=s; pg.schedules=sc; const np=[...pages]; np[activePage]=pg; setPages(np);
  };

  // Widget ops
  const addWidgets = (items) => {
    const pg={...pages[activePage]}; const ws=[...pg.widgets, ...items.map(m=>mkWidget(m))];
    pg.widgets=ws; const np=[...pages]; np[activePage]=pg; setPages(np); setMediaPicker(false);
  };
  const removeWidget = (wi) => {
    const pg={...pages[activePage]}; pg.widgets=pg.widgets.filter((_,j)=>j!==wi);
    const np=[...pages]; np[activePage]=pg; setPages(np); if(expandedWidget===wi) setExpandedWidget(null);
  };
  const moveWidget = (wi,dir) => {
    const pg={...pages[activePage]}; const ws=[...pg.widgets]; const ni=wi+dir;
    if(ni<0||ni>=ws.length) return; [ws[wi],ws[ni]]=[ws[ni],ws[wi]];
    pg.widgets=ws; const np=[...pages]; np[activePage]=pg; setPages(np);
    setExpandedWidget(ni);
  };
  const updateWidget = (wi,field,val) => {
    const pg={...pages[activePage]}; const ws=[...pg.widgets]; const w={...ws[wi]};
    if(field.includes('.')) { const [a,b]=field.split('.'); w[a]={...w[a],[b]:val}; }
    else w[field]=val;
    ws[wi]=w; pg.widgets=ws; const np=[...pages]; np[activePage]=pg; setPages(np);
  };

  // Delete
  const confirmDelete = async () => {
    setSubmitting(true);
    try { await deleteSolution(deleteModal.solution.id); notify('Deleted!'); setDeleteModal({open:false,solution:null}); fetchData(); }
    catch { notify('Failed','error'); } finally { setSubmitting(false); }
  };

  // Publish
  const openPublish = (sol) => { setSelectedPlayers([]); setPublishModal({open:true,solution:sol}); };
  const togglePlayer = (pid) => setSelectedPlayers(p=>p.includes(pid)?p.filter(x=>x!==pid):[...p,pid]);
  const confirmPublish = async () => {
    if(!selectedPlayers.length) return notify('Select players','error');
    setSubmitting(true);
    try { await publishNow(publishModal.solution.id, selectedPlayers); notify('Published!'); setPublishModal({open:false,solution:null}); fetchData(); }
    catch { notify('Publish failed','error'); } finally { setSubmitting(false); }
  };

  const cp = pages[activePage];
  const [pickerSel, setPickerSel] = useState([]);

  return (
    <div className="solutions-page">
      <div className="solutions-header">
        <div className="header-content"><h1>All Solutions</h1><p>Create and manage display solutions with pages, schedules & media</p></div>
        <button className="btn-primary" onClick={openCreate}><Plus size={16}/> New Solution</button>
      </div>
      <div className="solutions-container">
        {error && <div className="error-state"><p>{error}</p></div>}
        {loading ? (
          <div className="loading-container"><div className="spinner"/><p>Loading solutions…</p></div>
        ) : solutions.length > 0 ? (
          <div className="solutions-table-wrapper">
            <table className="solutions-table">
              <thead><tr><th>Name</th><th>Type</th><th>Resolution</th><th>Pages</th><th>Status</th><th>Created</th><th>Actions</th></tr></thead>
              <tbody>
                {solutions.map(sol=>(
                  <tr key={sol.id}>
                    <td className="name-cell">{sol.programName}</td>
                    <td>{typeLabels[sol.programCreateType]||'Regular'}</td>
                    <td>{sol.programWidth}×{sol.programHeight}</td>
                    <td><span className="pages-badge">{sol.pages?.length||0} page(s)</span></td>
                    <td><span className={`sched-status ${sol.status||'draft'}`}>{sol.status||'draft'}</span></td>
                    <td>{new Date(sol.createdAt).toLocaleDateString()}</td>
                    <td className="actions-cell">
                      <button className="action-button publish" onClick={()=>openPublish(sol)} title="Publish"><Send size={14}/></button>
                      <button className="action-button edit" onClick={()=>openEdit(sol)} title="Edit"><Edit3 size={14}/></button>
                      <button className="action-button delete" onClick={()=>setDeleteModal({open:true,solution:sol})} title="Delete"><Trash2 size={14}/></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : !error && (
          <div className="empty-state-full">
            <Briefcase size={56} className="empty-icon"/><h2>No Solutions</h2><p>Create your first solution</p>
            <button className="btn-primary" onClick={openCreate}><Plus size={16}/> Create</button>
          </div>
        )}
      </div>

      {/* ══ EDITOR MODAL ══ */}
      {editorOpen && (
        <div className="modal-overlay" onClick={closeEditor}>
          <div className="modal-content modal-editor" onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingId?'Edit Solution':'Create Solution'}</h3>
              <button className="modal-close" onClick={closeEditor}><X size={18}/></button>
            </div>
            <div className="editor-body">
              {/* Basic Info */}
              <div className="editor-section">
                <div className="form-grid">
                  <label className="form-field full-width"><span>Solution Name *</span><input value={edName} onChange={e=>setEdName(e.target.value)} placeholder="My Solution"/></label>
                  <label className="form-field"><span>Type</span>
                    <select value={edType} onChange={e=>setEdType(e.target.value)}><option value="1">Regular</option><option value="5">Ultra-long</option><option value="6">Splicing</option></select>
                  </label>
                  <label className="form-field"><span>Width</span><input type="number" min="1" value={edW} onChange={e=>setEdW(e.target.value)}/></label>
                  <label className="form-field"><span>Height</span><input type="number" min="1" value={edH} onChange={e=>setEdH(e.target.value)}/></label>
                </div>
              </div>

              {/* Page Tabs */}
              <div className="editor-section">
                <div className="editor-section-title"><Calendar size={14}/> Pages</div>
                <div className="page-tabs">
                  {pages.map((pg,i)=>(
                    <div key={pg.id} className={`page-tab ${i===activePage?'active':''}`} onClick={()=>{setActivePage(i);setExpandedWidget(null);}}>
                      {pg.name||`Page ${i+1}`}
                      {pages.length>1 && <button className="page-tab-remove" onClick={e=>{e.stopPropagation();removePage(i);}}><X size={12}/></button>}
                    </div>
                  ))}
                  <button className="page-tab page-tab-add" onClick={addPage}><Plus size={14}/> Add Page</button>
                </div>

                {/* Active Page Panel */}
                {cp && (
                  <div className="page-panel">
                    <div className="page-row">
                      <label className="form-field"><span>Page Name</span><input value={cp.name} onChange={e=>updatePage(activePage,'name',e.target.value)}/></label>
                      <label className="form-field"><span>Repeat</span><input type="number" min="1" value={cp.repeatCount} onChange={e=>updatePage(activePage,'repeatCount',Number(e.target.value)||1)}/></label>
                    </div>

                    {/* Validity Range */}
                    <div className="validity-section">
                      <div className="validity-header"><h4><Clock size={13}/> Validity Range</h4></div>
                      {(cp.schedules||[]).map((sched,si)=>(
                        <div key={si}>
                          <div className="validity-date-row">
                            <label className="form-field"><span>Start Date</span><input type="date" value={sched.startDate} onChange={e=>updateScheduleField(si,'startDate',e.target.value)}/></label>
                            <label className="form-field"><span>End Date</span><input type="date" value={sched.endDate} onChange={e=>updateScheduleField(si,'endDate',e.target.value)}/></label>
                          </div>
                          {(sched.plans||[]).map((plan,pi)=>(
                            <div className="time-slot" key={pi}>
                              <div className="time-slot-header">
                                <span className="time-slot-label">Time Slot {pi+1}</span>
                                {sched.plans.length>1 && <button className="time-slot-remove" onClick={()=>removePlan(si,pi)}><X size={14}/></button>}
                              </div>
                              <div className="day-checkboxes">
                                {DAYS.map(d=>(
                                  <button key={d.v} className={`day-btn ${plan.weekDays.includes(d.v)?'active':''}`} onClick={()=>toggleDay(si,pi,d.v)}>{d.l}</button>
                                ))}
                              </div>
                              <div className="time-range-row">
                                <input type="time" value={plan.startTime?.substring(0,5)} onChange={e=>updatePlan(si,pi,'startTime',e.target.value)}/>
                                <span className="time-range-sep">→</span>
                                <input type="time" value={plan.endTime?.substring(0,5)} onChange={e=>updatePlan(si,pi,'endTime',e.target.value)}/>
                              </div>
                            </div>
                          ))}
                          <button className="btn-add-slot" onClick={()=>addPlan(si)}><Plus size={12}/> Add Time Slot</button>
                        </div>
                      ))}
                    </div>

                    {/* Widgets */}
                    <div className="widgets-section">
                      <div className="editor-section-title"><Image size={14}/> Media / Widgets</div>
                      <div className="widget-list">
                        {(cp.widgets||[]).map((w,wi)=>(
                          <div className="widget-card" key={wi}>
                            <div className="widget-card-header" onClick={()=>setExpandedWidget(expandedWidget===wi?null:wi)}>
                              <div className="widget-thumb">
                                {w.type==='VIDEO'?<Film size={18}/>: w.url?<img src={w.url} alt=""/>:<Image size={18}/>}
                              </div>
                              <div className="widget-info">
                                <h5>{w.name||w.url?.split('/').pop()||'Widget'}</h5>
                                <p>{w.type} • {w.type==='VIDEO'?'Auto':((w.duration/1000)+'s')} • {w.layout.width}×{w.layout.height}</p>
                              </div>
                              <div className="widget-actions">
                                <button className="widget-action-btn" onClick={e=>{e.stopPropagation();moveWidget(wi,-1);}} title="Move up"><ArrowUp size={14}/></button>
                                <button className="widget-action-btn" onClick={e=>{e.stopPropagation();moveWidget(wi,1);}} title="Move down"><ArrowDown size={14}/></button>
                                <button className="widget-action-btn remove" onClick={e=>{e.stopPropagation();removeWidget(wi);}} title="Remove"><Trash2 size={14}/></button>
                                {expandedWidget===wi?<ChevronUp size={14}/>:<ChevronDown size={14}/>}
                              </div>
                            </div>
                            {expandedWidget===wi && (
                              <div className="widget-props">
                                <div className="widget-props-grid">
                                  <label className="form-field full-width"><span>Widget Name</span><input value={w.name} onChange={e=>updateWidget(wi,'name',e.target.value)}/></label>
                                  <label className="form-field"><span>X</span><input value={w.layout.x} onChange={e=>updateWidget(wi,'layout.x',e.target.value)}/></label>
                                  <label className="form-field"><span>Y</span><input value={w.layout.y} onChange={e=>updateWidget(wi,'layout.y',e.target.value)}/></label>
                                  <label className="form-field"><span>Width</span><input value={w.layout.width} onChange={e=>updateWidget(wi,'layout.width',e.target.value)}/></label>
                                  <label className="form-field"><span>Height</span><input value={w.layout.height} onChange={e=>updateWidget(wi,'layout.height',e.target.value)}/></label>
                                  {w.type!=='VIDEO' && (
                                    <label className="form-field half-width"><span>Duration (sec)</span><input type="number" min="1" value={w.duration/1000} onChange={e=>updateWidget(wi,'duration',Number(e.target.value)*1000||15000)}/></label>
                                  )}
                                  <label className="form-field half-width"><span>Entry Animation</span>
                                    <select value={w.inAnimation?.type||'NONE'} onChange={e=>updateWidget(wi,'inAnimation.type',e.target.value)}>
                                      {ANIM_OPTS.map(a=><option key={a.value} value={a.value}>{a.label}</option>)}
                                    </select>
                                  </label>
                                  <label className="form-field half-width"><span>Anim Duration (sec)</span><input type="number" min="0.1" step="0.1" value={(w.inAnimation?.duration||1000)/1000} onChange={e=>updateWidget(wi,'inAnimation.duration',Number(e.target.value)*1000||1000)}/></label>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                      <button className="btn-add-media" onClick={()=>{setPickerSel([]);setMediaPicker(true);}}><Plus size={16}/> Add Media from Library</button>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="editor-footer">
              <button className="btn-secondary" onClick={closeEditor}>Cancel</button>
              <button className="btn-primary" onClick={saveEditor} disabled={submitting}>{submitting?'Saving…':'Save Solution'}</button>
            </div>
          </div>
        </div>
      )}

      {/* ══ MEDIA PICKER ══ */}
      {mediaPicker && (
        <div className="media-picker-overlay" onClick={()=>setMediaPicker(false)}>
          <div className="media-picker" onClick={e=>e.stopPropagation()}>
            <div className="media-picker-header"><h3>Select Media</h3><button className="modal-close" onClick={()=>setMediaPicker(false)}><X size={18}/></button></div>
            <div className="media-picker-body">
              {mediaLib.length>0 ? (
                <div className="media-grid">
                  {mediaLib.map(m=>{
                    const sel=pickerSel.some(x=>x.id===m.id);
                    return (
                      <div key={m.id} className={`media-grid-item ${sel?'selected':''}`} onClick={()=>setPickerSel(prev=>sel?prev.filter(x=>x.id!==m.id):[...prev,m])}>
                        {m.type==='VIDEO'?<video src={m.url} muted/>:<img src={m.url} alt={m.name}/>}
                        <span className="media-name">{m.name}</span>
                        {sel && <span className="media-check"><Check size={12}/></span>}
                      </div>
                    );
                  })}
                </div>
              ) : <p className="no-players-msg">No media uploaded yet. Go to Media page to upload.</p>}
            </div>
            <div className="media-picker-footer">
              <button className="btn-secondary" onClick={()=>setMediaPicker(false)}>Cancel</button>
              <button className="btn-primary" disabled={!pickerSel.length} onClick={()=>addWidgets(pickerSel)}>Add {pickerSel.length} Item(s)</button>
            </div>
          </div>
        </div>
      )}

      {/* ══ DELETE MODAL ══ */}
      {deleteModal.open && (
        <div className="modal-overlay" onClick={()=>setDeleteModal({open:false,solution:null})}>
          <div className="modal-content" onClick={e=>e.stopPropagation()}>
            <div className="modal-header"><h3>Delete Solution</h3><button className="modal-close" onClick={()=>setDeleteModal({open:false,solution:null})}><X size={18}/></button></div>
            <p className="modal-body-text">Delete "<strong>{deleteModal.solution?.programName}</strong>"? This cannot be undone.</p>
            <div className="modal-actions"><button className="btn-secondary" onClick={()=>setDeleteModal({open:false,solution:null})}>Cancel</button><button className="btn-primary delete-confirm" onClick={confirmDelete} disabled={submitting}>{submitting?'Deleting…':'Delete'}</button></div>
          </div>
        </div>
      )}

      {/* ══ PUBLISH MODAL ══ */}
      {publishModal.open && (
        <div className="modal-overlay" onClick={()=>setPublishModal({open:false,solution:null})}>
          <div className="modal-content" onClick={e=>e.stopPropagation()}>
            <div className="modal-header"><h3>Quick Publish</h3><button className="modal-close" onClick={()=>setPublishModal({open:false,solution:null})}><X size={18}/></button></div>
            <p className="modal-body-text">Publish "<strong>{publishModal.solution?.programName}</strong>" — select players:</p>
            <div className="player-select-list">
              {players.length>0 ? players.map(p=>(
                <label key={p.playerId} className={`player-select-item ${selectedPlayers.includes(p.playerId)?'selected':''}`}>
                  <input type="checkbox" checked={selectedPlayers.includes(p.playerId)} onChange={()=>togglePlayer(p.playerId)}/>
                  <span>{p.name} ({p.onlineStatus===1?'🟢 Online':'🔴 Offline'})</span>
                </label>
              )) : <p className="no-players-msg">No players available</p>}
            </div>
            <div className="modal-actions"><button className="btn-secondary" onClick={()=>setPublishModal({open:false,solution:null})}>Cancel</button><button className="btn-primary" onClick={confirmPublish} disabled={submitting||!selectedPlayers.length}>{submitting?'Publishing…':`Publish (${selectedPlayers.length})`}</button></div>
          </div>
        </div>
      )}

      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}
export default Solutions;