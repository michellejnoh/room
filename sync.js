// Keeps the list in step across devices: sign in with Google, and every change goes to Firestore.
// Merge is per item, newest change wins; removed items leave a tombstone so they stay removed.
import {FIREBASE} from './config.js';

export const syncReady = !!FIREBASE.apiKey;

export function merge(a, b) {
  const gone = {...(a.gone || {})}; for (const [k, t] of Object.entries(b.gone || {})) gone[k] = Math.max(gone[k] || 0, t);
  const by = new Map(); for (const it of [...(a.items || []), ...(b.items || [])]) { const o = by.get(it.id); if (!o || (it.t || 0) > (o.t || 0)) by.set(it.id, it); }
  const items = [...by.values()].filter(it => !(gone[it.id] >= (it.t || 0))).sort((x, y) => (x.at || 0) - (y.at || 0));
  return {items, gone, demo: false};
}

export async function makeSync({get, put, status}) {
  if (!syncReady) return null;
  const F = await import('./vendor/firebase.js');
  const app = F.initializeApp(FIREBASE);
  const auth = F.initializeAuth(app, {persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence], popupRedirectResolver: F.browserPopupRedirectResolver});
  const db = F.initializeFirestore(app, {localCache: F.persistentLocalCache()});
  let user = null, stop = null, timer = 0, last = '';
  const ref = () => F.doc(db, 'lists', user.uid);
  const push = () => { if (!user) return; clearTimeout(timer); timer = setTimeout(() => { const s = get(), body = JSON.stringify({items: s.items, gone: s.gone || {}}); if (body === last) return; last = body; F.setDoc(ref(), {items: s.items, gone: s.gone || {}, at: Date.now()}).catch(e => status(user, 'Could not save to Google: ' + e.code)); }, 600); };
  F.onAuthStateChanged(auth, u => {
    stop?.(); stop = null; user = u; status(u);
    if (!u) return;
    stop = F.onSnapshot(ref(), snap => {
      const local = get(), remote = snap.exists() ? snap.data() : {items: [], gone: {}};
      // the example items are only for an empty room: the saved list replaces them
      const mine = local.demo ? {items: [], gone: {}} : local, m = merge(mine, remote);
      last = JSON.stringify({items: remote.items || [], gone: remote.gone || {}});
      put(m); if (JSON.stringify({items: m.items, gone: m.gone}) !== last) push();
    }, e => status(u, 'Sync stopped: ' + e.code));
  });
  return {
    signIn: () => F.signInWithPopup(auth, new F.GoogleAuthProvider()).catch(e => { if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') status(null, 'Sign-in failed: ' + e.code); }),
    signOut: () => F.signOut(auth),
    push,
  };
}
