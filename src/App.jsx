import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Music2, Home, Keyboard, BarChart3, Trophy, Settings, Menu, X,
  Video, Play, Pause, RotateCcw, Clock3, Zap, Target, AlertCircle,
  Headphones, PencilLine
} from 'lucide-react'
import './App.css'

// Extract a YouTube video ID from common YouTube URL formats.
function getVideoId(url) {
  try {
    const parsed = new URL(url)

    if (parsed.hostname.includes('youtu.be')) {
      return parsed.pathname.slice(1).split('/')[0]
    }

    if (parsed.hostname.includes('youtube.com')) {
      if (parsed.searchParams.get('v')) return parsed.searchParams.get('v')

      const parts = parsed.pathname.split('/')
      if (['embed', 'shorts', 'live'].includes(parts[1])) return parts[2]
    }
  } catch {
    return ''
  }

  return ''
}

// Split text into visible Unicode grapheme characters.
function splitText(text) {
  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    return [...segmenter.segment(text)].map(item => item.segment)
  }

  return Array.from(text)
}

function normalizeChar(char) {
  return char.normalize('NFC')
}

// Load the official YouTube IFrame Player API once.
let youtubeApiPromise

function loadYouTubeAPI() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT)
  if (youtubeApiPromise) return youtubeApiPromise

  youtubeApiPromise = new Promise((resolve, reject) => {
    const previousCallback = window.onYouTubeIframeAPIReady

    window.onYouTubeIframeAPIReady = () => {
      if (typeof previousCallback === 'function') previousCallback()
      resolve(window.YT)
    }

    let script = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    )

    if (!script) {
      script = document.createElement('script')
      script.src = 'https://www.youtube.com/iframe_api'
      script.onerror = () => {
        youtubeApiPromise = null
        reject(new Error('Could not load the YouTube player API.'))
      }
      document.head.appendChild(script)
    }
  })

  return youtubeApiPromise
}

function App() {
  const [youtubeUrl, setYoutubeUrl] = useState('')
  const [videoId, setVideoId] = useState('')
  const [reference, setReference] = useState('')
  const [typed, setTyped] = useState('')
  const [seconds, setSeconds] = useState(0)
  const [running, setRunning] = useState(false)
  const [mobileMenu, setMobileMenu] = useState(false)
  const [activeSection, setActiveSection] = useState('practice')
  const [editingLyrics, setEditingLyrics] = useState(true)

  // Transcript retrieval.
  const [transcriptLoading, setTranscriptLoading] = useState(false)
  const [transcriptMessage, setTranscriptMessage] = useState('')
  const [transcriptLanguage, setTranscriptLanguage] = useState('auto')

  // Timed captions and YouTube playback state.
  const [captionSegments, setCaptionSegments] = useState([])
  const [videoTime, setVideoTime] = useState(0)
  const [videoPlaying, setVideoPlaying] = useState(false)

  const playerRef = useRef(null)
  const playerElementRef = useRef(null)

  const referenceChars = useMemo(() => splitText(reference), [reference])
  const typedChars = useMemo(() => splitText(typed), [typed])

  // Practice timer: counts only while the practice session is running.
  useEffect(() => {
    if (!running) return

    const timer = setInterval(() => setSeconds(value => value + 1), 1000)
    return () => clearInterval(timer)
  }, [running])

  // Active sidebar item while scrolling.
  useEffect(() => {
    const updateActiveSection = () => {
      const sectionIds = ['home', 'practice', 'statistics', 'achievements', 'settings']
      const scrollPosition = window.innerHeight * 0.35
      let currentSection = 'home'

      sectionIds.forEach(id => {
        const section = document.getElementById(id)
        if (section && section.getBoundingClientRect().top <= scrollPosition) {
          currentSection = id
        }
      })

      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 5

      if (atBottom) currentSection = 'settings'
      setActiveSection(currentSection)
    }

    window.addEventListener('scroll', updateActiveSection, { passive: true })
    updateActiveSection()
    return () => window.removeEventListener('scroll', updateActiveSection)
  }, [])

  // Create the YouTube player whenever a new video is loaded.
  useEffect(() => {
    if (!videoId || !playerElementRef.current) return

    let cancelled = false

    loadYouTubeAPI()
      .then(YT => {
        if (cancelled || !playerElementRef.current) return

        playerRef.current = new YT.Player(playerElementRef.current, {
          videoId,
          playerVars: { rel: 0, playsinline: 1 },
          events: {
            onReady: event => setVideoTime(event.target.getCurrentTime() || 0),
            onStateChange: event => {
              const isPlaying = event.data === YT.PlayerState.PLAYING
              setVideoPlaying(isPlaying)

              if (event.data === YT.PlayerState.ENDED) {
                setVideoTime(event.target.getDuration() || 0)
              }
            },
            onError: event => {
              console.error('YouTube player error:', event.data)
              setVideoPlaying(false)
            }
          }
        })
      })
      .catch(error => {
        console.error('YouTube API error:', error)
        setTranscriptMessage(error.message)
      })

    return () => {
      cancelled = true
      if (playerRef.current) {
        playerRef.current.destroy()
        playerRef.current = null
      }
      setVideoPlaying(false)
      setVideoTime(0)
    }
  }, [videoId])

  // Read actual YouTube playback position while the song is playing.
  useEffect(() => {
    if (!videoPlaying) return

    const interval = setInterval(() => {
      const player = playerRef.current
      if (player && typeof player.getCurrentTime === 'function') {
        setVideoTime(player.getCurrentTime())
      }
    }, 150)

    return () => clearInterval(interval)
  }, [videoPlaying])

  // Find the active caption segment.
  const currentCaptionIndex = useMemo(() => {
    if (!captionSegments.length) return -1

    let activeIndex = -1
    for (let i = 0; i < captionSegments.length; i++) {
      if (videoTime >= captionSegments[i].start) activeIndex = i
      else break
    }
    return activeIndex
  }, [captionSegments, videoTime])

  // =================================
  // ACCURATE TYPING STATISTICS
  // =================================

  // Correct characters must match the reference at the same position.
  const correct = useMemo(() => {
    return typedChars.filter((char, index) => (
      index < referenceChars.length &&
      normalizeChar(char) === normalizeChar(referenceChars[index])
    )).length
  }, [typedChars, referenceChars])

  // Extra characters and incorrect characters are both errors.
  const errors = reference ? typedChars.length - correct : 0

  // Accuracy is based on all characters typed. Empty input is 0%, not 100%.
  const accuracy = reference
    ? typedChars.length > 0
      ? Math.round((correct / typedChars.length) * 100)
      : 0
    : null

  // Net WPM uses correctly typed characters only (5 characters = 1 word).
  const wpm = seconds > 0
    ? Math.round((correct / 5 / seconds) * 60)
    : 0

  const progress = referenceChars.length > 0
    ? Math.min(100, Math.round((correct / referenceChars.length) * 100))
    : 0

  const time = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(
    seconds % 60
  ).padStart(2, '0')}`

  // =================================
  // SESSION ACHIEVEMENTS
  // =================================

  const achievements = [
    {
      title: 'First Steps',
      description: 'Type 25 correct characters.',
      icon: '⌨️',
      unlocked: correct >= 25
    },
    {
      title: 'Accuracy Star',
      description: 'Reach 95% accuracy with at least 50 typed characters.',
      icon: '🎯',
      unlocked: typedChars.length >= 50 && accuracy >= 95
    },
    {
      title: 'Speedster',
      description: 'Reach 20 net WPM with at least 50 correct characters.',
      icon: '⚡',
      unlocked: correct >= 50 && wpm >= 20
    },
    {
      title: 'Perfect Typing',
      description: 'Achieve 100% accuracy with at least 30 characters.',
      icon: '🏆',
      unlocked: typedChars.length >= 30 && accuracy === 100
    },
    {
      title: 'Time Warrior',
      description: 'Practise for five minutes.',
      icon: '⏱️',
      unlocked: seconds >= 300
    }
  ]

  const unlockedAchievements = achievements.filter(item => item.unlocked).length

  // Fetch caption text AND timestamps from Flask.
  async function loadVideo() {
    const id = getVideoId(youtubeUrl.trim())

    if (!id) {
      setTranscriptMessage('Please enter a valid YouTube video link.')
      return
    }

    setCaptionSegments([])
    setVideoTime(0)
    setVideoPlaying(false)
    setVideoId(id)
    setReference('')
    setTyped('')
    setSeconds(0)
    setRunning(false)
    setTranscriptMessage('Loading video captions...')
    setTranscriptLoading(true)

    try {
      const response = await fetch('http://127.0.0.1:5000/api/transcript', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videoUrl: youtubeUrl.trim(),
          language: transcriptLanguage
        })
      })

      const data = await response.json()
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Could not retrieve captions.')
      }

      setReference(data.lyrics || '')
      setCaptionSegments(Array.isArray(data.captions) ? data.captions : [])
      setTyped('')
      setSeconds(0)
      setRunning(false)
      setEditingLyrics(false)

      const languageName = data.language || data.languageCode || 'unknown'
      setTranscriptMessage(
        data.captions?.length
          ? `Timed captions loaded (${languageName})${data.isGenerated ? ' · Auto-generated' : ''}. Play the video to follow along.`
          : `Captions loaded (${languageName}), but timing data was not returned. Restart the Flask backend with the updated app.py.`
      )
    } catch (error) {
      console.error('Transcript error:', error)
      setTranscriptMessage(error.message || 'Could not connect to the lyrics server.')
    } finally {
      setTranscriptLoading(false)
    }
  }

  function resetPractice() {
    setTyped('')
    setSeconds(0)
    setRunning(false)
  }

  function handleTyping(event) {
    if (!running) setRunning(true)
    setTyped(event.target.value)
  }

  // Navigation items.
  const navItems = [
    { name: 'Home', icon: Home, id: 'home' },
    { name: 'Practice', icon: Keyboard, id: 'practice' },
    { name: 'Statistics', icon: BarChart3, id: 'statistics' },
    { name: 'Achievements', icon: Trophy, id: 'achievements' },
    { name: 'Settings', icon: Settings, id: 'settings' }
  ]

  const previousCaption = currentCaptionIndex > 0
    ? captionSegments[currentCaptionIndex - 1]?.text
    : ''

  const currentCaption = currentCaptionIndex >= 0
    ? captionSegments[currentCaptionIndex]?.text
    : captionSegments[0]?.text || 'Play the video to follow the lyrics'

  const nextCaption = currentCaptionIndex >= 0
    ? captionSegments[currentCaptionIndex + 1]?.text
    : captionSegments[1]?.text || ''

  // Approximate word timing within the active caption segment.
  const activeCaption = currentCaptionIndex >= 0
    ? captionSegments[currentCaptionIndex]
    : null

  const currentCaptionTokens = activeCaption?.text.match(/\s+|[^\s]+/g) || []
  const wordCount = currentCaptionTokens.filter(token => !/^\s+$/.test(token)).length

  const elapsedRatio = activeCaption
    ? Math.min(
        0.999,
        Math.max(
          0,
          (videoTime - activeCaption.start) / Math.max(activeCaption.duration, 0.1)
        )
      )
    : 0

  const activeWordIndex = Math.min(
    Math.max(wordCount - 1, 0),
    Math.floor(elapsedRatio * wordCount)
  )

  let renderedWordIndex = 0

  return (
    <div className="app">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      {/* SIDEBAR */}
      <aside className="sidebar">
        <a className="brand" href="#home">
          <span className="brand-icon"><Music2 size={22} /></span>
          <span>Lyric<span className="purple">Type.</span></span>
        </a>

        <div className="sidebar-label">WORKSPACE</div>
        <nav className="navigation">
          {navItems.map(item => {
            const Icon = item.icon
            return (
              <a
                href={`#${item.id}`}
                className={`nav-link ${activeSection === item.id ? 'nav-active' : ''}`}
                key={item.id}
                onClick={() => {
                  setActiveSection(item.id)
                  setMobileMenu(false)
                }}
              >
                <Icon size={18} />
                <span>{item.name}</span>
              </a>
            )
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-note-icon"><Headphones size={18} /></div>
          <p>Find your rhythm.</p>
          <span>Practice a little every day.</span>
        </div>
      </aside>

      {/* MOBILE NAVIGATION */}
      <div className="mobile-topbar">
        <a className="brand" href="#home">
          <span className="brand-icon"><Music2 size={20} /></span>
          <span>Lyric<span className="purple">Type.</span></span>
        </a>

        <button
          className="mobile-menu-button"
          onClick={() => setMobileMenu(!mobileMenu)}
          aria-label="Toggle menu"
        >
          {mobileMenu ? <X /> : <Menu />}
        </button>

        {mobileMenu && (
          <nav className="mobile-navigation">
            {navItems.map(item => {
              const Icon = item.icon
              return (
                <a
                  href={`#${item.id}`}
                  key={item.id}
                  className={activeSection === item.id ? 'nav-active' : ''}
                  onClick={() => {
                    setActiveSection(item.id)
                    setMobileMenu(false)
                  }}
                >
                  <Icon size={17} />
                  {item.name}
                </a>
              )
            })}
          </nav>
        )}
      </div>

      {/* MAIN CONTENT */}
      <main className="main" id="home">
        {/* INTRO */}
        <section className="intro">
          <div className="eyebrow"><span /> LISTEN <i>·</i> TYPE <i>·</i> IMPROVE</div>
          <h1>
            Turn your favourite songs
            <br />
            into <span>typing practice.</span>
          </h1>
          <p>Play a song, follow the lyrics, and build your typing rhythm.</p>
        </section>

        {/* PRACTICE SECTION */}
        <section className="practice-section" id="practice">
          <div className="workspace-heading">
            <div>
              <div className="section-kicker">YOUR PRACTICE SESSION</div>
              <h2>Music meets <span className="purple">typing.</span></h2>
            </div>
            <div className="live-pill"><span /> LIVE WORKSPACE</div>
          </div>

          <div className="workspace-card">
            {/* YOUTUBE PLAYER */}
            <div className="player-topline">
              <div className="player-label"><Video size={16} /> YOUTUBE PLAYER</div>
              <span>{videoId ? 'VIDEO LOADED' : 'READY WHEN YOU ARE'}</span>
            </div>

            <div className="video-area">
              {videoId ? (
                <div className="youtube-frame" ref={playerElementRef} />
              ) : (
                <div className="video-placeholder">
                  <div className="placeholder-symbol"><Video size={28} /></div>
                  <h3>Your music starts here</h3>
                  <p>Paste a YouTube link below to load your song.</p>
                </div>
              )}
            </div>

            {/* VIDEO URL + LANGUAGE + LOAD BUTTON */}
            <div className="video-url-row">
              <div className="url-input">
                <Video size={18} />
                <input
                  value={youtubeUrl}
                  onChange={event => setYoutubeUrl(event.target.value)}
                  onKeyDown={event => event.key === 'Enter' && loadVideo()}
                  placeholder="Paste YouTube video URL..."
                  aria-label="YouTube video URL"
                />
              </div>

              <select
                className="language-select"
                value={transcriptLanguage}
                onChange={event => setTranscriptLanguage(event.target.value)}
                aria-label="Lyrics language"
              >
                <option value="auto">Auto</option>
                <option value="mr">Marathi</option>
                <option value="hi">Hindi</option>
                <option value="en">English</option>
              </select>

              <button className="load-button" onClick={loadVideo} disabled={transcriptLoading}>
                {transcriptLoading ? 'Fetching...' : <><Play size={16} /> Load video</>}
              </button>
            </div>

            {transcriptMessage && (
              <p className="transcript-message" role="status">
                {transcriptLoading ? '⏳ ' : '♪ '}
                {transcriptMessage}
              </p>
            )}

            <div className="workspace-divider" />

            {/* LYRICS WORKSPACE */}
            <div className="lyrics-workspace">
              <div className="lyrics-heading">
                <div>
                  <div className="section-kicker">01 / LYRICS</div>
                  <h3>Follow the words</h3>
                  <p>
                    Captions move with the YouTube video. You can open the
                    editor if you want to view or change the reference text.
                  </p>
                </div>

                <button className="edit-button" onClick={() => setEditingLyrics(!editingLyrics)}>
                  <PencilLine size={15} />
                  {editingLyrics ? 'Hide editor' : 'Edit lyrics'}
                </button>
              </div>

              {/* COLLAPSIBLE REFERENCE EDITOR */}
              {editingLyrics && (
                <textarea
                  className="reference-input"
                  value={reference}
                  onChange={event => {
                    setReference(event.target.value)
                    setCaptionSegments([])
                    setTyped('')
                    setSeconds(0)
                    setRunning(false)
                  }}
                  placeholder="Fetched lyrics appear here. You can also paste your own reference text..."
                  rows={4}
                  aria-label="Reference lyrics"
                  spellCheck="false"
                />
              )}

              {/* COMPACT, TIME-SYNCHRONIZED KARAOKE TRACK */}
              {reference ? (
                <div className="karaoke-panel">
                  <div className="lyrics-panel-top">
                    <span>LIVE LYRICS TRACK</span>
                    <span>{videoPlaying ? '● PLAYING' : 'Ⅱ PAUSED'}</span>
                  </div>

                  {captionSegments.length > 0 ? (
                    <div className="karaoke-lines" aria-live="polite">
                      <p className="karaoke-previous">{previousCaption}</p>

                      <div className="karaoke-current">
                        {currentCaptionTokens.map((token, index) => {
                          if (/^\s+$/.test(token)) return token

                          const isActive = renderedWordIndex === activeWordIndex
                          renderedWordIndex += 1

                          return (
                            <span
                              key={index}
                              className={isActive ? 'karaoke-active-word' : ''}
                            >
                              {token}
                            </span>
                          )
                        })}
                      </div>

                      <p className="karaoke-next">{nextCaption}</p>
                    </div>
                  ) : (
                    <div className="karaoke-lines">
                      <div className="karaoke-current">
                        Timed captions are not available for this text.
                      </div>
                    </div>
                  )}

                  <div className="karaoke-footer">
                    <span>
                      {captionSegments.length && currentCaptionIndex >= 0
                        ? `Line ${currentCaptionIndex + 1} / ${captionSegments.length}`
                        : 'Waiting for timed captions'}
                    </span>
                    <span>
                      {Math.floor(videoTime / 60).toString().padStart(2, '0')}:
                      {Math.floor(videoTime % 60).toString().padStart(2, '0')}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="lyrics-empty">
                  <Keyboard size={20} />
                  <span>
                    Load a YouTube video with available captions to follow
                    the lyrics here.
                  </span>
                </div>
              )}

              {/* TYPING AREA */}
              <div className="typing-area">
                <div className="typing-label">
                  <label htmlFor="typing-input">02 / YOUR TYPING AREA</label>
                  <span>{typedChars.length} characters</span>
                </div>

                <textarea
                  id="typing-input"
                  className="typing-input"
                  value={typed}
                  onChange={handleTyping}
                  placeholder="Start typing the lyrics here..."
                  spellCheck="false"
                  autoCapitalize="off"
                  rows={5}
                />
              </div>

              {/* PRACTICE ACTIONS */}
              <div className="typing-actions">
                <div className="action-buttons">
                  <button className="start-button" onClick={() => setRunning(!running)}>
                    {running ? <Pause size={17} /> : <Play size={17} />}
                    {running ? 'Pause practice' : 'Start / resume'}
                  </button>

                  <button className="reset-button" onClick={resetPractice}>
                    <RotateCcw size={15} /> Reset
                  </button>
                </div>

                <div className="timer"><Clock3 size={16} /> {time}</div>
              </div>
            </div>
          </div>
        </section>

        {/* STATISTICS */}
        <section className="performance-section" id="statistics">
          <div className="section-heading">
            <div>
              <div className="section-kicker">03 / YOUR PERFORMANCE</div>
              <h2>Live statistics<span className="purple">.</span></h2>
            </div>
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon"><Zap /></div>
              <p>Net typing speed</p>
              <h3>{wpm} <small>WPM</small></h3>
              <span>Based on correct characters</span>
            </div>

            <div className="stat-card">
              <div className="stat-icon"><Target /></div>
              <p>Accuracy</p>
              <h3>{accuracy === null ? '—' : `${accuracy}%`}</h3>
              <span>{accuracy === null ? 'Add reference lyrics to check' : 'Correct / typed characters'}</span>
            </div>

            <div className="stat-card">
              <div className="stat-icon"><AlertCircle /></div>
              <p>Typing errors</p>
              <h3>{reference ? errors : '—'}</h3>
              <span>{reference ? 'Incorrect or extra characters' : 'Reference needed'}</span>
            </div>

            <div className="stat-card">
              <div className="stat-icon"><BarChart3 /></div>
              <p>Completion</p>
              <h3>{reference ? `${progress}%` : '—'}</h3>
              <span>Correct characters / reference</span>
            </div>
          </div>
        </section>

        {/* ACHIEVEMENTS */}
        <section id="achievements" className="extra-section">
          <div className="section-kicker">04 / ACHIEVEMENTS</div>
          <h2>Every keystroke makes you better.</h2>
          <p>Unlocked {unlockedAchievements} of {achievements.length} achievements.</p>

          <div className="achievement-grid">
            {achievements.map(achievement => (
              <div
                className={`achievement-card ${
                  achievement.unlocked ? 'achievement-unlocked' : 'achievement-locked'
                }`}
                key={achievement.title}
              >
                <div className="achievement-icon">
                  {achievement.unlocked ? achievement.icon : '🔒'}
                </div>
                <div className="achievement-details">
                  <h3>{achievement.title}</h3>
                  <p>{achievement.description}</p>
                  <span>{achievement.unlocked ? 'UNLOCKED' : 'NOT YET UNLOCKED'}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SETTINGS */}
        <section id="settings" className="extra-section">
          <div className="section-kicker">05 / SETTINGS</div>
          <h2>Your practice. Your pace.</h2>
          <p>More customization options coming soon.</p>
        </section>

        {/* FOOTER */}
        <footer>
          <span>Made for people who love music and learning.</span>
          <strong>LyricType © 2026</strong>
        </footer>
      </main>
    </div>
  )
}

export default App
