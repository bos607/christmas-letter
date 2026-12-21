const beatsPerMinute = 68
const beatDuration = 60 / beatsPerMinute
const barDuration = beatDuration * 4
const chordProgression = [
  [130.81, 164.81, 196, 261.63],
  [98, 146.83, 196, 246.94],
  [110, 164.81, 196, 261.63],
  [87.31, 130.81, 174.61, 220],
]
const chimeNotes = [523.25, 659.25, 587.33, 783.99, 659.25, 523.25, 440, 587.33]

export function createAmbientMusic() {
  let context
  let masterGain
  let schedulerTimer
  let closeTimer
  let nextBeatTime = 0
  let beatIndex = 0
  let started = false
  let stopping = false

  const playPad = (frequencies, startTime) => {
    frequencies.forEach((frequency) => {
      const oscillator = context.createOscillator()
      const envelope = context.createGain()
      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(frequency, startTime)
      envelope.gain.setValueAtTime(0.0001, startTime)
      envelope.gain.linearRampToValueAtTime(0.014, startTime + 0.8)
      envelope.gain.setTargetAtTime(0.0001, startTime + barDuration - 0.5, 0.4)
      oscillator.connect(envelope).connect(masterGain)
      oscillator.start(startTime)
      oscillator.stop(startTime + barDuration + 0.2)
    })
  }

  const playChime = (frequency, startTime) => {
    const oscillator = context.createOscillator()
    const overtone = context.createOscillator()
    const fundamentalGain = context.createGain()
    const overtoneGain = context.createGain()

    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(frequency, startTime)
    overtone.type = 'sine'
    overtone.frequency.setValueAtTime(frequency * 2, startTime)

    fundamentalGain.gain.setValueAtTime(0.0001, startTime)
    fundamentalGain.gain.linearRampToValueAtTime(0.04, startTime + 0.025)
    fundamentalGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 1.5)
    overtoneGain.gain.setValueAtTime(0.0001, startTime)
    overtoneGain.gain.linearRampToValueAtTime(0.008, startTime + 0.025)
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.75)

    oscillator.connect(fundamentalGain).connect(masterGain)
    overtone.connect(overtoneGain).connect(masterGain)
    oscillator.start(startTime)
    overtone.start(startTime)
    oscillator.stop(startTime + 1.55)
    overtone.stop(startTime + 0.8)
  }

  const schedule = () => {
    if (!context || stopping) return

    const scheduleUntil = context.currentTime + 1.5
    while (nextBeatTime < scheduleUntil) {
      const beatInBar = beatIndex % 4
      const barIndex = Math.floor(beatIndex / 4)

      if (beatInBar === 0) {
        playPad(chordProgression[barIndex % chordProgression.length], nextBeatTime)
      } else if (beatInBar === 2) {
        const noteIndex = (barIndex * 2 + 1) % chimeNotes.length
        playChime(chimeNotes[noteIndex], nextBeatTime)
      } else if (beatInBar === 3 && barIndex % 2 === 1) {
        const noteIndex = (barIndex * 2 + 2) % chimeNotes.length
        playChime(chimeNotes[noteIndex], nextBeatTime)
      }

      nextBeatTime += beatDuration
      beatIndex += 1
    }

    schedulerTimer = window.setTimeout(schedule, 250)
  }

  return {
    start() {
      if (started || stopping) return
      const AudioContext = window.AudioContext
      if (!AudioContext) {
        console.warn('Ambient music is unavailable because this browser does not support Web Audio.')
        return
      }

      try {
        context = new AudioContext()
      } catch (error) {
        console.error('Could not create the ambient music audio context:', error)
        return
      }

      masterGain = context.createGain()
      masterGain.gain.setValueAtTime(0, context.currentTime)
      masterGain.gain.linearRampToValueAtTime(0.32, context.currentTime + 1.5)
      masterGain.connect(context.destination)
      nextBeatTime = context.currentTime + 0.05
      started = true
      context.resume().catch((error) => {
        console.error('Could not start the ambient music:', error)
      })
      schedule()
    },
    stop(duration = 1.5) {
      if (!context || stopping) return
      stopping = true
      window.clearTimeout(schedulerTimer)
      const now = context.currentTime
      masterGain.gain.cancelScheduledValues(now)
      masterGain.gain.setValueAtTime(masterGain.gain.value, now)
      masterGain.gain.linearRampToValueAtTime(0, now + duration)
      closeTimer = window.setTimeout(() => {
        context.close().catch((error) => {
          console.error('Could not close the ambient music audio context:', error)
        })
      }, duration * 1000 + 100)
    },
    dispose() {
      window.clearTimeout(schedulerTimer)
      window.clearTimeout(closeTimer)
      if (context && context.state !== 'closed') {
        context.close().catch((error) => {
          console.error('Could not close the ambient music audio context:', error)
        })
      }
    },
  }
}
