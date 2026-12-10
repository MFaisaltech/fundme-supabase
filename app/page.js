'use client';
import { useEffect, useRef, useState } from 'react';
import { supabase, fmtRs } from '../lib/supabase';

function useCountUp(target) {
  const [val, setVal] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    const from = prev.current;
    const start = performance.now();
    const dur = 900;
    let raf;
    const tick = (t) => {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(from + (target - from) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
      else prev.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return val;
}

export default function Home() {
  const [campaigns, setCampaigns] = useState([]);
  const [raised, setRaised] = useState({});
  const [feed, setFeed] = useState([]);
  const [chip, setChip] = useState(null);
  const titles = useRef({});

  const totalRaised = Object.values(raised).reduce((a, b) => a + b, 0);
  const shownTotal = useCountUp(totalRaised);
  const [pop, setPop] = useState(false);
  const prevTotal = useRef(0);
  useEffect(() => {
    if (prevTotal.current !== 0 && totalRaised > prevTotal.current) {
      setPop(true);
      const t = setTimeout(() => setPop(false), 700);
      return () => clearTimeout(t);
    }
    prevTotal.current = totalRaised;
  }, [totalRaised]);
  useEffect(() => { prevTotal.current = totalRaised; }, [totalRaised]);

  async function load() {
    const { data: cs } = await supabase
      .from('campaigns')
      .select('*')
      .order('created_at', { ascending: false });
    if (cs) {
      setCampaigns(cs);
      cs.forEach((c) => (titles.current[c.id] = c.title));
    }
    const { data: ds } = await supabase
      .from('donations')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(60);
    if (ds) {
      const { data: all } = await supabase.from('donations').select('campaign_id, amount');
      const full = {};
      (all || []).forEach((d) => (full[d.campaign_id] = (full[d.campaign_id] || 0) + d.amount));
      setRaised(full);
      setFeed(ds.slice(0, 25));
    }
  }

  useEffect(() => {
    load();
    const ch = supabase
      .channel('home-live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'donations' }, (payload) => {
        const d = payload.new;
        setRaised((r) => ({ ...r, [d.campaign_id]: (r[d.campaign_id] || 0) + d.amount }));
        setFeed((f) => [{ ...d, fresh: true }, ...f].slice(0, 25));
        setChip(d.amount);
        setTimeout(() => setChip(null), 1900);
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'campaigns' }, () => load())
      .subscribe();
    return () => supabase.removeChannel(ch);
  }, []);

  return (
    <>
      <section className="hero">
        <div className="mega">FundMe<span className="dot">.</span></div>
        <div className="hero-tag">TRANSPARENT MONEY. <em>ACCOUNTABLE IMPACT.</em></div>
        <div className="hero-label">TOTAL RAISED — LIVE</div>
        <div className={`hero-total mono ${pop ? 'pop' : ''}`}>{fmtRs(shownTotal)}</div>
        {chip !== null && <div className="float-chip" key={Date.now()}>+ {fmtRs(chip)}</div>}
        <div className="hero-sub">
          <span className="live-dot" />
          Every donation appears here the second it happens. Nothing hidden.
        </div>
      </section>

      <div className="grid">
        <section>
          <h2 className="section-title">Open campaigns</h2>
          {campaigns.length === 0 && <p className="empty">No campaigns yet — be the first to start one.</p>}
          <div className="cards">
            {campaigns.map((c) => {
              const got = raised[c.id] || 0;
              const pct = Math.min(100, Math.round((got / c.goal) * 100));
              return (
                <a key={c.id} className="card" href={`/campaign/${c.id}`}>
                  {c.verified && <span className="badge">✓ VERIFIED</span>}
                  <h3>{c.title}</h3>
                  <p>{c.story}</p>
                  <div className="progress"><div className="progress-bar" style={{ width: pct + '%' }} /></div>
                  <div className="progress-meta">
                    <span><b className="mono">{fmtRs(got)}</b> raised</span>
                    <span className="mono">{pct}% of {fmtRs(c.goal)}</span>
                  </div>
                </a>
              );
            })}
          </div>
        </section>

        <aside className="feed">
          <h2 className="section-title" style={{ marginBottom: 12 }}>
            <span className="live-dot" /> Live donations
          </h2>
          <div className="feed-list">
            {feed.length === 0 && <p className="empty">Waiting for the first donation…</p>}
            {feed.map((d) => (
              <div key={d.id} className={`feed-item ${d.fresh ? 'fresh' : ''}`}>
                <b>{d.donor_name}</b> donated <b className="mono">{fmtRs(d.amount)}</b>
                {titles.current[d.campaign_id] ? <> to {titles.current[d.campaign_id]}</> : null}
                <div className="when">{new Date(d.created_at).toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</div>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </>
  );
}
