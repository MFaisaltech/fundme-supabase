'use client';
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

export default function CreatePage() {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [title, setTitle] = useState('');
  const [story, setStory] = useState('');
  const [goal, setGoal] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user || null));
    return () => sub.subscription.unsubscribe();
  }, []);

  async function auth(mode) {
    setBusy(true); setMsg(null);
    const fn = mode === 'up' ? supabase.auth.signUp.bind(supabase.auth) : supabase.auth.signInWithPassword.bind(supabase.auth);
    const { data, error } = await fn({ email, password });
    setBusy(false);
    if (error) setMsg({ t: 'err', x: error.message });
    else if (data.user) setMsg({ t: 'ok', x: 'Signed in. Now create your campaign below.' });
    else setMsg({ t: 'ok', x: 'Check your email to confirm, then sign in.' });
  }

  async function create(e) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const { data, error } = await supabase
      .from('campaigns')
      .insert({ owner_id: user.id, title, story, goal: parseInt(goal, 10) })
      .select()
      .single();
    setBusy(false);
    if (error) setMsg({ t: 'err', x: error.message });
    else window.location.href = `/campaign/${data.id}`;
  }

  return (
    <div style={{ maxWidth: 620, margin: '0 auto' }}>
      <h1 style={{ fontSize: 32, marginBottom: 8 }}>Start a campaign</h1>
      <p style={{ color: 'var(--muted)', marginBottom: 24, lineHeight: 1.6 }}>
        Every donation to your campaign is public and live. When you spend the money,
        you post photo proof on the same page — for everyone to see.
      </p>

      {!user ? (
        <div className="panel">
          <h3 style={{ marginBottom: 4 }}>Sign in first</h3>
          <label>Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          <label>Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
          <div className="form-row">
            <button className="btn" disabled={busy} onClick={() => auth('in')}>Sign in</button>
            <button className="btn btn-ghost" disabled={busy} onClick={() => auth('up')}>Create account</button>
          </div>
          {msg && <p className={`msg ${msg.t}`}>{msg.x}</p>}
        </div>
      ) : (
        <form className="panel" onSubmit={create}>
          <p style={{ color: 'var(--muted)', fontSize: 13.5 }}>Signed in as {user.email}</p>
          <label>Campaign title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Flood Relief Peshawar — FundMe" required />
          <label>Story — why are you raising, and for whom?</label>
          <textarea value={story} onChange={(e) => setStory(e.target.value)} placeholder="Two or three lines. Donors read this before they give." required />
          <label>Goal (Rs)</label>
          <input type="number" min="1" value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="100000" required />
          <div className="form-row">
            <button className="btn" disabled={busy}>{busy ? 'Publishing…' : 'Publish campaign — live instantly'}</button>
            <button type="button" className="btn btn-ghost" onClick={() => supabase.auth.signOut()}>Sign out</button>
          </div>
          {msg && <p className={`msg ${msg.t}`}>{msg.x}</p>}
        </form>
      )}
    </div>
  );
}
