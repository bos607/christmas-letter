import './style.css'
import { createChristmasRoom } from './scene.js'
import { createLetterScene } from './letter-scene.js'
import { createMusicScene } from './music-scene.js'
import { createAmbientMusic } from './ambient-music.js'
import { gsap } from 'gsap'

// Keep the copy and accessible labels here so the opening scene is easy to edit.
document.querySelector('#app').innerHTML = `
  <canvas class="room-canvas" aria-label="A softly lit, illustrated Christmas room"></canvas>
  <div class="room-wash" aria-hidden="true"></div>
  <header class="masthead">
    <span class="masthead__star" aria-hidden="true">✳</span>
    <span></span>
    <span class="masthead__year"></span>
  </header>
  <main class="question-card" aria-live="polite">
    <span class="card-eyebrow"><span></span> 
    
    <span></span></span>
    <h1>is this doll?</h1>
    <p class="card-note"> </p>
    <div class="choice-buttons">
      <button class="choice-button choice-button--yes" type="button">YES</button>
      <button class="choice-button choice-button--no" type="button">NO</button>
    </div>
    <p class="response-note" aria-live="polite"></p>
    <div class="card-flourish" aria-hidden="true">❧ &nbsp;  &nbsp; ❧</div>
  </main>
  <footer class="room-caption">
    <span class="caption-sparkle" aria-hidden="true">✦</span>
    <span></span>
  </footer>
`

// Start the Three.js room on the full-screen canvas; clean it up during Vite HMR.
const canvas = document.querySelector('.room-canvas')
const room = createChristmasRoom(canvas)
const ambientMusic = createAmbientMusic()
let activeLetterScene = null
let activeMusicScene = null
let roomDisposed = false
let roomFadeTween
const app = document.querySelector('#app')
const disposeRoom = () => {
  if (roomDisposed) return
  roomDisposed = true
  room.dispose()
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    activeLetterScene?.dispose()
    activeMusicScene?.dispose()
    ambientMusic.dispose()
    roomFadeTween?.kill()
    disposeRoom()
  })
}
const card = document.querySelector('.question-card')
const response = document.querySelector('.response-note')
const QUESTION_CARD_SCALE = 0.67
let showingNextScene = false

// Reveal the paper card and small room labels after the 3D scene begins rendering.
gsap.fromTo(
  card,
  { autoAlpha: 0, y: 22, scale: QUESTION_CARD_SCALE * 0.97 },
  { autoAlpha: 1, y: 0, scale: QUESTION_CARD_SCALE, duration: 1.15, delay: 0.35, ease: 'power3.out' },
)
gsap.from('.masthead, .room-caption', {
  autoAlpha: 0,
  y: 10,
  duration: 0.9,
  delay: 0.7,
  stagger: 0.12,
  ease: 'power2.out',
})

// Match the CSS hover state with a small GSAP lift; pointerleave restores the resting pose.
document.querySelectorAll('.choice-button').forEach((button) => {
  button.addEventListener('pointerenter', () => {
    gsap.to(button, { y: -3, scale: 1.035, duration: 0.24, ease: 'power2.out' })
  })
  button.addEventListener('pointerleave', () => {
    gsap.to(button, { y: 0, scale: 1, duration: 0.3, ease: 'power2.out' })
  })
})

// NO stays in the opening scene, adds a gentle response, and briefly flutters the hearts.
document.querySelector('.choice-button--no').addEventListener('click', () => {
  ambientMusic.start()
  gsap.killTweensOf(response)
  response.textContent = 'Not quite? Have another little look. ♡'
  gsap.fromTo(response, { autoAlpha: 0, y: 5 }, { autoAlpha: 1, y: 0, duration: 0.35 })
  room.playHeartFlutter()
})

// YES starts the letters; the final earphones prompt begins the music room.
document.querySelector('.choice-button--yes').addEventListener('click', () => {
  if (showingNextScene) return
  ambientMusic.start()
  showingNextScene = true
  card.inert = true
  gsap.to(card, { autoAlpha: 0, y: -10, duration: 0.42, ease: 'power2.in' })
  gsap.to('.masthead, .room-caption', { autoAlpha: 0, duration: 0.35 })
  gsap.to('.room-wash', { opacity: 0.42, duration: 0.7, ease: 'power2.out' })

  activeLetterScene = createLetterScene(() => {
    const departingLetterScene = activeLetterScene
    ambientMusic.stop(0.15)
    activeMusicScene = createMusicScene()
    app.append(activeMusicScene.element)
    activeMusicScene.start()
    activeMusicScene.play()
    if (departingLetterScene) {
      gsap.to(departingLetterScene.element, {
        autoAlpha: 0,
        duration: 0.35,
        ease: 'sine.inOut',
        onComplete: () => {
          departingLetterScene.dispose()
          if (activeLetterScene === departingLetterScene) activeLetterScene = null
        },
      })
    }
    gsap.to('.room-wash', { opacity: 0, duration: 1.15, ease: 'sine.inOut' })
    roomFadeTween = gsap.to(canvas, {
      autoAlpha: 0,
      duration: 1.35,
      ease: 'sine.inOut',
      onComplete: disposeRoom,
    })
  })
  app.append(activeLetterScene.element)
  activeLetterScene.start()
})

window.addEventListener(
  'beforeunload',
  () => {
    activeLetterScene?.dispose()
    activeMusicScene?.dispose()
    ambientMusic.dispose()
    roomFadeTween?.kill()
    disposeRoom()
  },
  { once: true },
)
