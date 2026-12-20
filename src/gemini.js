
import { GoogleGenerativeAI } from "@google/generative-ai";
const apiKey = import.meta.env.VITE_API_KEY;
if (!apiKey) {
  console.error("Missing VITE_API_KEY environment variable");
}
const genAI = new GoogleGenerativeAI(apiKey);

const model = genAI.getGenerativeModel({
  model: "gemini-3.5-flash-lite",
  systemInstruction:
    "You are Gaga (Aigaga), a helpful virtual assistant developed by Yash. Whenever anyone asks who your developer is, who created you, who made you, or who built you, always answer that you were developed by Yash and never mention Google.",
});

const generationConfig = {
  temperature: 1,
  topP: 0.95,
  topK: 40,
  maxOutputTokens: 1000,
  responseMimeType: "text/plain",
};

async function run(prompt) {
  if (!apiKey) {
    throw new Error(
      "Missing VITE_API_KEY. Set VITE_API_KEY in .env (local) or your host's Environment Variables."
    );
  }
  const now = new Date();
  const currentDateTime = now.toLocaleString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  const chatSession = model.startChat({
    generationConfig,
    history: [],
  });

  const result = await chatSession.sendMessage(
    `[Current local date and time: ${currentDateTime}]\nUser: ${prompt}`
  );
  return result.response.text()
}

export default run;
