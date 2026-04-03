import { initializeApp, getApps } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDZBK9_Rhz_SYiHEsoSDgNhtgNCYappWD0",
  authDomain: "spotif-3be17.firebaseapp.com",
  projectId: "spotif-3be17",
  storageBucket: "spotif-3be17.firebasestorage.app",
  messagingSenderId: "538337619090",
  appId: "1:538337619090:web:8fe005be7aefc27d974a4b",
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();