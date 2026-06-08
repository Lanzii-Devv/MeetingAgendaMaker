import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { getFirestore, collection, addDoc, query, where, getDocs, deleteDoc, doc, orderBy } from "firebase/firestore";

// PASTE YOUR firebaseConfig HERE (from Step 1)
const firebaseConfig = {
  apiKey: "AIzaSyDsmelFlmAaHhJHANLEWUNS1zCHhqyw0Lg",
  authDomain: "meeting-agenda-maker.firebaseapp.com",
  projectId: "meeting-agenda-maker",
  storageBucket: "meeting-agenda-maker.firebasestorage.app",
  messagingSenderId: "892230434732",
  appId: "1:892230434732:web:78f526930aef2d66588409"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

// Helper functions for Firestore
export const saveAgenda = async (userId, agendaData) => {
  return await addDoc(collection(db, "users", userId, "agendas"), {
    ...agendaData,
    createdAt: new Date().toISOString()
  });
};

export const getUserAgendas = async (userId) => {
  const q = query(
    collection(db, "users", userId, "agendas"),
    orderBy("createdAt", "desc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

export const deleteAgenda = async (userId, agendaId) => {
  await deleteDoc(doc(db, "users", userId, "agendas", agendaId));
};