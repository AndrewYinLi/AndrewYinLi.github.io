import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js';
import { getAuth, signInAnonymously } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js';
import {
  getDatabase, ref, query, orderByChild, limitToLast, onValue, push, update, increment, serverTimestamp, runTransaction
} from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-database.js';
import { chatResponse } from './chat.js';

const config = {
  projectId: 'andrew-sandcastle-chat',
  appId: '1:771071015582:web:5e874a0d10e8402c15d98f',
  apiKey: 'AIzaSyBCQuI6rzxjUC1NX6Z6bMhaRn6ZLtSEfS0',
  databaseURL: 'https://andrew-sandcastle-chat-default-rtdb.firebaseio.com'
};

const day = 86400000;

// Chat and the shared easel use the same anonymous session.
async function connect() {
  const app = initializeApp(config);
  const auth = getAuth(app);
  const db = getDatabase(app);
  const { user: { uid } } = await signInAnonymously(auth);
  return { db, uid };
}

const session = connect();

export async function connectPainting(render, onError) {
  const { db } = await session;
  const painting = ref(db, 'painting');
  // Wait for the first snapshot so a fill always uses the actual picture.
  await new Promise((resolve, reject) => {
    let ready = false;
    onValue(painting, snapshot => {
      render(snapshot.val() ?? {});
      ready = true;
      resolve();
    }, error => ready ? onError() : reject(error));
  });
  return merge => runTransaction(painting, merge);
}

export async function connectChat(render, onError) {
  const { db, uid } = await session;
  const messages = ref(db, 'messages');
  const usage = ref(db, 'lastPost/' + uid);
  let offset = 0, connected = false, lastPost;
  onValue(ref(db, '.info/serverTimeOffset'), snap => { offset = snap.val() || 0; });
  onValue(ref(db, '.info/connected'), snap => { connected = snap.val(); });
  await new Promise((resolve, reject) => {
    onValue(usage, snap => {
      lastPost = snap.val();
      resolve();
    }, reject);
  });
  onValue(query(messages, orderByChild('at'), limitToLast(50)), snapshot => {
    const rows = [];
    snapshot.forEach(item => {
      rows.push({ ...item.val(), id: item.key });
    });
    render(rows);
  }, onError);

  async function send(text, name) {
    if (!connected) throw new Error('Chat is reconnecting. Try again in a moment.');
    const today = Math.floor((Date.now() + offset) / day) * day;
    const count = lastPost?.at >= today ? lastPost.count : 0;
    if (count >= 50) throw new Error('Daily limit reached. Chat resets at midnight UTC.');
    const id = push(messages).key;
    const response = chatResponse(text, id);
    const at = serverTimestamp();
    // Rules require both records in one write and check the count against server time.
    await update(ref(db), {
      ['messages/' + id]: { uid, name: name || null, text: response.text, at },
      ['lastPost/' + uid]: { id, at, count: count ? increment(1) : 1 }
    }).catch(() => { throw new Error('Message not sent. Please try again.'); });
    return response;
  }
  return { uid, send };
}
