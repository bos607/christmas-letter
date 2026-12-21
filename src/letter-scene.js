import { gsap } from 'gsap'

// Keep the supplied copy here so its wording, capitalization, punctuation, and line breaks
// can be edited directly without changing the animation logic below.
const letters = [
  `merry christmas my doll
im happy that after everything, I still get to wish you a merry christmas at the end of the year which I thought wouldn't happen anymore. there are many things that keep happening between us, mostly lows, but despite it all, i cannot find a reason to hold on to the bad things. and even though time may reveal itself, i wish that things only get better from here onwards.
i know it's hard for you to see yourself through my eyes but you really are something.
i've not met a person like you before and that makes you, you. im kind of a little too charmed. 
i really like being with you and I'm sorry if i’ve ever been a nuisance to you, that's the least I'd ever want for you.`,
  `i wish we were together spending this season but unfortunately, we are very far away from each other.
so i hope you return soon and we make the most of it.
 and I'm sorry, i know things are hard for you right now and im in no place to tell you what to do, what to feel;
but I hope you find peace within and hopeful enough to look forward. please dont drown in it. 
i may not have the answers to your questions but when it starts weighing down your shoulders, im here to gladly carry your burdens with me.
so please don't be weary; and don't hesitate, bother me, inconvenience me.`,
]

// A slightly longer base interval makes the long letters easier to read as they appear.
const TYPEWRITER_SPEED = 0.9
const SECONDS_PER_CHARACTER = 0.09
const FINAL_LETTER_PAUSE_SECONDS = 0.6
const LETTER_SCENE_SCALE = 0.67

const typewriterRows = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM']
  .map(
    (row) =>
      `<div class="typewriter__key-row">${[...row]
        .map((key) => `<span class="typewriter__key">${key}</span>`)
        .join('')}</div>`,
  )
  .join('')

const swanArtwork = `
  <svg class="origami-swan" viewBox="0 0 180 140" aria-hidden="true">
    <path class="origami-swan__body" d="M17 107 52 96 87 88 104 69 102 49C96 33 101 19 111 11c10-8 22-4 24 5 2 7-5 13-13 12 7 9 19 4 31-2l-9 17c-9 8-20 11-31 7l2 20 43 31-21 13-86 2z" />
    <path class="origami-swan__fold" d="m18 107 89-38 43 31-21 13-86 2zm89-38 3-20c-5-13-7-22 1-33 10-13 28-8 25 3-2 8-9 10-14 7 9 10 22 3 33-3l-9 17c-9 8-20 11-31 7" />
    <path class="origami-swan__crease" d="m52 96 54 11 47-7M107 69l-20 19m19-19 31 39m-31-39-5-20m5 20 24-10" />
  </svg>
`

function createTypewriterSound() {
  const AudioContext = window.AudioContext
  if (!AudioContext) {
    console.warn('Typing sounds are unavailable because this browser does not support Web Audio.')
    return { play: () => {}, dispose: () => {} }
  }

  // Build one tiny noise sample and reuse it for soft, varied mechanical key taps.
  const context = new AudioContext()
  context.resume().catch((error) => {
    console.error('Could not start the typewriter sound:', error)
  })
  const sampleLength = Math.floor(context.sampleRate * 0.025)
  const noiseBuffer = context.createBuffer(1, sampleLength, context.sampleRate)
  const noise = noiseBuffer.getChannelData(0)
  for (let index = 0; index < sampleLength; index += 1) {
    noise[index] = Math.random() * 2 - 1
  }

  let disposed = false
  return {
    play(character) {
      if (disposed || context.state !== 'running' || character === '\n') return

      const now = context.currentTime
      const isSpace = character === ' '
      const noiseSource = context.createBufferSource()
      const filter = context.createBiquadFilter()
      const noiseGain = context.createGain()
      noiseSource.buffer = noiseBuffer
      filter.type = 'lowpass'
      filter.frequency.value = isSpace ? 1100 : 1900
      noiseGain.gain.setValueAtTime(0.0001, now)
      noiseGain.gain.exponentialRampToValueAtTime(isSpace ? 0.006 : 0.015, now + 0.002)
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.025)
      noiseSource.connect(filter)
      filter.connect(noiseGain)
      noiseGain.connect(context.destination)
      noiseSource.onended = () => {
        noiseSource.disconnect()
        filter.disconnect()
        noiseGain.disconnect()
      }
      noiseSource.start(now)
      noiseSource.stop(now + 0.026)

      const tone = context.createOscillator()
      const toneGain = context.createGain()
      tone.type = 'triangle'
      tone.frequency.setValueAtTime(760 + Math.random() * 240, now)
      tone.frequency.exponentialRampToValueAtTime(380, now + 0.018)
      toneGain.gain.setValueAtTime(0.0001, now)
      toneGain.gain.exponentialRampToValueAtTime(isSpace ? 0.002 : 0.004, now + 0.001)
      toneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02)
      tone.connect(toneGain)
      toneGain.connect(context.destination)
      tone.onended = () => {
        tone.disconnect()
        toneGain.disconnect()
      }
      tone.start(now)
      tone.stop(now + 0.021)
    },
    dispose() {
      disposed = true
      if (context.state !== 'closed') {
        context.close().catch((error) => {
          console.error('Could not close the typewriter sound:', error)
        })
      }
    },
  }
}

function paperMarkup(index) {
  const ordinal = index === 0 ? 'first' : 'second'

  // Each letter gets its own parchment and swan so the first can fly away before the
  // next sheet arrives. The fold panels are animated in order by foldPaper().
  return `
    <article class="letter-paper" aria-label="The ${ordinal} Christmas letter">
      <div class="letter-paper__copy" aria-live="off"></div>
      <div class="paper-fold" aria-hidden="true">
        <span class="paper-fold__panel paper-fold__panel--left"></span>
        <span class="paper-fold__panel paper-fold__panel--right"></span>
        <span class="paper-fold__panel paper-fold__panel--top"></span>
        <span class="paper-fold__panel paper-fold__panel--bottom"></span>
        <span class="paper-fold__panel paper-fold__panel--diamond"></span>
      </div>
    </article>
    ${swanArtwork}
  `
}

function typeLetter(copy, text, trackTween, typingSound) {
  const progress = { characters: 0 }
  let lastPlayedCharacter = 0
  copy.textContent = ''
  copy.scrollTop = 0

  // Animate a numeric character count so line breaks and punctuation are typed verbatim.
  const duration = (text.length * SECONDS_PER_CHARACTER) / TYPEWRITER_SPEED
  const tween = gsap.to(progress, {
    characters: text.length,
    duration,
    ease: 'none',
    onUpdate: () => {
      const visibleCharacters = Math.floor(progress.characters)
      if (visibleCharacters > lastPlayedCharacter) {
        typingSound.play(text[visibleCharacters - 1])
        lastPlayedCharacter = visibleCharacters
      }
      copy.textContent = text.slice(0, visibleCharacters)
      copy.scrollTop = copy.scrollHeight
    },
  })

  return trackTween(tween)
}

function foldPaper(paper, swan, trackTween, speed = 1) {
  const copy = paper.querySelector('.letter-paper__copy')
  const fold = paper.querySelector('.paper-fold')
  const left = paper.querySelector('.paper-fold__panel--left')
  const right = paper.querySelector('.paper-fold__panel--right')
  const top = paper.querySelector('.paper-fold__panel--top')
  const bottom = paper.querySelector('.paper-fold__panel--bottom')
  const diamond = paper.querySelector('.paper-fold__panel--diamond')

  gsap.set(swan, {
    autoAlpha: 0,
    x: 0,
    y: 0,
    rotation: 0,
    scale: 0.55 * LETTER_SCENE_SCALE,
  })
  // Four triangular flaps fold inward in sequence, then the finished swan takes flight.
  const folding = gsap
    .timeline()
    .to(copy, { autoAlpha: 0, duration: 0.28, ease: 'power1.out' })
    .set(fold, { autoAlpha: 1 })
    .fromTo(
      left,
      { autoAlpha: 0, rotationY: 0 },
      { autoAlpha: 1, rotationY: -125, duration: 0.55, ease: 'power2.inOut' },
    )
    .fromTo(
      right,
      { autoAlpha: 0, rotationY: 0 },
      { autoAlpha: 1, rotationY: 125, duration: 0.55, ease: 'power2.inOut' },
      '<0.12',
    )
    .fromTo(
      top,
      { autoAlpha: 0, rotationX: 0 },
      { autoAlpha: 1, rotationX: -125, duration: 0.52, ease: 'power2.inOut' },
      '<0.08',
    )
    .fromTo(
      bottom,
      { autoAlpha: 0, rotationX: 0 },
      { autoAlpha: 1, rotationX: 125, duration: 0.52, ease: 'power2.inOut' },
      '<0.12',
    )
    .to(diamond, { autoAlpha: 1, scale: 1, duration: 0.38, ease: 'back.out(1.5)' }, '>-0.05')
    .to(
      paper,
      { rotation: 45, scale: 0.73 * LETTER_SCENE_SCALE, duration: 0.48, ease: 'power2.inOut' },
      '<',
    )
    .to(
      swan,
      { autoAlpha: 1, scale: 0.9 * LETTER_SCENE_SCALE, duration: 0.48, ease: 'power2.out' },
      '<0.12',
    )
    .to(paper, { autoAlpha: 0, duration: 0.22 }, '<')
    .set(fold, { autoAlpha: 0 })
    .to(swan, { y: -16, rotation: 5, duration: 0.38, ease: 'sine.out' })
    .to(
      swan,
      {
        x: window.innerWidth * 0.62,
        y: -window.innerHeight * 0.4,
        rotation: 24,
        scale: 0.66 * LETTER_SCENE_SCALE,
        autoAlpha: 0,
        duration: 1.45,
        ease: 'power2.in',
      },
      '+=0.12',
    )

  folding.timeScale(speed)
  return trackTween(folding)
}

export function createLetterScene(onComplete) {
  const section = document.createElement('section')
  section.className = 'letter-sequence'
  section.setAttribute('aria-label', 'Two Christmas letters')
  section.innerHTML = `
    <div class="letter-sequence__glow" aria-hidden="true"></div>
    ${paperMarkup(0)}
    ${paperMarkup(1)}
    <div class="letter-typewriter" aria-hidden="true">
      <div class="typewriter__carriage">
        <span class="typewriter__knob typewriter__knob--left"></span>
        <span class="typewriter__roller"></span>
        <span class="typewriter__knob typewriter__knob--right"></span>
      </div>
      <div class="typewriter__body">
        <div class="typewriter__ribbon">
          <span></span><span></span><span></span>
        </div>
        <div class="typewriter__keyboard">${typewriterRows}</div>
        <div class="typewriter__front">
          <span class="typewriter__badge">✳</span>
          <span class="typewriter__spacebar"></span>
        </div>
      </div>
      <div class="typewriter__foot typewriter__foot--left"></div>
      <div class="typewriter__foot typewriter__foot--right"></div>
    </div>
    <div class="letter-transition-prompt" aria-hidden="true" inert>
      <div class="letter-transition-stage letter-transition-stage--message">
        <p class="letter-transition-prompt__message">this song has always reminded me of you but i never got the chance to tell you. i hope it is a good time to tell you now. if its cringe, keep it to yourself ;)</p>
        <button class="choice-button letter-transition-prompt__continue" type="button">CONTINUE</button>
      </div>
      <div class="letter-transition-stage letter-transition-stage--earphones" aria-hidden="true" inert>
        <p class="letter-transition-prompt__message">please use your earphones</p>
        <button class="choice-button letter-transition-prompt__ready" type="button">OK</button>
      </div>
    </div>
  `

  const papers = [...section.querySelectorAll('.letter-paper')]
  const swans = [...section.querySelectorAll('.origami-swan')]
  const typewriter = section.querySelector('.letter-typewriter')
  const transitionPrompt = section.querySelector('.letter-transition-prompt')
  const messageStage = section.querySelector('.letter-transition-stage--message')
  const earphonesStage = section.querySelector('.letter-transition-stage--earphones')
  const continueButton = section.querySelector('.letter-transition-prompt__continue')
  const readyButton = section.querySelector('.letter-transition-prompt__ready')
  const activeTweens = new Set()
  let disposed = false
  let typingSound
  let continueClickHandler
  let readyClickHandler
  let resolveTransition

  const trackTween = (tween) =>
    new Promise((resolve) => {
      activeTweens.add(tween)
      const finish = () => {
        activeTweens.delete(tween)
        resolve()
      }
      tween.eventCallback('onComplete', finish)
      tween.eventCallback('onInterrupt', finish)
    })

  // Await each movement so the paper never starts typing before the typewriter lands,
  // and the second sheet does not arrive until the first swan has flown away.
  const playSequence = async () => {
    // YES is a user gesture, so create/resume audio here to satisfy browser autoplay rules.
    typingSound = createTypewriterSound()
    await trackTween(
      gsap.fromTo(section, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.55, ease: 'power1.out' }),
    )
    if (disposed) return

    await trackTween(
      gsap.fromTo(
        typewriter,
        { autoAlpha: 0, y: -window.innerHeight * 0.78, rotation: -4, scale: LETTER_SCENE_SCALE },
        { autoAlpha: 1, y: 0, rotation: 0, scale: LETTER_SCENE_SCALE, duration: 1.65, ease: 'power3.out' },
      ),
    )
    if (disposed) return

    for (let index = 0; index < papers.length; index += 1) {
      const paper = papers[index]
      const copy = paper.querySelector('.letter-paper__copy')

      gsap.set(paper, {
        autoAlpha: 0,
        y: 26,
        rotation: index === 0 ? -1.2 : 1.2,
        scale: 0.98 * LETTER_SCENE_SCALE,
      })
      await trackTween(
        gsap.to(paper, {
          autoAlpha: 1,
          y: 0,
          rotation: 0,
          scale: LETTER_SCENE_SCALE,
          duration: 0.82,
          ease: 'power3.out',
        }),
      )
      if (disposed) return

      await typeLetter(copy, letters[index], trackTween, typingSound)
      if (disposed) return

      // Leave the final sentence on the page briefly before beginning its origami fold.
      if (index === papers.length - 1) {
        await trackTween(gsap.delayedCall(FINAL_LETTER_PAUSE_SECONDS, () => {}))
        if (disposed) return
      }

      const finalFold = index === papers.length - 1
      await foldPaper(paper, swans[index], trackTween, finalFold ? 1.8 : 1)
      if (disposed) return
    }

    await new Promise((resolve) => {
      resolveTransition = resolve
      continueClickHandler = () => {
        continueButton.removeEventListener('click', continueClickHandler)
        continueClickHandler = null
        messageStage.inert = true
        messageStage.setAttribute('aria-hidden', 'true')
        gsap.to(messageStage, {
          autoAlpha: 0,
          y: -4,
          duration: 0.24,
          onComplete: () => {
            if (disposed) return
            earphonesStage.inert = false
            earphonesStage.setAttribute('aria-hidden', 'false')
            gsap.fromTo(
              earphonesStage,
              { autoAlpha: 0, y: 8 },
              { autoAlpha: 1, y: 0, duration: 0.3, ease: 'power2.out' },
            )
          },
        })
      }
      readyClickHandler = () => {
        readyButton.removeEventListener('click', readyClickHandler)
        readyClickHandler = null
        const resolveReady = resolveTransition
        resolveTransition = null
        onComplete()
        resolveReady()
      }
      transitionPrompt.inert = false
      transitionPrompt.setAttribute('aria-hidden', 'false')
      messageStage.inert = false
      messageStage.setAttribute('aria-hidden', 'false')
      earphonesStage.inert = true
      earphonesStage.setAttribute('aria-hidden', 'true')
      gsap.set(earphonesStage, { autoAlpha: 0 })
      continueButton.addEventListener('click', continueClickHandler)
      readyButton.addEventListener('click', readyClickHandler)
      gsap.fromTo(
        transitionPrompt,
        { autoAlpha: 0, y: 12, scale: LETTER_SCENE_SCALE * 0.97 },
        { autoAlpha: 1, y: 0, scale: LETTER_SCENE_SCALE, duration: 0.32, ease: 'power2.out' },
      )
    })
  }
  gsap.set(transitionPrompt, { autoAlpha: 0 })
  gsap.set(earphonesStage, { autoAlpha: 0 })
  gsap.set(papers, { autoAlpha: 0 })
  gsap.set(swans, { autoAlpha: 0 })
  gsap.set(typewriter, { autoAlpha: 0 })

  return {
    element: section,
    start: playSequence,
    dispose() {
      // Interrupting the scene resolves any pending animation step and prevents leaks.
      disposed = true
      activeTweens.forEach((tween) => tween.kill())
      activeTweens.clear()
      gsap.killTweensOf([transitionPrompt, messageStage, earphonesStage])
      transitionPrompt.inert = true
      transitionPrompt.setAttribute('aria-hidden', 'true')
      if (continueClickHandler) {
        continueButton.removeEventListener('click', continueClickHandler)
        continueClickHandler = null
      }
      if (readyClickHandler) {
        readyButton.removeEventListener('click', readyClickHandler)
        readyClickHandler = null
      }
      resolveTransition?.()
      resolveTransition = null
      typingSound?.dispose()
      section.remove()
    },
  }
}
