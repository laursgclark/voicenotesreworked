const optionalUser = require('../middleware/optionalUser')
const express = require('express')
const mongoose = require('mongoose')
const Note = require('../models/Note')
const User = require('../models/User')
const containsProhibitedWords = require('../moderation')
const requireAdmin = require('../middleware/requireAdmin')
const requireUser = require('../middleware/requireUser')

const rateLimitModule = require('express-rate-limit')
const rateLimit = rateLimitModule.rateLimit || rateLimitModule

const router = express.Router()

// Limit public submissions to 3 per IP every 24 hours
const submissionLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000,
  limit: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'You have reached the submission limit. Please try again in 24 hours.'
  }
})

// Validate Spotify track URLs
function validateSpotifyUrl(url) {
  try {
    const parsedUrl = new URL(url)

    const match = parsedUrl.pathname.match(
      /^\/track\/([a-zA-Z0-9]{22})\/?$/
    )

    return (
      parsedUrl.protocol === 'https:' &&
      parsedUrl.hostname === 'open.spotify.com' &&
      match
    )
  } catch {
    return null
  }
}

// Check all text fields for prohibited language
function hasProhibitedContent(displayName, message, song) {
  const textFields = [
    displayName || '',
    message || '',
    song?.title || '',
    song?.artist || ''
  ]

  return textFields.some(field => containsProhibitedWords(field))
}


// CREATE: Submit a new note
router.post('/', submissionLimiter, optionalUser, async (req, res) => {
  try {
    const {
      displayName,
      customDisplayName,
      authorPreference,
      message,
      song
    } = req.body || {}

    // Validate submission fields
    if (
      (displayName !== undefined &&
        (typeof displayName !== 'string' || displayName.length > 30)) ||

      (customDisplayName !== undefined &&
        (typeof customDisplayName !== 'string' || customDisplayName.trim().length > 30)) ||

      typeof message !== 'string' ||
      !message.trim() ||
      message.trim().length > 500 ||

      !song ||
      typeof song !== 'object' ||
      typeof song.title !== 'string' ||
      !song.title.trim() ||
      song.title.trim().length > 150 ||

      typeof song.artist !== 'string' ||
      !song.artist.trim() ||
      song.artist.trim().length > 100 ||

      typeof song.spotifyUrl !== 'string'
    ) {
      return res.status(400).json({
        message: 'Please check your submission fields and try again.'
      })
    }

    // Check author preference for signed-in users
    if (
      req.user &&
      !['username', 'custom', 'anonymous'].includes(authorPreference)
    ) {
      return res.status(400).json({
        message: 'Please select a valid author preference.'
      })
    }

    // Require a custom name when selected
    if (
      req.user &&
      authorPreference === 'custom' &&
      !customDisplayName?.trim()
    ) {
      return res.status(400).json({
        message: 'Please enter a custom name.'
      })
    }

    // Check for prohibited language
    const submittedName = req.user && authorPreference === 'custom'
      ? customDisplayName
      : displayName

    if (hasProhibitedContent(submittedName, message, song)) {
      return res.status(400).json({
        message: 'Your submission contains prohibited language.'
      })
    }

    // Validate Spotify URL
    const spotifyMatch = validateSpotifyUrl(song.spotifyUrl)

    if (!spotifyMatch) {
      return res.status(400).json({
        message: 'Please provide a valid Spotify track URL.'
      })
    }

    const spotifyId = spotifyMatch[1]

    // Set account ownership and author display
    let firebaseUid = null
    let finalDisplayName = displayName?.trim() || ''
    let finalAuthorPreference = 'anonymous'

    if (req.user) {
      const user = await User.findOne({
        firebaseUid: req.user.uid
      })

      if (!user) {
        return res.status(404).json({
          message: 'User profile not found.'
        })
      }

      firebaseUid = req.user.uid
      finalAuthorPreference = authorPreference

      if (authorPreference === 'username') {
        finalDisplayName = user.username
      } else if (authorPreference === 'custom') {
        finalDisplayName = customDisplayName.trim()
      } else {
        finalDisplayName = ''
      }
    }

    // Create new note
    const newNote = new Note({
      firebaseUid,
      authorPreference: finalAuthorPreference,
      displayName: finalDisplayName,
      message: message.trim(),

      song: {
        title: song.title.trim(),
        artist: song.artist.trim(),
        spotifyUrl: song.spotifyUrl,
        spotifyId
      }
    })

    const savedNote = await newNote.save()

    // Never return private account ownership information
    const responseNote = savedNote.toObject()
    delete responseNote.firebaseUid

    res.status(201).json(responseNote)

  } catch (error) {
    console.error('Create note error:', error.message)

    res.status(400).json({
      message: 'Could not create note. Please check your submission.'
    })
  }
})


// READ: Retrieve all notes
router.get('/', async (req, res) => {
  try {
    const notes = await Note.find()
  .sort({ createdAt: -1 })
  .lean()

    // Find public profiles belonging to note authors
    const firebaseUids = [
      ...new Set(
        notes
          .filter(note =>
            note.firebaseUid &&
            note.authorPreference === 'username'
          )
          .map(note => note.firebaseUid)
      )
    ]

    const publicUsers = await User.find({
      firebaseUid: { $in: firebaseUids },
      profileVisibility: 'public'
    }).select('firebaseUid username').lean()

    const publicUserMap = new Map(
      publicUsers.map(user => [user.firebaseUid, user.username])
    )

    // Display the correct author preference
const safeNotes = notes.map(note => {
  const safeNote = { ...note }

  if (note.firebaseUid) {
  if (note.authorPreference === 'username') {
    safeNote.displayName =
      publicUserMap.get(note.firebaseUid) || 'Anonymous'
  } else if (note.authorPreference === 'custom') {
    safeNote.displayName = note.displayName || 'Anonymous'
  } else {
    safeNote.displayName = 'Anonymous'
  }
}

  delete safeNote.firebaseUid

  return safeNote
})

    res.json(safeNotes)

  } catch (error) {
    console.error('Retrieve notes error:', error.message)

    res.status(500).json({
      message: 'Could not retrieve notes'
    })
  }
})

// READ: Retrieve notes belonging to the signed-in user
router.get('/mine', requireUser, async (req, res) => {
  try {
    const notes = await Note.find({
      firebaseUid: req.user.uid
    })
      .sort({ createdAt: -1 })
      .lean()

    // Never expose Firebase account ownership
    const safeNotes = notes.map(note => {
      const safeNote = { ...note }
      delete safeNote.firebaseUid
      return safeNote
    })

    res.json(safeNotes)

  } catch (error) {
    console.error('Retrieve user notes error:', error.message)

    res.status(500).json({
      message: 'Could not retrieve your notes.'
    })
  }
})

// READ: Retrieve submissions from a public profile
router.get('/public/:username', async (req, res) => {
  try {
    const user = await User.findOne({
      username: req.params.username.toLowerCase(),
      profileVisibility: 'public'
    }).select('firebaseUid username')

    if (!user) {
      return res.status(404).json({
        message: 'Profile not found.'
      })
    }

    const notes = await Note.find({
      firebaseUid: user.firebaseUid
    })
      .sort({ createdAt: -1 })
      .lean()

    const safeNotes = notes.map(note => {
      const safeNote = { ...note }

      if (note.authorPreference === 'username') {
  safeNote.displayName = user.username
} else if (note.authorPreference === 'custom') {
  safeNote.displayName = note.displayName || 'Anonymous'
} else {
  safeNote.displayName = 'Anonymous'
}

      delete safeNote.firebaseUid

      return safeNote
    })

    res.json(safeNotes)

  } catch (error) {
    console.error('Public profile submissions error:', error.message)

    res.status(500).json({
      message: 'Unable to retrieve public submissions.'
    })
  }
})


// READ: Retrieve one note
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid note ID'
      })
    }

    const note = await Note.findById(req.params.id).lean()

    if (!note) {
      return res.status(404).json({
        message: 'Note not found'
      })
    }

    // Check current profile visibility
    if (note.firebaseUid) {
      if (note.authorPreference === 'username') {
        const user = await User.findOne({
          firebaseUid: note.firebaseUid,
          profileVisibility: 'public'
        }).select('username').lean()

        note.displayName = user
          ? user.username
          : 'Anonymous'

      } else if (note.authorPreference === 'custom') {
        note.displayName = note.displayName || 'Anonymous'

      } else {
        note.displayName = 'Anonymous'
      }
    }

    // Never expose account ownership
    delete note.firebaseUid

    res.json(note)

  } catch (error) {
    console.error('Retrieve note error:', error)

    res.status(500).json({
      message: 'Could not retrieve note',
      error: error.message
    })
  }
})

// UPDATE: Edit an existing note (admin only)
router.put('/:id', requireAdmin, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid note ID'
      })
    }

    const { displayName, message, song } = req.body || {}

    // Validate all fields
    if (
      (displayName !== undefined &&
        (typeof displayName !== 'string' || displayName.length > 30)) ||

      typeof message !== 'string' ||
      !message.trim() ||
      message.trim().length > 500 ||

      !song ||
      typeof song !== 'object' ||
      typeof song.title !== 'string' ||
      !song.title.trim() ||
      song.title.trim().length > 150 ||

      typeof song.artist !== 'string' ||
      !song.artist.trim() ||
      song.artist.trim().length > 100 ||

      typeof song.spotifyUrl !== 'string'
    ) {
      return res.status(400).json({
        message: 'Please check your submission fields and try again.'
      })
    }

    // Check for prohibited content
    if (hasProhibitedContent(displayName, message, song)) {
      return res.status(400).json({
        message: 'Your submission contains prohibited language.'
      })
    }

    // Validate Spotify track URL
    const spotifyMatch = validateSpotifyUrl(song.spotifyUrl)

    if (!spotifyMatch) {
      return res.status(400).json({
        message: 'Please provide a valid Spotify track URL.'
      })
    }

    const spotifyId = spotifyMatch[1]

    const updatedNote = await Note.findByIdAndUpdate(
      req.params.id,
      {
        displayName: displayName || '',
        message: message.trim(),
        song: {
          title: song.title.trim(),
          artist: song.artist.trim(),
          spotifyUrl: song.spotifyUrl,
          spotifyId
        }
      },
      {
        new: true,
        runValidators: true
      }
    )

    if (!updatedNote) {
      return res.status(404).json({
        message: 'Note not found'
      })
    }

    res.json(updatedNote)
  } catch (error) {
    console.error('Update note error:', error.message)

    res.status(400).json({
      message: 'Could not update note. Please check your submission.'
    })
  }
})

// UPDATE: Edit a note belonging to the signed-in user
router.put('/mine/:id', requireUser, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid note ID'
      })
    }

    const { message, song } = req.body || {}

    // Validate fields
    if (
      typeof message !== 'string' ||
      !message.trim() ||
      message.trim().length > 500 ||

      !song ||
      typeof song.title !== 'string' ||
      !song.title.trim() ||
      song.title.trim().length > 150 ||

      typeof song.artist !== 'string' ||
      !song.artist.trim() ||
      song.artist.trim().length > 100 ||

      typeof song.spotifyUrl !== 'string'
    ) {
      return res.status(400).json({
        message: 'Please check your submission fields and try again.'
      })
    }

    // Check prohibited content
    if (hasProhibitedContent('', message, song)) {
      return res.status(400).json({
        message: 'Your submission contains prohibited language.'
      })
    }

    // Validate Spotify URL
    const spotifyMatch = validateSpotifyUrl(song.spotifyUrl)

    if (!spotifyMatch) {
      return res.status(400).json({
        message: 'Please provide a valid Spotify track URL.'
      })
    }

    // Update only a note owned by this user
    const updatedNote = await Note.findOneAndUpdate(
      {
        _id: req.params.id,
        firebaseUid: req.user.uid
      },
      {
        message: message.trim(),
        song: {
          title: song.title.trim(),
          artist: song.artist.trim(),
          spotifyUrl: song.spotifyUrl,
          spotifyId: spotifyMatch[1]
        }
      },
      {
        new: true,
        runValidators: true
      }
    )

    if (!updatedNote) {
      return res.status(404).json({
        message: 'Note not found or you do not have permission to edit it.'
      })
    }

    const safeNote = updatedNote.toObject()
    delete safeNote.firebaseUid

    res.json(safeNote)

  } catch (error) {
    console.error('User note update error:', error.message)

    res.status(400).json({
      message: 'Could not update your note.'
    })
  }
})

// DELETE: Remove a note belonging to the signed-in user
router.delete('/mine/:id', requireUser, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid note ID'
      })
    }

    const deletedNote = await Note.findOneAndDelete({
      _id: req.params.id,
      firebaseUid: req.user.uid
    })

    if (!deletedNote) {
      return res.status(404).json({
        message: 'Note not found or you do not have permission to delete it.'
      })
    }

    res.json({
      message: 'Your note was successfully deleted.'
    })

  } catch (error) {
    console.error('User note delete error:', error.message)

    res.status(500).json({
      message: 'Could not delete your note.'
    })
  }
})

// DELETE: Remove a note (admin only)
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid note ID'
      })
    }

    const deletedNote = await Note.findByIdAndDelete(req.params.id)

    if (!deletedNote) {
      return res.status(404).json({
        message: 'Note not found'
      })
    }

    res.json({
      message: 'Note successfully deleted'
    })
  } catch (error) {
    res.status(500).json({
      message: 'Could not delete note'
    })
  }
})

module.exports = router