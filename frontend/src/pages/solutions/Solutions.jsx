import React, { useState, useEffect, useCallback } from 'react';
import { Briefcase, Edit3, Trash2, Plus, X, Send } from 'lucide-react';
import { getAllSolutions, createSolution, updateSolution, deleteSolution } from '../../api/solutions.api';
import { getAllPlayers } from '../../api/players.api';
import { publishNow } from '../../api/scheduling.api';
import '../home/Home.css';
import './Solutions.css';

const typeLabels = { 1: 'Regular', 5: 'Ultra-long-screen', 6: 'Splicing Screen' };
const emptyForm = { programName: '', programCreateType: '1', programWidth: '1920', programHeight: '1080' };

function Solutions() {
  const [solutions, setSolutions] = useState([]);
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [createModal, setCreateModal] = useState(false);
  const [editModal, setEditModal] = useState({ open: false, solution: null });
  const [deleteModal, setDeleteModal] = useState({ open: false, solution: null });
  const [publishModal, setPublishModal] = useState({ open: false, solution: null });
  const [form, setForm] = useState(emptyForm);
  const [selectedPlayers, setSelectedPlayers] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const showToast = (msg, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const handleField = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [solRes, playerRes] = await Promise.allSettled([getAllSolutions(), getAllPlayers()]);
      if (solRes.status === 'fulfilled') setSolutions(solRes.value?.data || []);
      else setError('Failed to load solutions');
      if (playerRes.status === 'fulfilled') {
        const d = playerRes.value?.data;
        setPlayers(d?.rows || d?.data || []);
      }
    } catch { setError('Failed to load data'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const submitCreate = async () => {
    if (!form.programName.trim()) return showToast('Name is required', 'error');
    setSubmitting(true);
    try {
      await createSolution({ programName: form.programName.trim(), programCreateType: Number(form.programCreateType), programWidth: Number(form.programWidth) || 1920, programHeight: Number(form.programHeight) || 1080 });
      showToast('Solution created!');
      setCreateModal(false); setForm(emptyForm); fetchData();
    } catch { showToast('Failed to create', 'error'); }
    finally { setSubmitting(false); }
  };

  const openEdit = (sol) => { setForm({ programName: sol.programName || '', programCreateType: String(sol.programCreateType || 1), programWidth: String(sol.programWidth || 1920), programHeight: String(sol.programHeight || 1080) }); setEditModal({ open: true, solution: sol }); };
  const submitEdit = async () => {
    if (!form.programName.trim()) return showToast('Name is required', 'error');
    setSubmitting(true);
    try {
      await updateSolution(editModal.solution.id, { programName: form.programName.trim(), programCreateType: Number(form.programCreateType), programWidth: Number(form.programWidth) || 1920, programHeight: Number(form.programHeight) || 1080 });
      showToast('Solution updated!');
      setEditModal({ open: false, solution: null }); setForm(emptyForm); fetchData();
    } catch { showToast('Failed to update', 'error'); }
    finally { setSubmitting(false); }
  };

  const confirmDelete = async () => {
    setSubmitting(true);
    try { await deleteSolution(deleteModal.solution.id); showToast('Deleted!'); setDeleteModal({ open: false, solution: null }); fetchData(); }
    catch { showToast('Failed to delete', 'error'); }
    finally { setSubmitting(false); }
  };

  const openPublish = (sol) => { setSelectedPlayers([]); setPublishModal({ open: true, solution: sol }); };
  const togglePlayer = (pid) => setSelectedPlayers((prev) => prev.includes(pid) ? prev.filter((x) => x !== pid) : [...prev, pid]);
  const confirmPublish = async () => {
    if (!selectedPlayers.length) return showToast('Select at least one player', 'error');
    setSubmitting(true);
    try { await publishNow(publishModal.solution.id, selectedPlayers); showToast('Published!'); setPublishModal({ open: false, solution: null }); fetchData(); }
    catch { showToast('Failed to publish', 'error'); }
    finally { setSubmitting(false); }
  };

  const renderFormModal = (title, onSubmit, onClose, btnText) => (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header"><h3>{title}</h3><button className="modal-close" onClick={onClose}><X size={18} /></button></div>
        <div className="form-grid">
          <label className="form-field full-width"><span>Name *</span><input type="text" name="programName" value={form.programName} onChange={handleField} placeholder="Solution name" /></label>
          <label className="form-field"><span>Type</span><select name="programCreateType" value={form.programCreateType} onChange={handleField}><option value="1">Regular</option><option value="5">Ultra-long</option><option value="6">Splicing</option></select></label>
          <label className="form-field"><span>Width</span><input type="number" min="1" name="programWidth" value={form.programWidth} onChange={handleField} /></label>
          <label className="form-field"><span>Height</span><input type="number" min="1" name="programHeight" value={form.programHeight} onChange={handleField} /></label>
        </div>
        <div className="modal-actions"><button className="btn-secondary" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={onSubmit} disabled={submitting}>{submitting ? 'Saving…' : btnText}</button></div>
      </div>
    </div>
  );

  return (
    <div className="solutions-page">
      <div className="solutions-header">
        <div className="header-content"><h1>All Solutions</h1><p>Create and manage your display solutions</p></div>
        <button className="btn-primary" onClick={() => { setForm(emptyForm); setCreateModal(true); }}><Plus size={16} /> New Solution</button>
      </div>
      <div className="solutions-container">
        {error && <div className="error-state"><p>{error}</p></div>}
        {loading ? (
          <div className="loading-container"><div className="spinner" /><p>Loading solutions…</p></div>
        ) : solutions.length > 0 ? (
          <div className="solutions-table-wrapper">
            <table className="solutions-table">
              <thead><tr><th>Name</th><th>Type</th><th>Resolution</th><th>Status</th><th>Created</th><th>Actions</th></tr></thead>
              <tbody>
                {solutions.map((sol) => (
                  <tr key={sol.id}>
                    <td className="name-cell">{sol.programName}</td>
                    <td>{typeLabels[sol.programCreateType] || 'Regular'}</td>
                    <td>{sol.programWidth}×{sol.programHeight}</td>
                    <td><span className={`sched-status ${sol.status || 'draft'}`}>{sol.status || 'draft'}</span></td>
                    <td>{new Date(sol.createdAt).toLocaleDateString()}</td>
                    <td className="actions-cell">
                      <button className="action-button publish" onClick={() => openPublish(sol)} title="Publish"><Send size={14} /></button>
                      <button className="action-button edit" onClick={() => openEdit(sol)} title="Edit"><Edit3 size={14} /></button>
                      <button className="action-button delete" onClick={() => setDeleteModal({ open: true, solution: sol })} title="Delete"><Trash2 size={14} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : !error && (
          <div className="empty-state-full">
            <Briefcase size={56} className="empty-icon" /><h2>No Solutions</h2><p>Create your first solution</p>
            <button className="btn-primary" onClick={() => { setForm(emptyForm); setCreateModal(true); }}><Plus size={16} /> Create</button>
          </div>
        )}
      </div>

      {createModal && renderFormModal('Create Solution', submitCreate, () => setCreateModal(false), 'Create')}
      {editModal.open && renderFormModal('Edit Solution', submitEdit, () => setEditModal({ open: false, solution: null }), 'Save')}

      {deleteModal.open && (
        <div className="modal-overlay" onClick={() => setDeleteModal({ open: false, solution: null })}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3>Delete Solution</h3><button className="modal-close" onClick={() => setDeleteModal({ open: false, solution: null })}><X size={18} /></button></div>
            <p className="modal-body-text">Delete "<strong>{deleteModal.solution?.programName}</strong>"? This cannot be undone.</p>
            <div className="modal-actions"><button className="btn-secondary" onClick={() => setDeleteModal({ open: false, solution: null })}>Cancel</button><button className="btn-primary delete-confirm" onClick={confirmDelete} disabled={submitting}>{submitting ? 'Deleting…' : 'Delete'}</button></div>
          </div>
        </div>
      )}

      {publishModal.open && (
        <div className="modal-overlay" onClick={() => setPublishModal({ open: false, solution: null })}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3>Publish to Players</h3><button className="modal-close" onClick={() => setPublishModal({ open: false, solution: null })}><X size={18} /></button></div>
            <p className="modal-body-text">Publish "<strong>{publishModal.solution?.programName}</strong>" — select players:</p>
            <div className="player-select-list">
              {players.length > 0 ? players.map((p) => (
                <label key={p.playerId} className={`player-select-item ${selectedPlayers.includes(p.playerId) ? 'selected' : ''}`}>
                  <input type="checkbox" checked={selectedPlayers.includes(p.playerId)} onChange={() => togglePlayer(p.playerId)} />
                  <span>{p.name} ({p.onlineStatus === 1 ? '🟢 Online' : '🔴 Offline'})</span>
                </label>
              )) : <p className="no-players-msg">No players available</p>}
            </div>
            <div className="modal-actions"><button className="btn-secondary" onClick={() => setPublishModal({ open: false, solution: null })}>Cancel</button><button className="btn-primary" onClick={confirmPublish} disabled={submitting || !selectedPlayers.length}>{submitting ? 'Publishing…' : `Publish (${selectedPlayers.length})`}</button></div>
          </div>
        </div>
      )}

      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}

export default Solutions;