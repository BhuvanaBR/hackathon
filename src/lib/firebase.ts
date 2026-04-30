import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
// Using initializeFirestore with forceLongPolling to avoid websocket issues in some environments
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
}, firebaseConfig.firestoreDatabaseId);

export const auth = getAuth(app);

async function testConnection() {
  try {
    // Attempt to fetch a non-existent doc from server to verify connectivity
    await getDocFromServer(doc(db, 'test', 'connection'));
    console.log("Firestore connection verified.");
  } catch (error: any) {
    if (error.code === 'unavailable') {
      console.error("Firestore is UNAVAILABLE. This usually means the browser cannot reach Google's servers. Check your network or firewall.");
    } else if (error.message && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration or internet connection. The client is offline.");
    } else {
      console.warn("Firestore connection check info:", error.code || error.message);
    }
  }
}

testConnection();
