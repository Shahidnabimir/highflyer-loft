import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyActPxNdpNbE7KFBQH_2u_hzvhBW5J8coc',
  authDomain: 'highflyerloft-dcecd.firebaseapp.com',
  projectId: 'highflyerloft-dcecd',
  storageBucket: 'highflyerloft-dcecd.firebasestorage.app',
  messagingSenderId: '146565013311',
  appId: '1:146565013311:web:c72c9c2524b49729763d8a',
  measurementId: 'G-0V54SNQP29',
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache(),
});
