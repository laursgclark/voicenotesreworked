import { auth } from './firebase.js'

import {
  onAuthStateChanged,
  updateProfile,
  signOut
} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js'

// Profile elements
const usernameElement = document.getElementById('profile-username')
const bioElement = document.getElementById('profile-bio')
const visibilityElement = document.getElementById('profile-visibility')
const statusElement = document.getElementById('profile-status')
const recoverButton = document.getElementById('recover-profile-button')

// Profile collection elements
const submissionsElement = document.getElementById('my-profile-submissions')
const favouritesElement = document.getElementById('my-profile-favourites')
const favouritesStatusElement = document.getElementById('profile-favourites-status')

// Submission editing elements
const editSection = document.getElementById('edit-submission-section')
const editSubmissionForm = document.getElementById('edit-submission-form')

const editTitle = document.getElementById('edit-song-title')
const editArtist = document.getElementById('edit-artist')
const editSpotifyUrl = document.getElementById('edit-spotify-url')
const editMessage = document.getElementById('edit-message')

const cancelEditButton = document.getElementById('cancel-edit')

let selectedNoteId = null

// Open the submission editing form
function openEditForm(note) {
  selectedNoteId = note._id

  editTitle.value = note.song.title
  editArtist.value = note.song.artist
  editSpotifyUrl.value = note.song.spotifyUrl
  editMessage.value = note.message

  editSection.hidden = false
  editSection.scrollIntoView({ behavior: 'smooth' })
}

// Delete a submission from the profile
async function deleteProfileSubmission(id, user) {
  const confirmed = window.confirm(
    'Are you sure you want to delete this submission? This cannot be undone.'
  )

  if (!confirmed) return

  statusElement.textContent = 'Deleting submission...'

  try {
    const token = await user.getIdToken()

    const response = await fetch(
      `/api/notes/mine/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Unable to delete submission.')
    }

    await loadProfileSubmissions(user)
    statusElement.textContent = 'Your submission has been deleted!'

  } catch (error) {
    statusElement.textContent = error.message
  }
}

const editButton = document.getElementById('edit-profile-button')
const editForm = document.getElementById('edit-profile-form')

const usernameInput = document.getElementById('edit-username')
const bioInput = document.getElementById('edit-bio')
const visibilityInput = document.getElementById('edit-visibility')

let currentUser = null

// Load the signed-in user's submissions
async function loadProfileSubmissions(user) {
  submissionsElement.textContent = 'Loading your submissions...'

  try {
    const token = await user.getIdToken()

    const response = await fetch('/api/notes/mine', {
      headers: {
        Authorization: `Bearer ${token}`
      }
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Unable to load submissions.')
    }

    submissionsElement.replaceChildren()

    if (data.length === 0) {
      submissionsElement.textContent = 'You have not shared any notes yet.'
      return
    }

    data.forEach(note => {
      const card = document.createElement('article')
      card.className = 'favourite-card'

      const title = document.createElement('h2')
      title.textContent = note.song.title

      const artist = document.createElement('p')
      artist.textContent = note.song.artist

      const message = document.createElement('p')
      message.textContent = note.message

      const player = document.createElement('iframe')
      player.src = `https://open.spotify.com/embed/track/${encodeURIComponent(note.song.spotifyId)}`
      player.width = '100%'
      player.height = '152'
      player.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture'
      player.loading = 'lazy'
      player.title = `Spotify player for ${note.song.title}`

      // Edit submission button
    const editButton = document.createElement('button')
    editButton.textContent = 'Edit Submission'
    editButton.type = 'button'

    editButton.addEventListener('click', () => {
    openEditForm(note)
    })

    // Delete submission button
    const deleteButton = document.createElement('button')
    deleteButton.textContent = 'Delete Submission'
    deleteButton.type = 'button'

    deleteButton.addEventListener('click', () => {
  deleteProfileSubmission(note._id, user)
    })

    card.append(title, artist, message, player, editButton, deleteButton)
      submissionsElement.appendChild(card)
    })

  } catch (error) {
    submissionsElement.textContent = error.message
  }
}

// Save edits to a submission
editSubmissionForm.addEventListener('submit', async (event) => {
  event.preventDefault()

  if (!currentUser || !selectedNoteId) return

  statusElement.textContent = 'Saving changes...'

  try {
    const token = await currentUser.getIdToken()

    const response = await fetch(
      `/api/notes/mine/${encodeURIComponent(selectedNoteId)}`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          message: editMessage.value.trim(),
          song: {
            title: editTitle.value.trim(),
            artist: editArtist.value.trim(),
            spotifyUrl: editSpotifyUrl.value.trim()
          }
        })
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Unable to update submission.')
    }

    editSection.hidden = true
    selectedNoteId = null
    editSubmissionForm.reset()

    await loadProfileSubmissions(currentUser)

    statusElement.textContent = 'Your submission has been updated!'

  } catch (error) {
    statusElement.textContent = error.message
  }
})

// Cancel submission editing
cancelEditButton.addEventListener('click', () => {
  editSection.hidden = true
  selectedNoteId = null
  editSubmissionForm.reset()
})

// Load the signed-in user's favourites
async function loadProfileFavourites(user) {
  favouritesStatusElement.textContent = 'Loading your favourites...'

  try {
    const token = await user.getIdToken()

    const response = await fetch('/api/favourites', {
      headers: {
        Authorization: `Bearer ${token}`
      }
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Unable to load favourites.')
    }

    favouritesElement.replaceChildren()
    favouritesStatusElement.textContent = ''

    if (data.favourites.length === 0) {
      favouritesStatusElement.textContent = 'You have not saved any favourites yet.'
      return
    }

    data.favourites.forEach(favourite => {
      const card = document.createElement('article')
      card.className = 'favourite-card'

      const title = document.createElement('h2')
      title.textContent = favourite.title

      const artist = document.createElement('p')
      artist.textContent = favourite.artist

      const player = document.createElement('iframe')
      player.src = `https://open.spotify.com/embed/track/${encodeURIComponent(favourite.spotifyId)}`
      player.width = '100%'
      player.height = '152'
      player.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture'
      player.loading = 'lazy'
      player.title = `Spotify player for ${favourite.title}`

      // Remove favourite button
    const removeButton = document.createElement('button')
    removeButton.textContent = 'Remove Favourite'
    removeButton.type = 'button'

    removeButton.addEventListener('click', () => {
    removeProfileFavourite(favourite._id, user)
})

card.append(title, artist, player, removeButton)
      favouritesElement.appendChild(card)
    })

  } catch (error) {
  favouritesStatusElement.textContent = error.message
    }
}

// Display profile information
function displayProfile(profile) {
  usernameElement.textContent = profile.username
  bioElement.textContent = profile.bio || 'No bio added yet.'

  visibilityElement.textContent =
    `Profile visibility: ${profile.profileVisibility}`
}

// Load signed-in user's profile
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = 'login.html'
    return
  }

  currentUser = user
  statusElement.textContent = 'Loading your profile...'

  try {
    const token = await user.getIdToken()

    const response = await fetch('/api/users/profile', {
      headers: {
        Authorization: `Bearer ${token}`
      }
    })

    const data = await response.json()

    if (response.status === 404) {
  statusElement.textContent =
    'Your account exists, but your profile needs to be restored.'

  recoverButton.hidden = false
  return
}

if (!response.ok) {
  throw new Error(data.message || 'Unable to load profile.')
}

    displayProfile(data.profile)
    loadProfileSubmissions(user)
    loadProfileFavourites(user)
    // Remove a favourite from My Profile
async function removeProfileFavourite(id, user) {
  if (!window.confirm('Remove this song from your favourites?')) return

  favouritesStatusElement.textContent = 'Removing favourite...'

  try {
    const token = await user.getIdToken()

    const response = await fetch(
      `/api/favourites/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Unable to remove favourite.')
    }

    await loadProfileFavourites(user)
    favouritesStatusElement.textContent = 'Favourite removed!'

  } catch (error) {
    statusElement.textContent = error.message
  }
}

    usernameInput.value = data.profile.username
    bioInput.value = data.profile.bio || ''
    visibilityInput.value = data.profile.profileVisibility

    statusElement.textContent = ''

  } catch (error) {
    statusElement.textContent = error.message
  }
})

// Show or hide editing form
editButton.addEventListener('click', () => {
  editForm.hidden = !editForm.hidden
})

// Save profile changes
editForm.addEventListener('submit', async (event) => {
  event.preventDefault()

  if (!currentUser) return

  statusElement.textContent = 'Saving changes...'

  try {
    const token = await currentUser.getIdToken()

    const response = await fetch('/api/users/profile', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        username: usernameInput.value.trim(),
        bio: bioInput.value.trim(),
        profileVisibility: visibilityInput.value
      })
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Unable to update profile.')
    }

    // Update Firebase display name
    await updateProfile(currentUser, {
      displayName: data.profile.username
    })

    displayProfile(data.profile)

    statusElement.textContent = 'Profile updated successfully!'
    editForm.hidden = true

  } catch (error) {
    statusElement.textContent = error.message
  }
})

// Restore a missing MongoDB profile
recoverButton.addEventListener('click', async () => {
  if (!currentUser) return

  recoverButton.disabled = true
  statusElement.textContent = 'Restoring your profile...'

  try {
    const token = await currentUser.getIdToken()

    const response = await fetch('/api/users/profile', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        username: 'laursgc'
      })
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Unable to restore profile.')
    }

    await updateProfile(currentUser, {
      displayName: 'laursgc'
    })

    displayProfile(data.profile)

    usernameInput.value = data.profile.username
    bioInput.value = data.profile.bio || ''
    visibilityInput.value = data.profile.profileVisibility

    recoverButton.hidden = true
    statusElement.textContent = 'Your profile has been restored!'

  } catch (error) {
    statusElement.textContent = error.message
    recoverButton.disabled = false
  }
})

// Log out from the profile page
const logoutButton = document.getElementById('logout-button')

logoutButton.addEventListener('click', async () => {
  try {
    await signOut(auth)
    window.location.href = 'index.html'
  } catch (error) {
    statusElement.textContent = 'Unable to log out. Please try again.'
  }
})