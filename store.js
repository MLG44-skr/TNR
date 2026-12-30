// Magazyn danych: w artefakcie Claude prywatna baza użytkownika, poza nim localStorage.
// Dane to kilka dokumentów: "main", "log-RRRR-MM" i "note-<id>", żeby żaden nie puchł bez końca.
const Store = (() => {
  const PREFIX = 'rozped:';
  const timers = {}, chains = {}, pending = {};
  let col = null, onError = () => {};

  const local = {
    load() {
      const out = {};
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k.startsWith(PREFIX)) out[k.slice(PREFIX.length)] = JSON.parse(localStorage.getItem(k));
        }
      } catch (e) { onError(e); }
      return out;
    },
    write(key, val) {
      try {
        if (val === null) localStorage.removeItem(PREFIX + key);
        else localStorage.setItem(PREFIX + key, JSON.stringify(val));
      } catch (e) { onError(e); }
    }
  };

  function readRemote() {
    // Czekamy na potwierdzoną odpowiedź bazy, żeby nie nadpisać danych pustym startem.
    return new Promise((resolve, reject) => {
      let unsub = null, done = false;
      const finish = (fn, v) => {
        if (done) return;
        done = true; clearTimeout(t); if (unsub) unsub(); fn(v);
      };
      const t = setTimeout(() => finish(reject, new Error('timeout')), 15000);
      unsub = col.onSnapshot(s => {
        if (s.metadata.fromCache) return;
        finish(resolve, Object.fromEntries(s.docs.map(d => [d.id, JSON.parse(JSON.stringify(d.data()))])));
      }, e => finish(reject, e));
      if (done) unsub();
    });
  }

  function flush(key) {
    clearTimeout(timers[key]);
    delete timers[key];
    if (!(key in pending)) return;
    chains[key] = (chains[key] || Promise.resolve()).then(async () => {
      if (!(key in pending)) return;
      const val = pending[key];
      delete pending[key];
      try {
        if (val === null) await col.doc(key).delete();
        else await col.doc(key).set(val);
      } catch (e) { onError(e); }
    });
  }

  return {
    async init(errorHandler) {
      onError = errorHandler;
      if (!window.claude?.use) return { data: local.load(), where: 'local' };
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      const uid = db && user ? await user.id() : null;
      if (!uid) return { data: local.load(), where: 'local' };
      col = db.collection('data/users/' + uid);
      return { data: await readRemote(), where: 'cloud' };
    },
    save(key, val) {
      const copy = val === null ? null : JSON.parse(JSON.stringify(val));
      if (!col) return local.write(key, copy);
      pending[key] = copy;
      clearTimeout(timers[key]);
      timers[key] = setTimeout(() => flush(key), 700);
    },
    flushAll() { Object.keys(pending).forEach(flush); }
  };
})();
