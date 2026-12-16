import { auth } from './firebase.js'

import {
  createUserWithEmailAndPassword,
  updateProfile
} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js'

// Registration form
const registerForm = document.getElementById('register-form')
const registerStatus = document.getElementById('register-status')

// Create account and MongoDB profile
registerForm.addEventListener('submit', async (event) => {
  event.preventDefault()

  const username = document.getElementById('username').value.trim()
  const email = document.getElementById('email').value.trim()
  const password = document.getElementById('password').value
  const confirmPassword = document.getElementById('confirm-password').value

  if (password !== confirmPassword) {
    registerStatus.textContent = 'Passwords do not match.'
    return
  }

  registerStatus.textContent = 'Creating your account...'

  try {
    // Create Firebase account
    const userCredential = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    )

    const user = userCredential.user

    // Set Firebase username
    await updateProfile(user, {
      displayName: username
    })

    // Get Firebase authentication token
    const token = await user.getIdToken()

    // Create MongoDB profile
    const response = await fetch('/api/users/profile', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ username })
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Unable to create profile.')
    }

    window.location.href = 'index.html'

  } catch (error) {
    registerStatus.textContent = error.message
  }
})