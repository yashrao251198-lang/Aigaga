import React, { useContext } from 'react'
import "./App.css"
import va from "./assets/ai.png"
import speakimg from "./assets/speak.gif"
import aigif from "./assets/aiVoice.gif"
import { FaMicrophone, FaTimes } from "react-icons/fa";
import { datacontext } from './context/UserContext.jsx';

function App() {
  let { recognition, speaking, setSpeaking, response, setResponse, heardText, setHeardText, pendingUrl, setPendingUrl, responseText, setResponseText, stopSpeaking } = useContext(datacontext)
 // speak( "hello, i'm gaga, your advanced virtual assistant. how can i help you today?")
   return (

  <div
    className={speaking ? 'main speaking-active' : 'main'}
    onClick={() => {
      if (speaking) stopSpeaking()
    }}
  >
    
   <img src={va} alt= "" id ="Aigaga"/>
   <span>i'm gaga, your advanced virtual assistant </span>
   {!speaking ? (
     <button
       onClick={(e) => {
         e.stopPropagation();
         if (!recognition || speaking) return;
         setHeardText("")
         setPendingUrl("")
         setResponseText("")
         setResponse(false)
         setSpeaking(true)
         recognition.start()
       }}
     >
       click here <FaMicrophone />
     </button>
   ) : (
     <div className="response">
       {!response ? (
         <img src={speakimg} alt="Listening" id="speak" />
       ) : (
         <img src={aigif} alt="AI speaking" id="aigif" />
       )}
       {!responseText && <p>{heardText ? `Heard: "${heardText}"` : "Listening..."}</p>}
       <p className="stop-hint">Tap anywhere to stop</p>
     </div>
   )}
   {responseText && (
     <div className="answer-box">
       <button
         className="remove-btn"
         onClick={(e) => {
           e.stopPropagation();
           if (speaking) stopSpeaking();
           setHeardText("");
           setPendingUrl("");
           setResponseText("");
         }}
       >
         <FaTimes /> Remove
       </button>
       <p className="ai-answer">{responseText}</p>
       {pendingUrl && (
         <a
           className="open-link"
           href={pendingUrl}
           target="_blank"
           rel="noreferrer"
           onClick={(e) => e.stopPropagation()}
         >
           Open YouTube in new tab
         </a>
       )}
     </div>
   )}
  </div>
  )
}

export default App
