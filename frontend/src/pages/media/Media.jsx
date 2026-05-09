import React, { useState, useEffect, useCallback } from 'react';
import { FolderOpen, Upload, Trash2, RefreshCw, File, Image, Film, X } from 'lucide-react';
import { getAllMedia, uploadMedia, deleteMedia } from '../../api/media.api';
import '../home/Home.css';
import '../solutions/Solutions.css';
import './Media.css';

function getFileType(name = '', type = '') {
  const n = (name + type).toLowerCase();
  if (/jpg|jpeg|png|gif|bmp|webp|svg|image/.test(n)) return 'image';
  if (/mp4|avi|mov|wmv|mkv|video/.test(n)) return 'video';
  return 'default';
}
function formatSize(b) {
  if (!b) return '—';
  if (b >= 1048576) return (b / 1048576).toFixed(1) + ' MB';
  if (b >= 1024) return (b / 1024).toFixed(1) + ' KB';
  return b + ' B';
}
const icons = { image: <Image size={22}/>, video: <Film size={22}/>, default: <File size={22}/> };

function Media() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [showUpload, setShowUpload] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [delModal, setDelModal] = useState({ open: false, item: null });
  const [deleting, setDeleting] = useState(false);

  const notify = (msg, type='success') => { setToast({msg,type}); setTimeout(()=>setToast(null),3000); };

  const fetch = useCallback(async () => {
    setLoading(true); setError(null);
    try { 
      const r = await getAllMedia(); 
      // Ensure we use the array from response.data or response
      const data = r?.data || r || [];
      setList(Array.isArray(data) ? data : []); 
    }
    catch (err) { 
      console.error(err);
      setError('Failed to load media'); 
    }
    finally { setLoading(false); }
  }, []);
  
  useEffect(() => { fetch(); }, [fetch]);

  const onUpload = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData(); fd.append('file', file); fd.append('name', file.name);
      await uploadMedia(fd); notify('Uploaded!'); setShowUpload(false); fetch();
    } catch (err) { 
      const msg = err?.response?.data?.message || 'Upload failed';
      notify(msg,'error'); 
    }
    finally { setUploading(false); }
  };

  const onDelete = async () => {
    const itemId = delModal.item?.id || delModal.item?._id;
    if (!itemId) { notify('Invalid Item','error'); return; }
    
    setDeleting(true);
    try { 
      await deleteMedia(itemId); 
      notify('Deleted!'); 
      setDelModal({open:false,item:null}); 
      fetch(); 
    }
    catch (err) { 
      notify('Delete failed','error'); 
    }
    finally { setDeleting(false); }
  };

  return (
    <div className="media-page">
      <div className="media-header">
        <div className="header-content"><h1>Media Library</h1><p>Upload and manage media files (Cloudinary)</p></div>
        <div className="header-actions">
          <button className="btn-primary" onClick={fetch}><RefreshCw size={16}/></button>
          <button className="btn-primary" onClick={()=>setShowUpload(true)}><Upload size={16}/> Upload</button>
        </div>
      </div>
      <div className="media-container">
        {error && <div className="error-state"><p>{error}</p></div>}
        {loading ? <div className="loading-container"><div className="spinner"/><p>Loading…</p></div>
        : list.length > 0 ? (
          <div className="media-grid">
            {list.map(item => {
              const ft = getFileType(item.name, item.type);
              const itemId = item.id || item._id;
              // Check if URL is absolute (Cloudinary) or relative (local)
              const displayUrl = item.url?.startsWith('http') ? item.url : `http://localhost:5000${item.url}`;
              
              return (
                <div key={itemId} className="media-card">
                  <div className={`media-card-preview ${ft}`}>
                    {ft==='image' && item.url && <img src={displayUrl} alt={item.name} onError={e=>{e.target.style.display='none'}}/>}
                    <div className="media-type-icon">{icons[ft]}</div>
                  </div>
                  <div className="media-card-info">
                    <h4 title={item.name}>{item.name}</h4>
                    <p>{formatSize(item.size)}</p>
                  </div>
                  <div className="media-card-actions">
                    <button className="action-button delete" onClick={()=>setDelModal({open:true,item})}><Trash2 size={14}/></button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : !error && (
          <div className="empty-state-full">
            <FolderOpen size={56} className="empty-icon"/><h2>No Media</h2><p>Upload your first file to Cloudinary</p>
            <button className="btn-primary" onClick={()=>setShowUpload(true)}><Upload size={16}/> Upload</button>
          </div>
        )}
      </div>

      {showUpload && (
        <div className="modal-overlay" onClick={()=>!uploading&&setShowUpload(false)}>
          <div className="modal-content" onClick={e=>e.stopPropagation()}>
            <div className="modal-header"><h3>Upload Media</h3><button className="modal-close" onClick={()=>setShowUpload(false)}><X size={18}/></button></div>
            <div className="upload-dropzone">
              <Upload size={40}/><p>Click or drag a file</p>
              <input type="file" accept="image/*,video/*,.pdf" onChange={onUpload} disabled={uploading}/>
              {uploading && <div className="upload-progress"><div className="spinner"/><span>Uploading…</span></div>}
            </div>
          </div>
        </div>
      )}

      {delModal.open && (
        <div className="modal-overlay" onClick={()=>setDelModal({open:false,item:null})}>
          <div className="modal-content" onClick={e=>e.stopPropagation()}>
            <div className="modal-header"><h3>Delete</h3><button className="modal-close" onClick={()=>setDelModal({open:false,item:null})}><X size={18}/></button></div>
            <p className="modal-body-text">Delete "<strong>{delModal.item?.name}</strong>"?</p>
            <div className="modal-actions">
              <button className="btn-secondary" onClick={()=>setDelModal({open:false,item:null})}>Cancel</button>
              <button className="btn-primary delete-confirm" onClick={onDelete} disabled={deleting}>{deleting?'Deleting…':'Delete'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}
export default Media;
