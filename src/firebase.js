import { initializeApp } from "firebase/app";
import { isSupported, getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBydCE97qQPSFzoe9zGayLiU19C36wlsfo",
  authDomain: "credvault-cb7a5.firebaseapp.com",
  projectId: "credvault-cb7a5",
  storageBucket: "credvault-cb7a5.firebasestorage.app",
  messagingSenderId: "240968317706",
  appId: "1:240968317706:web:c779e76e1ee0780f2e98f3",
  measurementId: "G-CPJGSP4LVK"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Analytics only initializes in supported environments (not localhost in some configs)
let analytics = null;
isSupported().then((supported) => {
  if (supported) analytics = getAnalytics(app);
});

export { app, analytics, auth, db };
