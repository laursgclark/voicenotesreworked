import { auth } from './firebase.js'

import {
  sendPasswordResetEmail
} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js'

// Password reset form
const resetForm = document.getElementById('reset-form')
const resetStatus = document.getElementById('reset-status')

// Send password reset email
resetForm.addEventListener('submit', async (event) => {
  event.preventDefault()

  const email = document.getElementById('email').value.trim()

  resetStatus.textContent = 'Sending reset link...'

  try {
    await sendPasswordResetEmail(auth, email)

    resetStatus.textContent =
      'If an account exists for this email, a reset link has been sent.'

  } catch (error) {
    resetStatus.textContent = error.message
  }
})