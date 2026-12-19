import React, { createContext, useMemo, useRef, useState } from 'react'
import run from '../gemini.js';
export const datacontext = createContext()

function extractYouTubeQuery(message) {
  let cleaned = message
    .toLowerCase()
    .replace(/\byou\s+tube\b/g, 'youtube')
    .replace(/\b(in\s+)?(a\s+)?new\s+tab(\s+(of|for))?\b/g, ' ')
    .replace(/\b(please|can you|could you)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const onYouTubeMatch = cleaned.match(/^(?:search|play|find|watch|open)?\s*(.+?)\s+(?:on|in)\s+youtube$/);
  if (onYouTubeMatch && onYouTubeMatch[1].trim()) {
    return onYouTubeMatch[1].trim();
  }

  cleaned = cleaned
    .replace(/^(?:open|go to|launch|start)\s+(?:the\s+)?(?:of\s+|for\s+)?youtube\b/, '')
    .replace(/\byoutube\b/, '')
    .replace(/^\s*(?:and\s+)?(?:search|play|find|watch|for)\s+/i, '')
    .trim();

  return cleaned;
}

function UserContext({ children }) {
  const [speaking, setSpeaking] = useState(false)
  const [responseText, setResponseText] = useState("")
  const [heardText, setHeardText] = useState("")
  const [pendingUrl, setPendingUrl] = useState("")
  const [response, setResponse] = useState(false)
  const isStopped = useRef(false)

  function speak(text) {
    if (!text) {
      setSpeaking(false);
      setResponse(false);
      return;
    }
    window.speechSynthesis.cancel();
    let text_speak = new SpeechSynthesisUtterance(text);
    text_speak.volume = 1;
    text_speak.rate = 1;
    text_speak.pitch = 1;
    text_speak.lang = "hi-GB";
    text_speak.onend = () => {
      setSpeaking(false);
      setResponse(false);
    };
    text_speak.onerror = (e) => {
      if (e.error !== "interrupted" && e.error !== "canceled") {
        console.error("Speech error:", e);
      }
      setSpeaking(false);
      setResponse(false);
    };
    window.speechSynthesis.speak(text_speak);
  }

  async function aiResponse(prompt) {
    isStopped.current = false;
    try {
      let text = await run(prompt)
      if (isStopped.current) return;
      const cleanText = (text || "")
        .replace(/[*#_`]/g, '')
        .replace(/(trained|created|developed|built|made)\s+by\s+google/gi, '$1 by Yash');
      console.log("AI response:", cleanText);
      setResponseText(cleanText)
      setResponse(true)
      speak(cleanText)
    } catch (err) {
      if (isStopped.current) return;
      console.error("AI error:", err);
      setResponseText("Sorry, something went wrong. Check the console.")
      setSpeaking(false);
      setResponse(false);
    }
  }

  function takeCommand(command) {
    const msg = command.toLowerCase().replace(/\byou\s+tube\b/g, 'youtube').trim();
    const isYouTubeCommand =
      msg.includes("youtube") &&
      (/\b(open|play|search|watch|launch|go to|new tab)\b/.test(msg) || msg === "youtube");

    if (isYouTubeCommand) {
      const query = extractYouTubeQuery(msg);
      const url = query
        ? `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`
        : "https://www.youtube.com/";
      const reply = query ? `Opening YouTube for ${query}` : "Opening YouTube";

      const tab = window.open(url, "_blank");
      if (tab) {
        tab.opener = null;
        setPendingUrl("");
        setResponseText(reply);
        setResponse(true);
        speak(reply);
      } else {
        const blockedMsg = "Pop-up blocked. Allow pop-ups for this site or click the button below to open YouTube.";
        setPendingUrl(url);
        setResponseText(blockedMsg);
        setResponse(true);
        speak("Pop-up blocked. Click the link below to open YouTube.");
      }
      return;
    }

    const cleanQuestion = msg.replace(/\b(please|can you|could you)\b/g, '').replace(/\s+/g, ' ').trim();
    const asksDateAndTime =
      /^(?:what(?:'s|\s+is)\s+(?:the\s+|today'?s?\s+)?|tell\s+me\s+(?:the\s+)?|show\s+(?:me\s+)?|give\s+(?:me\s+)?)?(?:current\s+|today'?s?\s+)?(?:date\s+and\s+time|time\s+and\s+date)(?:\s+now|\s+today)?$/.test(cleanQuestion);
    const asksDate =
      asksDateAndTime ||
      /^(?:(?:what(?:'s|\s+is)|tell\s+me)\s+(?:the\s+|today'?s?\s+)?)?(?:today'?s?\s+|current\s+)?date(?:\s+today)?$/.test(cleanQuestion) ||
      /^what\s+day\s+is\s+(?:it|today)$/.test(cleanQuestion) ||
      cleanQuestion === "today";
    const asksTime =
      asksDateAndTime ||
      /^(?:(?:what(?:'s|\s+is)|tell\s+me)\s+(?:the\s+)?)?(?:current\s+)?time(?:\s+now|\s+right\s+now)?$/.test(cleanQuestion);

    if (asksDate || asksTime) {
      const now = new Date();
      const dateStr = now.toLocaleDateString(undefined, {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });
      const timeStr = now.toLocaleTimeString(undefined, {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });

      let reply = "";
      if (asksDate && asksTime) {
        reply = `Today's date is ${dateStr} and the time is ${timeStr}.`;
      } else if (asksDate) {
        reply = `Today's date is ${dateStr}.`;
      } else {
        reply = `The current time is ${timeStr}.`;
      }

      setPendingUrl("");
      setResponseText(reply);
      setResponse(true);
      speak(reply);
      return;
    }

    setPendingUrl("");
    aiResponse(command);
  }

  const recognition = useMemo(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return null;
    const rec = new SpeechRecognition();
    rec.lang = "en-IN";
    rec.interimResults = true;
    rec.continuous = false;

    let gotFinalResult = false;
    rec.onstart = () => {
      gotFinalResult = false;
      isStopped.current = false;
    };
    rec.onresult = (e) => {
      let interim = "";
      let finalTranscript = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const piece = e.results[i][0].transcript;
        if (e.results[i].isFinal) {
          finalTranscript += piece;
        } else {
          interim += piece;
        }
      }

      if (interim.trim()) {
        setHeardText(interim.trim());
      }

      if (finalTranscript.trim()) {
        gotFinalResult = true;
        const cleanVoice = finalTranscript.trim();
        setHeardText(cleanVoice);
        console.log("Recognized:", cleanVoice);
        takeCommand(cleanVoice);
      }
    };
    rec.onerror = (e) => {
      if (e.error !== "aborted") {
        console.error("Recognition error:", e);
      }
      setSpeaking(false);
      setResponse(false);
    };
    rec.onend = () => {
      if (!gotFinalResult) {
        setSpeaking(false);
        setResponse(false);
      }
    };
    return rec;
  }, []);

  function stopSpeaking() {
    isStopped.current = true;
    window.speechSynthesis.cancel();
    try {
      recognition?.abort();
    } catch {
      // Ignore if recognition is not currently running
    }
    setSpeaking(false);
    setResponse(false);
  }

  let value = {
    recognition,
    speaking,
    setSpeaking,
    response,
    setResponse,
    heardText,
    setHeardText,
    pendingUrl,
    setPendingUrl,
    responseText,
    setResponseText,
    takeCommand,
    stopSpeaking
  }
  return (

    <div>
     <datacontext.Provider value={value}>

   {children}

   </datacontext.Provider>

    </div>
  )
} 


export default UserContext