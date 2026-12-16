const express = require('express')
const mongoose = require('mongoose')
const router = express.Router()

const Favourite = require('../models/Favourite')
const User = require('../models/User')
const requireUser = require('../middleware/requireUser')

// Validate Spotify track URLs
function validateSpotifyUrl(url) {
  return /^https:\/\/open\.spotify\.com\/track\/[A-Za-z0-9]{22}\/?(?:\?.*)?$/.test(url)
}

// Retrieve favourites from a public profile
router.get('/public/:username', async (req, res) => {
  try {
    const user = await User.findOne({
      username: req.params.username.toLowerCase(),
      profileVisibility: 'public'
    })

    if (!user) {
      return res.status(404).json({
        message: 'Profile not found.'
      })
    }

    const favourites = await Favourite.find({
      firebaseUid: user.firebaseUid
    })
    .select('-firebaseUid')
    .sort({ createdAt: -1 })

    res.json({ favourites })

  } catch (error) {
    console.error('Public favourites retrieval error:', error.message)

    res.status(500).json({
      message: 'Unable to retrieve public favourites.'
    })
  }
})

// Retrieve the signed-in user's favourites
router.get('/', requireUser, async (req, res) => {
  try {
    const favourites = await Favourite.find({
      firebaseUid: req.user.uid
    }).sort({ createdAt: -1 })

    const safeFavourites = favourites.map(favourite => {
  const safeFavourite = favourite.toObject()
  delete safeFavourite.firebaseUid
  return safeFavourite
    })

    res.json({ favourites: safeFavourites })

  } catch (error) {
    console.error('Favourite retrieval error:', error.message)

    res.status(500).json({
      message: 'Unable to retrieve favourites.'
    })
  }
})

// Add a song to favourites
router.post('/', requireUser, async (req, res) => {
  try {
    const { title, artist, spotifyUrl } = req.body

    if (
      typeof title !== 'string' ||
      !title.trim() ||
      title.trim().length > 150
    ) {
      return res.status(400).json({
        message: 'A valid song title is required.'
      })
    }

    if (
      typeof artist !== 'string' ||
      !artist.trim() ||
      artist.trim().length > 100
    ) {
      return res.status(400).json({
        message: 'A valid artist name is required.'
      })
    }

    if (
      typeof spotifyUrl !== 'string' ||
      !validateSpotifyUrl(spotifyUrl)
    ) {
      return res.status(400).json({
        message: 'A valid Spotify track URL is required.'
      })
    }

    const spotifyId = spotifyUrl.match(
      /\/track\/([A-Za-z0-9]{22})/
    )[1]

    const favourite = await Favourite.create({
      firebaseUid: req.user.uid,
      title: title.trim(),
      artist: artist.trim(),
      spotifyUrl,
      spotifyId
    })

    const safeFavourite = favourite.toObject()
    delete safeFavourite.firebaseUid

    res.status(201).json({
  message: 'Song added to favourites.',
  favourite: safeFavourite
    })

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'This song is already in your favourites.'
      })
    }

    console.error('Favourite creation error:', error.message)

    res.status(500).json({
      message: 'Unable to add favourite.'
    })
  }
})

// Remove a favourite
router.delete('/:id', requireUser, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid favourite ID.'
      })
    }

    const favourite = await Favourite.findOneAndDelete({
      _id: req.params.id,
      firebaseUid: req.user.uid
    })

    if (!favourite) {
      return res.status(404).json({
        message: 'Favourite not found.'
      })
    }

    res.json({
      message: 'Favourite removed successfully.'
    })

  } catch (error) {
    console.error('Favourite deletion error:', error.message)

    res.status(500).json({
      message: 'Unable to remove favourite.'
    })
  }
})

module.exports = router