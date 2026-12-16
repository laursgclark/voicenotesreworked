// Page elements
const usernameElement = document.getElementById('public-username')
const bioElement = document.getElementById('public-bio')
const imageElement = document.getElementById('public-profile-image')
const statusElement = document.getElementById('public-profile-status')
const submissionsElement = document.getElementById('public-submissions')
const favouritesElement = document.getElementById('public-favourites')

// Get the username from the page URL
const params = new URLSearchParams(window.location.search)
const username = params.get('username')

// Load a public profile
async function loadPublicProfile() {
  if (!username) {
    usernameElement.textContent = 'Profile not found'
    statusElement.textContent = 'No username was provided.'
    return
  }

  try {
    const response = await fetch(
      `/api/users/public/${encodeURIComponent(username)}`
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Unable to load this profile.')
    }

    const profile = data.profile

    usernameElement.textContent = profile.username
    bioElement.textContent = profile.bio || ''

    if (profile.profileImage) {
      const image = document.createElement('img')
      image.src = profile.profileImage
      image.alt = `${profile.username}'s profile picture`
      imageElement.appendChild(image)
    }

    document.title = `${profile.username} | voicenotes`

  } catch (error) {
    usernameElement.textContent = 'Profile unavailable'
    statusElement.textContent = error.message
  }
}

loadPublicProfile()
loadPublicSubmissions()
loadPublicFavourites()

// Load favourites belonging to a public profile
async function loadPublicFavourites() {
  favouritesElement.textContent = 'Loading favourites...'

  try {
    const response = await fetch(
      `/api/favourites/public/${encodeURIComponent(username)}`
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Unable to load favourites.')
    }

    favouritesElement.replaceChildren()

    if (data.favourites.length === 0) {
      favouritesElement.textContent = 'No favourites yet.'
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

      card.append(title, artist, player)
      favouritesElement.appendChild(card)
    })

  } catch (error) {
    favouritesElement.textContent = error.message
  }
}

// Load submissions belonging to a public profile
async function loadPublicSubmissions() {
  submissionsElement.textContent = 'Loading submissions...'

  try {
    const response = await fetch(
      `/api/notes/public/${encodeURIComponent(username)}`
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Unable to load submissions.')
    }

    submissionsElement.replaceChildren()

    if (data.length === 0) {
      submissionsElement.textContent = 'No submissions yet.'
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

      card.append(title, artist, message, player)
      submissionsElement.appendChild(card)
    })

  } catch (error) {
    submissionsElement.textContent = error.message
  }
}