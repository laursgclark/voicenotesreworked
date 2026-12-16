const express = require('express')
const bcrypt = require('bcryptjs')
const { rateLimit } = require('express-rate-limit')
const router = express.Router()

if (
  !process.env.ADMIN_USERNAME ||
  !process.env.ADMIN_PASSWORD_HASH
) {
  throw new Error('Admin credentials are missing.')
}

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    message: 'Too many login attempts. Please try again later.'
  }
})

// ADMIN LOGIN

router.post('/login', loginLimiter, async (req, res) => {
  try {
    const { username, password } = req.body

    if (
      typeof username !== 'string' ||
      typeof password !== 'string' ||
      !username ||
      !password
    ) {
      return res.status(400).json({
        message: 'Username and password are required.'
      })
    }

    const usernameMatch =
      username === process.env.ADMIN_USERNAME

    const passwordMatch = await bcrypt.compare(
      password,
      process.env.ADMIN_PASSWORD_HASH || ''
    )

    if (!usernameMatch || !passwordMatch) {
      return res.status(401).json({
        message: 'Invalid username or password.'
      })
    }

    // Create a fresh session after successful login

    req.session.regenerate(error => {
      if (error) {
        return res.status(500).json({
          message: 'Could not create login session.'
        })
      }

      req.session.isAdmin = true

      req.session.save(error => {
        if (error) {
          return res.status(500).json({
            message: 'Could not save login session.'
          })
        }

        res.json({
          message: 'Admin login successful.'
        })
      })
    })

  } catch (error) {
    res.status(500).json({
      message: 'Login failed.'
    })
  }
})


// CHECK LOGIN STATUS

router.get('/me', (req, res) => {
  res.json({
    authenticated: req.session?.isAdmin === true
  })
})


// ADMIN LOGOUT

router.post('/logout', (req, res) => {
  req.session.destroy(error => {
    if (error) {
      return res.status(500).json({
        message: 'Could not log out.'
      })
    }

    res.clearCookie('voicenotes.sid', {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production'
    })

    res.json({
      message: 'Logged out successfully.'
    })
  })
})

module.exports = router