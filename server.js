require('dotenv').config()

const express = require('express')
const mongoose = require('mongoose')
const path = require('path')
const session = require('express-session')
const MongoStore = require('connect-mongo').default

const app = express()
const verifySameOrigin = require('./middleware/verifySameOrigin')
const PORT = process.env.PORT || 3000

// Validate session security configuration
if (
  !process.env.SESSION_SECRET ||
  process.env.SESSION_SECRET.length < 32
) {
  throw new Error('SESSION_SECRET must be at least 32 characters long.')
}

const notesRoutes = require('./routes/notes')
const adminRoutes = require('./routes/admin')
const usersRoutes = require('./routes/users')
const favouritesRoutes = require('./routes/favourites')

// PARSE JSON REQUESTS

app.set('trust proxy', 1)
app.use(express.json())

// ADMIN SESSION CONFIGURATION

app.use(session({
  name: 'voicenotes.sid',

  secret: process.env.SESSION_SECRET,

  resave: false,
  saveUninitialized: false,

  store: MongoStore.create({
    mongoUrl: process.env.MONGODB_URI,
    collectionName: 'sessions'
  }),

  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000
  }
}))

// API ROUTES

app.use('/api/admin', verifySameOrigin, adminRoutes)
app.use('/api/notes', notesRoutes)
app.use('/api/users', usersRoutes)
app.use('/api/favourites', favouritesRoutes)

app.use(express.static(path.join(__dirname, 'public')))

// Test API route
app.get('/api/test', (req, res) => {
  res.json({
    message: 'Song Guestbook API is running!'
  })
})

// Connect to MongoDB Atlas
mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('Connected to MongoDB Atlas!')

    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`)
    })
  })
  .catch(error => {
    console.error('MongoDB connection error:', error.message)
  })
