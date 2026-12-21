import { gsap } from 'gsap'
import { createMusicRoom } from './music-room.js'

const lyrics = `You think I'd leave your side, baby
You know me better than that
You think I'd leave you down when you're down on your knees
I wouldn't do that
I'll tell you, you're right when you want
Ah, ah-ah
Ah-ah, ah-ooh-ooh
And if only you could see into me
Oh, when you're cold, I'll be there
Hold you tight to me
When you're on the outside, baby, and you can't get in
I will show you, you're so much better than you know
When you're lost, and you're alone, and you can't get back again
I will find you, darling, and I will bring you home
And if you want to cry, I am here to dry your eyes, ooh
And in no time, you'll be fine
You think I'd leave your side, baby
You know me better than that
You think I'd leave you down when you're down on your knees
I wouldn't do that
I'll tell you, you're right when you want
Ah, ah-ah
Ah-ah, ah-ooh-ooh
And if only you could see into me
Oh, when you're cold, I'll be there
Hold you tight to me (to me, yeah)
Oh, when you're low
I'll be there by your side, baby (by your side, baby)
Oh, when you're cold, I'll be there
Hold you tight to me (to me, yeah)
Oh, when you're low
I'll be there by your side, baby`
const lyricLines = lyrics.split('\n')
const lyricReferenceDuration = 266.829256
const lyricSyncOffsetSeconds = 8
const lyricStartTimes = [
  28.18, 34.72, 40.52, 48.43, 54.68, 59.63, 62.6, 67.52,
  79.13, 88.38, 93.37, 98.45, 105.79, 111.53, 120.37, 130.95,
  139.33, 146.45, 152.54, 160.3, 166.26, 170.87, 174.42, 179.29,
  190.95, 200.01, 204.13, 209.81, 217.47, 226.49, 230.39, 236.19,
]

export function createMusicScene() {
  const section = document.createElement('section')
  section.className = 'music-scene'
  section.setAttribute('aria-label', 'The Christmas music room')
  section.innerHTML = `
    <canvas class="music-canvas" aria-label="A softly lit butter-yellow music room"></canvas>
    <section class="music-lyrics" aria-label="Song lyrics" aria-hidden="true">
      <p class="music-lyrics__title">BY YOUR SIDE</p>
      <div class="music-lyrics__copy" aria-live="polite"></div>
    </section>
    <p class="music-status" role="status" aria-live="polite"></p>
    <audio class="music-audio" src="${import.meta.env.BASE_URL}audio/by-your-side.mp3" preload="metadata"></audio>
  `

  const canvas = section.querySelector('.music-canvas')
  const lyricsPanel = section.querySelector('.music-lyrics')
  const lyricsCopy = section.querySelector('.music-lyrics__copy')
  const status = section.querySelector('.music-status')
  const audio = section.querySelector('.music-audio')

  let musicRoom
  let fadeStarted = false
  let disposed = false
  let isStarting = false
  let hasAcknowledged = false
  let nextLyricLine = 0

  const revealTimedLyrics = () => {
    if (!Number.isFinite(audio.duration) || audio.duration <= 0) return

    // Scale synced-LRC cues for this MP3 and apply the observed timing correction.
    const cueScale = audio.duration / lyricReferenceDuration
    while (
      nextLyricLine < lyricLines.length &&
      audio.currentTime >= lyricStartTimes[nextLyricLine] * cueScale - lyricSyncOffsetSeconds
    ) {
      const line = document.createElement('p')
      line.className = 'music-lyrics__line'
      line.textContent = lyricLines[nextLyricLine]
      if (lyricsCopy.childElementCount === 2) {
        lyricsCopy.firstElementChild.remove()
      }
      lyricsCopy.append(line)
      gsap.fromTo(line, { autoAlpha: 0, y: 5 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power2.out' })
      nextLyricLine += 1
    }
  }

  const handleTimeUpdate = () => {
    revealTimedLyrics()
    if (
      fadeStarted ||
      !Number.isFinite(audio.duration) ||
      audio.duration <= 0 ||
      audio.currentTime < audio.duration - Math.min(5, audio.duration)
    ) {
      return
    }

    fadeStarted = true
    gsap.to(audio, {
      volume: 0,
      duration: Math.min(5, audio.duration),
      ease: 'none',
    })
  }

  const handleEnded = () => {
    gsap.killTweensOf(audio)
    audio.volume = 0
    musicRoom.setPlaying(false)
    musicRoom.finishSong()
    lyricsPanel.inert = true
    lyricsPanel.setAttribute('aria-hidden', 'true')
    gsap.to(lyricsPanel, { autoAlpha: 0, y: 12, duration: 1.2, ease: 'power2.inOut' })
  }

  const handleMetadata = () => {
    revealTimedLyrics()
  }

  const handlePlaybackError = () => {
    status.textContent = 'The song could not be loaded. Please try again.'
    console.error('The supplied music track could not be loaded:', audio.error)
  }

  const handlePlaybackFailure = (error) => {
    isStarting = false
    status.textContent = 'The song could not start. Please try again.'
    console.error('Music playback failed:', error)
  }

  const handlePlay = () => {
    if (!disposed) musicRoom.setPlaying(true)
  }

  const beginPlayback = () => {
    if (hasAcknowledged || isStarting) return

    isStarting = true
    status.textContent = ''

    try {
      audio.play().then(() => {
        if (disposed) return
        isStarting = false
        hasAcknowledged = true
        musicRoom.showPlayer()
        lyricsPanel.inert = false
        lyricsPanel.setAttribute('aria-hidden', 'false')
        gsap.fromTo(
          lyricsPanel,
          { autoAlpha: 0, y: 16 },
          { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power2.out' },
        )
      }).catch(handlePlaybackFailure)
    } catch (error) {
      handlePlaybackFailure(error)
    }
  }

  audio.addEventListener('error', handlePlaybackError)
  audio.addEventListener('loadedmetadata', handleMetadata)
  audio.addEventListener('timeupdate', handleTimeUpdate)
  audio.addEventListener('play', handlePlay)
  audio.addEventListener('ended', handleEnded)
  gsap.set(lyricsPanel, { autoAlpha: 0 })

  return {
    element: section,
    start() {
      musicRoom = createMusicRoom(canvas)
      gsap.fromTo(section, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.55, ease: 'sine.inOut' })
    },
    play() {
      beginPlayback()
    },
    dispose() {
      if (disposed) return
      disposed = true
      audio.removeEventListener('error', handlePlaybackError)
      audio.removeEventListener('loadedmetadata', handleMetadata)
      audio.removeEventListener('timeupdate', handleTimeUpdate)
      audio.removeEventListener('play', handlePlay)
      audio.removeEventListener('ended', handleEnded)
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
      gsap.killTweensOf([section, lyricsPanel, audio])
      musicRoom?.dispose()
      section.remove()
    },
  }
}
