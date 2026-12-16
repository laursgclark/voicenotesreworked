const notesContainer = document.getElementById('admin-notes')
const logoutButton = document.getElementById('admin-logout')

const editSection = document.getElementById('edit-section')
const editForm = document.getElementById('edit-note-form')
const cancelEditButton = document.getElementById('cancel-edit')
const editStatus = document.getElementById('edit-status')

let editingNoteId = null

// Check whether the admin is logged in
async function checkAdmin() {
  try {
    const response = await fetch('/api/admin/me')
    const data = await response.json()

    if (!data.authenticated) {
      window.location.href = '/admin.html'
      return false
    }

    return true
  } catch (error) {
    notesContainer.textContent = 'Could not verify admin login.'
    return false
  }
}

// Load all submitted notes
async function loadNotes() {
  try {
    const response = await fetch('/api/notes')
    const notes = await response.json()

    if (!response.ok) {
      notesContainer.textContent = 'Could not load notes.'
      return
    }

    notesContainer.replaceChildren()

    if (notes.length === 0) {
      notesContainer.textContent = 'No submissions yet.'
      return
    }

    notes.forEach(note => {
      const card = document.createElement('article')
      card.className = 'admin-note-card'

      const title = document.createElement('h2')
      title.textContent = note.song.title

      const artist = document.createElement('p')
      artist.textContent = `Artist: ${note.song.artist}`

      const name = document.createElement('p')
      name.textContent = `From: ${note.displayName || 'Anonymous'}`

      const message = document.createElement('p')
      message.textContent = note.message

      const editButton = document.createElement('button')
      editButton.textContent = 'Edit'
      editButton.addEventListener('click', () => editNote(note))

      const deleteButton = document.createElement('button')
      deleteButton.textContent = 'Delete'
      deleteButton.addEventListener('click', () => deleteNote(note._id))

      card.append(
        title,
        artist,
        name,
        message,
        editButton,
        deleteButton
      )

      notesContainer.appendChild(card)
    })

  } catch (error) {
    notesContainer.textContent = 'Could not connect to the server.'
  }
}

// Open the editing form
function editNote(note) {
  editingNoteId = note._id

  document.getElementById('edit-display-name').value =
    note.displayName || ''

  document.getElementById('edit-message').value =
    note.message

  document.getElementById('edit-song-title').value =
    note.song.title

  document.getElementById('edit-song-artist').value =
    note.song.artist

  document.getElementById('edit-spotify-url').value =
    note.song.spotifyUrl

  editStatus.textContent = ''
  editSection.hidden = false

  editSection.scrollIntoView({
    behavior: 'smooth',
    block: 'start'
  })
}

// Save edited note
editForm.addEventListener('submit', async (event) => {
  event.preventDefault()

  if (!editingNoteId) return

  const updatedNote = {
    displayName: document.getElementById('edit-display-name').value,
    message: document.getElementById('edit-message').value,
    song: {
      title: document.getElementById('edit-song-title').value,
      artist: document.getElementById('edit-song-artist').value,
      spotifyUrl: document.getElementById('edit-spotify-url').value
    }
  }

  editStatus.textContent = 'Saving changes...'

  try {
    const response = await fetch(`/api/notes/${editingNoteId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(updatedNote)
    })

    const data = await response.json()

    if (!response.ok) {
      editStatus.textContent =
        data.message || 'Could not update note.'
      return
    }

    editStatus.textContent = 'Note updated successfully!'

    editingNoteId = null
    editForm.reset()

    await loadNotes()

    setTimeout(() => {
      editSection.hidden = true
    }, 1000)

  } catch (error) {
    editStatus.textContent = 'Could not connect to the server.'
  }
})

// Cancel editing
cancelEditButton.addEventListener('click', () => {
  editingNoteId = null
  editForm.reset()
  editStatus.textContent = ''
  editSection.hidden = true
})

// Delete an existing note
async function deleteNote(id) {
  const confirmed = confirm('Are you sure you want to delete this note?')

  if (!confirmed) return

  try {
    const response = await fetch(`/api/notes/${id}`, {
      method: 'DELETE'
    })

    const data = await response.json()

    if (!response.ok) {
      alert(data.message || 'Could not delete note.')
      return
    }

    if (editingNoteId === id) {
      editingNoteId = null
      editSection.hidden = true
      editForm.reset()
    }

    alert('Note deleted successfully!')
    await loadNotes()

  } catch (error) {
    alert('Could not connect to the server.')
  }
}

// Log out of the admin account
logoutButton.addEventListener('click', async () => {
  try {
    const response = await fetch('/api/admin/logout', {
      method: 'POST'
    })

    if (response.ok) {
      window.location.href = '/admin.html'
    } else {
      alert('Could not log out. Please try again.')
    }
  } catch (error) {
    alert('Could not log out. Please try again.')
  }
})

// Start dashboard
async function startDashboard() {
  const authenticated = await checkAdmin()

  if (authenticated) {
    await loadNotes()
  }
}

startDashboard()