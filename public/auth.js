import { auth } from './firebase.js'

import {
  onAuthStateChanged,
  signOut
} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js'

// Navigation elements
const profileLink = document.getElementById('profile-link')
const loginLink = document.getElementById('login-link')
const registerLink = document.getElementById('register-link')
const logoutButton = document.getElementById('logout-button')

// Track the current user's authentication state
onAuthStateChanged(auth, (user) => {
  if (user) {
    console.log('Logged in as:', user.displayName)

    if (profileLink) profileLink.hidden = false
    if (loginLink) loginLink.hidden = true
    if (registerLink) registerLink.hidden = true
    if (logoutButton) logoutButton.hidden = false

  } else {
    console.log('No user is currently logged in.')

    if (profileLink) profileLink.hidden = true
    if (loginLink) loginLink.hidden = false
    if (registerLink) registerLink.hidden = false
    if (logoutButton) logoutButton.hidden = true
  }
})

// Log out the current user
export async function logoutUser() {
  try {
    await signOut(auth)
    window.location.href = 'index.html'
  } catch (error) {
    console.error('Logout error:', error.message)
  }
}

// Connect the logout button
if (logoutButton) {
  logoutButton.addEventListener('click', logoutUser)
}