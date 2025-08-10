import { useState, useEffect, useRef } from 'react';
import './App.css';

function BreathCoach({ onBack }) {
  // Physiological sigh: 2s inhale → 1s top-up → 6s exhale
  const PHASES = [
    { key: 'inhale', label: 'Inhale', ms: 2000 },
    { key: 'topup', label: 'Top-up inhale', ms: 1000 },
    { key: 'exhale', label: 'Long exhale', ms: 6000 },
  ];

  const [phaseIndex, setPhaseIndex] = useState(0);
  const [remaining, setRemaining] = useState(PHASES[0].ms);
  const [running, setRunning] = useState(false);
  const [cycles, setCycles] = useState(0);
  const [goal] = useState(5);

  // Refs to avoid stale state inside setInterval
  const phaseIndexRef = useRef(0);
  const tickRef = useRef(null);
  const phaseStartRef = useRef(Date.now());

  const stopTimer = () => {
    if (tickRef.current) {
      clearInterval(tickRef.current);
      tickRef.current = null;
    }
  };

  const startTimer = () => {
    phaseStartRef.current = Date.now();
    tickRef.current = setInterval(() => {
      const idx = phaseIndexRef.current;                 // always current
      const phaseMs = PHASES[idx].ms;
      const elapsed = Date.now() - phaseStartRef.current;
      const left = Math.max(phaseMs - elapsed, 0);
      setRemaining(left);

      if (left <= 0) {
        // compute next/prev from ref (no stale closure)
        const prev = phaseIndexRef.current;
        const next = (prev + 1) % PHASES.length;

        // increment one cycle ONLY when exhale -> inhale
        if (prev === PHASES.length - 1 && next === 0) {
          setCycles((c) => c + 1);
        }

        phaseIndexRef.current = next;
        setPhaseIndex(next);
        phaseStartRef.current = Date.now();

        if (navigator.vibrate) navigator.vibrate(15);
      }
    }, 50);
  };

  const toggleRunning = () => {
    if (running) {
      setRunning(false);
      stopTimer();
    } else {
      setRunning(true);
      startTimer();
    }
  };

  useEffect(() => {
    if (running && cycles >= goal) {
      setRunning(false);
      stopTimer();
    }
  }, [cycles, goal, running]);

  useEffect(() => {
    return () => stopTimer();
  }, []);

  const phase = PHASES[phaseIndex];
  const progress = 1 - remaining / phase.ms;
  const scale =
    phase.key === 'exhale' ? 1 + (1 - progress) * 0.35 : 1 + progress * 0.35;

  return (
    <>
      <img src="/logo.png" alt="Logo" className="logo" />

      <div className="breath-wrap" onClick={toggleRunning}>
        <div className="breath-circle" style={{ transform: `scale(${scale})` }} />
        <div className="coach-text">
          <div className="coach-phase">{phase.label}</div>
          <div className="coach-count">Cycle {Math.min(cycles, goal)} / {goal}</div>
          <div className="coach-hint">Tap anywhere to {running ? 'pause' : 'start'}</div>
        </div>
      </div>

      <div className="mini-controls">
        <button className="fade-button" onClick={toggleRunning}>
          {running ? 'Pause' : 'Start'}
        </button>
        <button
          className="fade-button"
          onClick={() => {
            stopTimer();
            setRunning(false);
            setCycles(0);
            setPhaseIndex(0);
            phaseIndexRef.current = 0;     // keep ref in sync
            setRemaining(PHASES[0].ms);
          }}
        >
          Reset
        </button>
        <button className="fade-button" onClick={onBack}>Back</button>
      </div>

      <div className="science-note">
        This follows the <em>physiological sigh</em>: quick inhale, small top-up, then a long exhale.
        Longer exhales stimulate the vagus nerve and calm heart rate fast.
      </div>
    </>
  );
}

function App() {
  // 'quote' → 'choice' → 'breathe' → 'chat'
  const [screen, setScreen] = useState('quote');

  // chat status images: 'idle' | 'thinking' | 'answered'
  const [chatStage, setChatStage] = useState('idle');

  const [randomQuote, setRandomQuote] = useState('');
  const [userInput, setUserInput] = useState('');
  const [displayText, setDisplayText] = useState('Talk to me — what’s stressing you out today?');
  const [aiResponse, setAiResponse] = useState('');
  const [history, setHistory] = useState([]);

  const quotes = [
    "Just six deep breaths can reduce cortisol levels — your stress hormone — by up to 20%.",
    "Your body can’t be anxious and relaxed at the same time. That’s why slow breathing works.",
    "Smiling, even if you don’t feel like it, can trick your brain into releasing dopamine.",
    "Just naming your emotion ('I feel anxious') lowers activity in your brain’s fear center.",
    "Looking at pictures of nature can lower your heart rate in under 60 seconds.",
    "The smell of lavender or pine can instantly reduce muscle tension and anxiety.",
    "Listening to water sounds slows your brain waves — like a mini meditation.",
    "You’ve already survived every hard day life has thrown at you. That’s 100% success.",
    "Feeling stressed doesn’t mean you’re weak — it means your brain is working hard to protect you.",
    "It's scientifically proven: the simple act of reading calming words can reduce stress.",
    "Exhaling longer than you inhale tells your nervous system: 'It’s safe now.'",
    "Your vagus nerve (your calming switch) loves humming, singing, and deep breathing.",
  ];

  useEffect(() => {
    const randomIndex = Math.floor(Math.random() * quotes.length);
    setRandomQuote(quotes[randomIndex]);
  }, []);

  const handleQuoteClick = () => setScreen('choice');

  const goToChat = () => {
    setScreen('chat');
    setChatStage('idle'); // show stress.png on entry
    setAiResponse('');
    setDisplayText('Talk to me — what’s stressing you out today?');
  };

  const handleSubmit = async () => {
    const currentQuestion = userInput.trim(); // capture latest input
    if (!currentQuestion) return;

    const safeHistory = Array.isArray(history) ? history : [];
    const newHistory = [...safeHistory, { role: 'user', content: currentQuestion }];

    setDisplayText(currentQuestion); // show user's message as subtitle
    setUserInput('');                // clear immediately for responsiveness
    setAiResponse('Thinking...');
    setChatStage('thinking');        // show thinking.png

    try {
      const response = await fetch('http://localhost:3000/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: currentQuestion, history: newHistory }),
      });

      const data = await response.json();
      setAiResponse(data.reply);
      if (Array.isArray(data.history)) setHistory(data.history);
      setChatStage('answered');      // show answer.png
    } catch (error) {
      console.error(error);
      setAiResponse('Oops, something went wrong. Try again later.');
      setChatStage('idle');
    }
  };

  const onChangeInput = (e) => {
    setUserInput(e.target.value);
    if (chatStage !== 'idle') setChatStage('idle'); // show stress.png while typing
  };

  const chatStatusImg =
    chatStage === 'thinking'
      ? '/thinking.png'
      : chatStage === 'answered'
      ? '/answer.png'
      : '/stress.png';

  return (
    <div className="screen">
      <div className={`container ${screen === 'quote' ? 'quote-screen' : ''}`}>

        {screen === 'quote' && (
          <>
            <img src="/logo.png" alt="Logo" className="logo" />
            <button className="quote-button quote-text" onClick={handleQuoteClick}>
              {randomQuote}
            </button>
          </>
        )}

        {screen === 'choice' && (
          <div className="choice-buttons">
            <img src="/logo.png" alt="Logo" className="logo" />
            <button className="fade-button" onClick={() => setScreen('breathe')}>
              Breathe with Me
            </button>
            <button className="fade-button" onClick={goToChat}>
              Get Some Advice
            </button>
          </div>
        )}

        {screen === 'breathe' && <BreathCoach onBack={() => setScreen('choice')} />}

        {screen === 'chat' && (
          <>
            {/* Back to main */}
            <button
              className="fade-button"
              style={{ width: 'auto', alignSelf: 'flex-start', padding: '0.5rem 1rem', marginBottom: '10px' }}
              onClick={() => setScreen('choice')}
            >
              ← Back
            </button>

            {/* Status image */}
            <img src={chatStatusImg} alt="status" className="logo" />

            <p className="subtitle">{displayText}</p>

            <div className="input-row">
              <textarea
                className="chat-input"
                placeholder="Type here..."
                value={userInput}
                onChange={onChangeInput}
              />
              <button className="enter-button" onClick={handleSubmit}>
                Enter
              </button>
            </div>

            {aiResponse && <p className="ai-response">{aiResponse}</p>}
          </>
        )}
      </div>
    </div>
  );
}

export default App;
