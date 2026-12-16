function verifySameOrigin(req, res, next) {
  const origin = req.get('origin')
  const expectedOrigin = `${req.protocol}://${req.get('host')}`

  if (!origin || origin !== expectedOrigin) {
    return res.status(403).json({
      message: 'Request origin not allowed.'
    })
  }

  next()
}

module.exports = verifySameOrigin