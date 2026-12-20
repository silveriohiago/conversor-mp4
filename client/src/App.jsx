
import { useState } from 'react';

const API = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export default function App() {
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [related, setRelated] = useState(null);

  async function download() {
    setBusy('download'); setError('');
    try {
      const res = await fetch(`${API}/api/download`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({url}) });
      if (!res.ok) throw new Error((await res.json().catch(()=>({}))).error || 'Falha no download');
      const blob = await res.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'video-facebook.mp4'; a.click();
      URL.revokeObjectURL(a.href);
    } catch (e) { setError(e.message); } finally { setBusy(''); }
  }

  async function searchRelated() {
    setBusy('related'); setError(''); setRelated(null);
    try {
      const res = await fetch(`${API}/api/related`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({url}) });
      const data = await res.json().catch(()=>({}));
      if (!res.ok) throw new Error(data.error || 'Falha na pesquisa');
      setRelated(data);
    } catch (e) { setError(e.message); } finally { setBusy(''); }
  }

  return (
    <main>
      <h1>Conversor Facebook / Instagram</h1>
      <p>Cole o link de um reel/vídeo do Facebook. Cada botão faz só a sua função.</p>
      <input value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://www.facebook.com/reel/..." />
      <div className="actions">
        <button onClick={download} disabled={!url || busy}>{busy==='download' ? 'Baixando…' : 'Baixar MP4'}</button>
        <button onClick={searchRelated} disabled={!url || busy}>{busy==='related' ? 'Pesquisando…' : 'Pesquisar relacionados'}</button>
      </div>
      {error && <p className="error">{error}</p>}
      {related && (
        <section>
          <h2>Parecidos no Instagram</h2>
          {related.source?.title && <p>Vídeo: <strong>{related.source.title}</strong>{related.source.uploader ? ` · ${related.source.uploader}` : ''}</p>}
          {related.results.length === 0 && <p>Nenhum relacionado encontrado.</p>}
          {related.results.map((r,i)=>(
            <article key={r.url+i}>
              <div className="row"><a href={r.url} target="_blank" rel="noreferrer">{r.title || r.url}</a><span className="badge">{r.similarity}% similar</span></div>
              <div className="bar"><span style={{width:`${r.similarity}%`}}/></div>
              <small>{r.reasons.join(' · ')}</small>
              {r.similarity > 85 && <strong> Pode ser o mesmo vídeo</strong>}
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
