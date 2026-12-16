import { auth } from './firebase.js'

import {
  signInWithEmailAndPassword
} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js'

// Login form
const loginForm = document.getElementById('login-form')
const loginStatus = document.getElementById('login-status')

// Log in existing user
loginForm.addEventListener('submit', async (event) => {
  event.preventDefault()

  const email = document.getElementById('email').value.trim()
  const password = document.getElementById('password').value

  loginStatus.textContent = 'Logging in...'

  try {
    await signInWithEmailAndPassword(auth, email, password)

    window.location.href = 'index.html'

  } catch (error) {
    loginStatus.textContent = error.message
  }
})