const express = require('express')
const router = express.Router()

const User = require('../models/User')
const requireUser = require('../middleware/requireUser')

// Create a MongoDB profile for a Firebase user
router.post('/profile', requireUser, async (req, res) => {
  try {
    const username = req.body.username?.trim()

    if (!username || username.length > 30) {
      return res.status(400).json({
        message: 'Username must be between 1 and 30 characters.'
      })
    }

    if (!req.user.email) {
      return res.status(400).json({
        message: 'A valid account email is required.'
      })
    }

    const existingUsername = await User.findOne({
    username: username.toLowerCase()
    })

    if (existingUsername) {
    return res.status(409).json({
    message: 'That username is already taken. Please choose another.'
    })
    }

    const existingUser = await User.findOne({
      firebaseUid: req.user.uid
    })

    if (existingUser) {
      return res.status(409).json({
        message: 'A profile already exists for this account.'
      })
    }

    const user = await User.create({
      firebaseUid: req.user.uid,
      username,
      email: req.user.email
    })

    res.status(201).json({
      message: 'Profile created successfully.',
      profile: {
        username: user.username,
        bio: user.bio,
        profileImage: user.profileImage,
        profileVisibility: user.profileVisibility
      }
    })

  } catch (error) {
    console.error('Profile creation error:', error.message)

    if (error.code === 11000) {
    return res.status(409).json({
    message: 'That username is already taken. Please choose another.'
    })
    }

    res.status(500).json({
    message: 'Unable to create profile.'
    })
    }
})


// Retrieve the signed-in user's profile
router.get('/profile', requireUser, async (req, res) => {
  try {
    const user = await User.findOne({
      firebaseUid: req.user.uid
    })

    if (!user) {
      return res.status(404).json({
        message: 'Profile not found.'
      })
    }

    res.json({
      profile: {
        username: user.username,
        profileImage: user.profileImage,
        bio: user.bio,
        profileVisibility: user.profileVisibility
      }
    })

  } catch (error) {
    console.error('Profile retrieval error:', error.message)

    res.status(500).json({
      message: 'Unable to retrieve profile.'
    })
  }
})


// Update the signed-in user's profile
router.put('/profile', requireUser, async (req, res) => {
  try {
    const { username, bio, profileVisibility } = req.body

    if (
      typeof username !== 'string' ||
      !username.trim() ||
      username.trim().length > 30
    ) {
      return res.status(400).json({
        message: 'Username must be between 1 and 30 characters.'
      })
    }

    if (
      typeof bio !== 'string' ||
      bio.length > 160
    ) {
      return res.status(400).json({
        message: 'Bio must be 160 characters or fewer.'
      })
    }

    if (!['public', 'private'].includes(profileVisibility)) {
      return res.status(400).json({
        message: 'Invalid profile visibility setting.'
      })
    }

    const user = await User.findOneAndUpdate(
      { firebaseUid: req.user.uid },
      {
        username: username.trim(),
        bio: bio.trim(),
        profileVisibility
      },
      { new: true, runValidators: true }
    )

    if (!user) {
      return res.status(404).json({
        message: 'Profile not found.'
      })
    }

    res.json({
      message: 'Profile updated successfully.',
      profile: {
        username: user.username,
        bio: user.bio,
        profileVisibility: user.profileVisibility
      }
    })

  } catch (error) {
    console.error('Profile update error:', error.message)

    if (error.code === 11000) {
    return res.status(409).json({
    message: 'That username is already taken. Please choose another.'
    })
    }

    res.status(500).json({
    message: 'Unable to update profile.'
    })
    }
    })

    // Retrieve a public profile by username
    router.get('/public/:username', async (req, res) => {
  try {
    const user = await User.findOne({
      username: req.params.username.toLowerCase(),
      profileVisibility: 'public'
    }).select('username profileImage bio')

    if (!user) {
      return res.status(404).json({
        message: 'Profile not found.'
      })
    }

   res.json({
  profile: {
    username: user.username,
    profileImage: user.profileImage,
    bio: user.bio
  }
})

  } catch (error) {
    console.error('Public profile retrieval error:', error.message)

    res.status(500).json({
      message: 'Unable to retrieve public profile.'
    })
  }
})

module.exports = router