// Demo mode: used automatically while config.js still has placeholder values.
// Everything is stored in THIS browser only. Not for the real vote.
window.demoClient = function () {
  const KEY = 'rtb-demo', A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const names = ['Mr Teens Ball','Mrs Teens Ball','Teenager of the Year','The Rising Star (13-15)','Outstanding Talent',
    'Fashion Icon (Male)','Fashion Icon (Female)','Faith and Commitment','The Act of Service'];
  let s; try { s = JSON.parse(localStorage.getItem(KEY)); } catch {}
  s = s || { open: false, cats: names.map((name, i) => ({ id: i + 1, name })), noms: [], codes: [], votes: [], nid: 1 };
  const sync = () => { try { const x = JSON.parse(localStorage.getItem(KEY)); if (x) s = x; } catch {} };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
  const norm = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const fail = message => ({ data: null, error: { message } });
  const listeners = []; let signedIn = false;
  const bar = document.createElement('div');
  bar.textContent = 'DEMO MODE: anyone can open this dashboard, and votes are saved only in this browser. Connect the database in config.js for the real vote.';
  bar.style.cssText = 'background:#b3261e;color:#fff;text-align:center;padding:6px 40px 6px 10px;font:600 13px Inter,sans-serif;position:sticky;top:0;z-index:9';
  document.body.prepend(bar);

  const rpc = {
    get_ballot({ p_code }) {
      if (!s.codes.some(c => c.code === norm(p_code))) return fail('That code is not valid.');
      if (!s.open) return fail('Voting is not open right now.');
      const c = norm(p_code);
      return { data: s.cats.map(k => ({ id: k.id, name: k.name,
        voted: s.votes.some(v => v.code === c && v.category_id === k.id),
        nominees: s.noms.filter(n => n.category_id === k.id).sort((a, b) => a.name.localeCompare(b.name)).map(({ id, name }) => ({ id, name })) })) };
    },
    cast_votes({ p_code, p_choices }) {
      const c = norm(p_code);
      if (!s.codes.some(x => x.code === c)) return fail('That code is not valid.');
      if (!s.open) return fail('Voting is not open right now.');
      const picks = Object.entries(p_choices);
      if (s.votes.some(v => v.code === c)) return fail('This code has already voted.');
      if (s.cats.some(k => s.noms.some(n => n.category_id === k.id) && !(k.id in p_choices))) return fail('Please choose a nominee in every category.');
      for (const [k, n] of picks)
        if (!s.noms.some(x => x.id === +n && x.category_id === +k)) return fail('A selected nominee is no longer available. Reload and try again.');
      picks.forEach(([k, n]) => s.votes.push({ code: c, category_id: +k, nominee_id: +n })); save();
      return { data: picks.length };
    },
    is_admin: () => ({ data: true }),
    generate_codes({ p_count, p_label }) {
      if (!(p_count >= 1 && p_count <= 2000)) return fail('Choose between 1 and 2000 codes');
      for (let i = 0; i < p_count;) {
        let c = ''; for (let j = 0; j < 8; j++) c += A[Math.floor(Math.random() * A.length)];
        if (!s.codes.some(x => x.code === c)) { s.codes.push({ code: c, label: p_label || '' }); i++; }
      }
      save(); return { data: p_count };
    },
    get_results: () => ({ data: s.cats.flatMap(k => s.noms.filter(n => n.category_id === k.id)
      .map(n => ({ category_id: k.id, category: k.name, nominee: n.name, total: s.votes.filter(v => v.nominee_id === n.id).length }))
      .sort((a, b) => b.total - a.total || a.nominee.localeCompare(b.nominee))) }),
    code_status: () => ({ data: s.codes.map(c => ({ ...c, categories_voted: s.votes.filter(v => v.code === c.code).length })) })
  };

  const table = name => {
    let op = 'select', payload, filt = [], one = false;
    const run = () => {
      sync();
      const hit = r => filt.every(([k, v]) => r[k] === v);
      if (name === 'settings') {
        if (op === 'update') { s.open = payload.voting_open; save(); return { data: null, error: null }; }
        return { data: { voting_open: s.open }, error: null };
      }
      if (name === 'categories') return { data: s.cats, error: null };
      if (op === 'insert') {
        for (const r of payload) if (s.noms.some(n => n.category_id === r.category_id && n.name === r.name))
          return { data: null, error: { message: `"${r.name}" is already in this category.` } };
        payload.forEach(r => s.noms.push({ id: s.nid++, ...r })); save(); return { data: null, error: null };
      }
      if (op === 'delete') {
        const id = filt[0][1];
        if (s.votes.some(v => v.nominee_id === id)) return { data: null, error: { code: '23503', message: 'has votes' } };
        s.noms = s.noms.filter(n => n.id !== id); save(); return { data: null, error: null };
      }
      return { data: s.noms.slice().sort((a, b) => a.name.localeCompare(b.name)), error: null };
    };
    const q = { select() { return q; }, insert(r) { op = 'insert'; payload = r; return q; },
      update(v) { op = 'update'; payload = v; return q; }, delete() { op = 'delete'; return q; },
      eq(k, v) { filt.push([k, v]); return q; }, order() { return q; }, single() { one = true; return q; },
      then(a, b) { return Promise.resolve(run()).then(a, b); } };
    return q;
  };
  return {
    rpc: async (fn, args) => { sync(); return rpc[fn](args || {}); },
    from: table,
    auth: {
      onAuthStateChange(f) { listeners.push(f); f('INITIAL', signedIn ? {} : null); },
      async signInWithPassword() { signedIn = true; listeners.forEach(f => f('SIGNED_IN', {})); return { error: null }; },
      async signOut() { signedIn = false; }
    }
  };
};
