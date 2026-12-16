const { auth } = require('../config/firebase-admin')

// Allow guests while identifying authenticated users
async function optionalUser(req, res, next) {
  try {
    const authorization = req.headers.authorization

    if (!authorization) {
      return next()
    }

    if (!authorization.startsWith('Bearer ')) {
      return res.status(401).json({
        message: 'Invalid authentication token.'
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

module.exports = optionalUser