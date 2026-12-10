'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { supabase, fmtRs } from '../../../lib/supabase';

export default function CampaignPage() {
  const { id } = useParams();
  const [campaign, setCampaign] = useState(null);
  const [donations, setDonations] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [user, setUser] = useState(null);
  const [proofTitle, setProofTitle] = useState('');
  const [proofFile, setProofFile] = useState(null);
  const [proofBusy, setProofBusy] = useState(false);

  const raisedTotal = donations.reduce((a, d) => a + d.amount, 0);
  const pct = campaign ? Math.min(100, Math.round((raisedTotal / campaign.goal) * 100)) : 0;
  const isOwner = user && campaign && user.id === campaign.owner_id;

  async function load() {
    const { data: c } = await supabase.from('campaigns').select('*').eq('id', id).single();
    if (c) setCampaign(c);
    const { data: ds } = await supabase.from('donations').select('*').eq('campaign_id', id).order('created_at', { ascending: false });
    if (ds) setDonations(ds);
    const { data: us } = await supabase.from('updates').select('*').eq('campaign_id', id).order('created_at', { ascending: false });
    if (us) setUpdates(us);
  }

  useEffect(() => {
    load();
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const ch = supabase
      .channel('campaign-' + id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'donations', filter: `campaign_id=eq.${id}` },
        (p) => setDonations((d) => [p.new, ...d]))
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'updates', filter: `campaign_id=eq.${id}` },
        (p) => setUpdates((u) => [p.new, ...u]))
      .subscribe();
    return () => supabase.removeChannel(ch);
  }, [id]);

  async function donate(e) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const amt = parseInt(amount, 10);
    if (!amt || amt <= 0) { setMsg({ t: 'err', x: 'Enter a valid amount.' }); setBusy(false); return; }
    const { error } = await supabase.from('donations').insert({
      campaign_id: id,
      donor_name: name.trim() || 'Anonymous',
      amount: amt,
    });
    setBusy(false);
    if (error) setMsg({ t: 'err', x: error.message });
    else { setMsg({ t: 'ok', x: 'Donation recorded — watch it appear live. Thank you!' }); setAmount(''); }
  }

  async function postProof(e) {
    e.preventDefault();
    setProofBusy(true); setMsg(null);
    let imageUrl = null;
    if (proofFile) {
      const path = `${id}/${Date.now()}-${proofFile.name.replace(/\s+/g, '-')}`;
      const { error: upErr } = await supabase.storage.from('evidence').upload(path, proofFile);
      if (upErr) { setMsg({ t: 'err', x: 'Photo upload failed: ' + upErr.message }); setProofBusy(false); return; }
      imageUrl = supabase.storage.from('evidence').getPublicUrl(path).data.publicUrl;
    }
    const { error } = await supabase.from('updates').insert({ campaign_id: id, title: proofTitle, image_url: imageUrl });
    setProofBusy(false);
    if (error) setMsg({ t: 'err', x: error.message });
    else { setMsg({ t: 'ok', x: 'Proof posted — it is now public on this page.' }); setProofTitle(''); setProofFile(null); }
  }

  if (!campaign) return <p className="empty">Loading campaign…</p>;

  return (
    <>
      <div className="campaign-head">
        {campaign.verified && <span className="badge">✓ VERIFIED CAMPAIGN</span>}
        <h1>{campaign.title}</h1>
        <p className="story">{campaign.story}</p>
        <div className="big-numbers">
          <div><div className="num mono">{fmtRs(raisedTotal)}</div><div className="lbl">RAISED</div></div>
          <div><div className="num mono">{fmtRs(campaign.goal)}</div><div className="lbl">GOAL</div></div>
          <div><div className="num mono">{donations.length}</div><div className="lbl">DONATIONS</div></div>
          <div><div className="num mono">{pct}%</div><div className="lbl">FUNDED</div></div>
        </div>
        <div className="progress" style={{ height: 13 }}>
          <div className="progress-bar" style={{ width: pct + '%' }} />
        </div>
      </div>

      <div className="grid">
        <section>
          <h2 className="section-title">Proof of work — where the money went</h2>
          <div className="timeline">
            {updates.length === 0 && <p className="empty">No proof posted yet. When the owner spends funds, the photo evidence appears here — for everyone.</p>}
            {updates.map((u) => (
              <div key={u.id} className="update-item">
                <h4>{u.title}</h4>
                <div className="when">{new Date(u.created_at).toLocaleString('en-PK')}</div>
                {u.image_url && <img src={u.image_url} alt={u.title} />}
              </div>
            ))}
          </div>

          {isOwner && (
            <form className="panel" style={{ marginTop: 22 }} onSubmit={postProof}>
              <h3 style={{ marginBottom: 6 }}>Post proof (owner)</h3>
              <label>What was bought / done?</label>
              <input value={proofTitle} onChange={(e) => setProofTitle(e.target.value)} placeholder="Bought 50 food bags" required />
              <label>Proof photo</label>
              <input type="file" accept="image/*" onChange={(e) => setProofFile(e.target.files[0])} />
              <div className="form-row">
                <button className="btn" disabled={proofBusy}>{proofBusy ? 'Posting…' : 'Post proof publicly'}</button>
              </div>
            </form>
          )}
        </section>

        <aside className="feed" style={{ maxHeight: 'none' }}>
          <h2 className="section-title" style={{ marginBottom: 4 }}>Donate (demo)</h2>
          <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 6 }}>
            Demo donations — no real money moves. The transparency is the product.
          </p>
          <form onSubmit={donate}>
            <label>Your name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Anonymous" />
            <label>Amount (Rs)</label>
            <input type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="500" required />
            <div className="chips">
              {[100, 500, 1000, 2500, 5000].map((v) => (
                <button type="button" key={v} className={`chip ${amount === String(v) ? 'active' : ''}`} onClick={() => setAmount(String(v))}>
                  Rs {v.toLocaleString('en-PK')}
                </button>
              ))}
            </div>
            <div className="form-row">
              <button className="btn" disabled={busy} style={{ width: '100%' }}>{busy ? 'Recording…' : 'Donate now'}</button>
            </div>
          </form>
          {msg && <p className={`msg ${msg.t}`}>{msg.x}</p>}
          <h3 style={{ margin: '22px 0 10px', fontSize: 15 }}>Recent donations</h3>
          <div className="feed-list">
            {donations.slice(0, 12).map((d) => (
              <div key={d.id} className="feed-item">
                <b>{d.donor_name}</b> — <b className="mono">{fmtRs(d.amount)}</b>
                <div className="when">{new Date(d.created_at).toLocaleTimeString('en-PK')}</div>
              </div>
            ))}
            {donations.length === 0 && <p className="empty">No donations yet.</p>}
          </div>
        </aside>
      </div>
    </>
  );
}
