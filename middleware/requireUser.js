const { auth } = require('../config/firebase-admin')

// Verify Firebase user authentication
async function requireUser(req, res, next) {
  try {
    const authorization = req.headers.authorization

    if (!authorization || !authorization.startsWith('Bearer ')) {
      return res.status(401).json({
        message: 'Authentication required.'
      })
    }

    const token = authorization.slice(7).trim()

if (!token) {
  return res.status(401).json({
    message: 'Authentication required.'
  })
}

    const decodedToken = await auth.verifyIdToken(token)

    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email || null
    }

    next()

  } catch (error) {
    return res.status(401).json({
      message: 'Invalid or expired authentication token.'
    })
  }
}

module.exports = requireUser