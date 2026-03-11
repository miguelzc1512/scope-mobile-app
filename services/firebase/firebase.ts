import { initializeApp } from 'firebase/app';
// @ts-ignore
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
    apiKey: "AIzaSyBYUn15KIEZZPqZJeaQ2DV7mUJMXjl0GlQ",
    authDomain: "scope-c512e.firebaseapp.com",
    projectId: "scope-c512e",
    storageBucket: "scope-c512e.firebasestorage.app",
    messagingSenderId: "347300718158",
    appId: "1:347300718158:web:3ba152754333b615c7051f",
    measurementId: "G-2PJN8LXGWV"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Auth with Persistence
export const auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage)
});

// Initialize Firestore
export const db = getFirestore(app);

// Initialize Storage
export const storage = getStorage(app);

export default app;
