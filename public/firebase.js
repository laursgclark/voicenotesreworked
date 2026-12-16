import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js'
import { getAuth } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js'

const firebaseConfig = {
  apiKey: "AIzaSyA3QYB0Krsg3_5YSlyKQXkseQq-UUpmaJM",
  authDomain: "voicenotes-44b41.firebaseapp.com",
  projectId: "voicenotes-44b41",
  storageBucket: "voicenotes-44b41.firebasestorage.app",
  messagingSenderId: "1079088502614",
  appId: "1:1079088502614:web:297559f466172b151028f7"
};

const app = initializeApp(firebaseConfig)

export const auth = getAuth(app)