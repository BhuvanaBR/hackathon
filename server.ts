import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import twilio from "twilio";
import { aiService } from "./src/services/aiService";
import { serverDbService, adminDb } from "./src/services/serverDbService";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const VoiceResponse = twilio.twiml.VoiceResponse;

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.urlencoded({ extended: false }));
  app.use(express.json());

  // Twilio Voice Webhook
  app.post("/api/ivr/voice", (req, res) => {
    const twiml = new VoiceResponse();

    const gather = twiml.gather({
      numDigits: 1,
      input: ["dtmf", "speech"],
      speechTimeout: "auto",
      hints: "hindi, english, status, report",
      action: "/api/ivr/menu",
    });
    gather.say({ voice: 'Polly.Aditi', language: 'hi-IN' }, 
      "ग्राम-सेतु हेल्पलाइन में आपका स्वागत है। शिकायत दर्ज करने के लिए एक दबाएं या 'रिपोर्ट' बोलें। स्थिति जानने के लिए दो दबाएं या 'स्टेटस' बोलें।"
    );
    gather.say("Welcome to Gram Setu. To report an issue, press 1 or say report. To check status, press 2 or say status.");

    // If the user doesn't enter anything, loop
    twiml.redirect("/api/ivr/voice");

    res.type("text/xml");
    res.send(twiml.toString());
  });

  app.post("/api/ivr/menu", (req, res) => {
    const digit = req.body.Digits;
    const speechResult = (req.body.SpeechResult || "").toLowerCase();
    const twiml = new VoiceResponse();

    const isReport = digit === '1' || speechResult.includes('report') || speechResult.includes('एक') || speechResult.includes('शिकायत');
    const isStatus = digit === '2' || speechResult.includes('status') || speechResult.includes('दो') || speechResult.includes('स्थिति');

    if (isReport) {
      twiml.say({ voice: 'Polly.Aditi', language: 'hi-IN' }, "कृपया बीप के बाद अपनी समस्या विस्तार से बताएं। आप अपनी भाषा में बोल सकते हैं। समाप्त होने पर हैश दबाएं या चुप रहें।");
      twiml.record({
        action: "/api/ivr/handle-recording",
        maxLength: 60, // Enforced 1 minute limit
        finishOnKey: "#",
        playBeep: true,
        trim: "trim-silence",
        timeout: 5 // Stop recording if user is silent for 5 seconds
      });
    } else if (isStatus) {
      const gather = twiml.gather({
        numDigits: 8,
        input: ["dtmf", "speech"],
        action: "/api/ivr/handle-status-input",
        finishOnKey: "#",
        timeout: 8, // Wait 8 seconds for input
        speechTimeout: "auto"
      });
      gather.say("Please enter your tracking token digits followed by the hash key.");
      twiml.redirect("/api/ivr/voice");
    } else {
      twiml.say("I didn't quite catch that. Let's try again.");
      twiml.redirect("/api/ivr/voice");
    }

    res.type("text/xml");
    res.send(twiml.toString());
  });

  // Note: This endpoint handles the actual recording processing
  app.post("/api/ivr/handle-recording", async (req, res) => {
    const recordingUrl = req.body.RecordingUrl;
    const twiml = new VoiceResponse();

    twiml.say("Thank you. Your report is being processed. You will receive an SMS with your tracking token if registered. Goodbye.");
    twiml.hangup();

    // Background processing
    processRecording(recordingUrl, req.body.From).catch(err => {
      console.error("[IVR PROCESSOR ERROR]", err);
    });
    
    res.type("text/xml");
    res.send(twiml.toString());
  });

  app.post("/api/ivr/handle-status-input", async (req, res) => {
    const digits = req.body.Digits;
    const twiml = new VoiceResponse();

    if (!digits) {
      twiml.say("I didn't receive any input. Returning to main menu.");
      twiml.redirect("/api/ivr/voice");
    } else {
      console.log(`[IVR SYSTEM] Status check requested for digits: ${digits}`);
      try {
        const snap = await adminDb.collection('complaints')
          .orderBy('createdAt', 'desc')
          .limit(50)
          .get();
        
        const matchingComplaint = snap.docs.find(d => {
          const token = d.data().complaintToken || "";
          return token.includes(digits);
        });

        if (matchingComplaint) {
          const data = matchingComplaint.data();
          const status = data.status || 'Submitted';
          twiml.say(`Your report status is: ${status}.`);
          twiml.pause({ length: 1 });
          twiml.say("Thank you for using Gram Setu. Goodbye.");
        } else {
          twiml.say("I could not find a report matching that token. Please check the number and try again on our web portal.");
        }
      } catch (err) {
        console.error("Status check failed:", err);
        twiml.say("An error occurred while checking your status. Please try again later.");
      }
      twiml.hangup();
    }

    res.type("text/xml");
    res.send(twiml.toString());
  });

  app.post("/api/ivr/save-report", express.json(), async (req, res) => {
    const { text, from, analysis } = req.body;
    if (!text) return res.status(400).json({ error: "No text" });
    try {
      console.log(`[IVR LIVE] Saving report from ${from}`);
      const result = await serverDbService.submitComplaint({
        userId: 'ivr-system-live',
        phoneNumber: from,
        text,
        summary: analysis?.summary || text.substring(0, 50),
        category: analysis?.category || 'General',
        urgency: analysis?.urgency || 'Medium',
        location: { district: 'Mysuru', village: 'Nanjangud' },
        source: 'LIVE-PORTAL'
      });
      res.json({ success: true, token: result.token });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to save" });
    }
  });

  async function processRecording(url: string, from: string) {
    console.log(`[IVR SYSTEM] Processing recording: ${url} from ${from}`);
    
    try {
      // 1. Download audio
      // Append .wav if it's a Twilio URL without extension, though Twilio usually gives the direct file URL
      const response = await fetch(url);
      const arrayBuffer = await response.arrayBuffer();
      const base64Audio = Buffer.from(arrayBuffer).toString('base64');

      // 2. Transcribe using Gemini (Safety check for backend constraints)
      console.log(`[IVR SYSTEM] Transcribing audio with Gemini...`);
      let text = "Transcription pending (AI processing restricted on backend)";
      let transcriptionResults = null;

      try {
        transcriptionResults = await aiService.transcribeAudio(base64Audio, "Hindi, Kannada, and English");
        if (transcriptionResults) {
          text = transcriptionResults.translation || transcriptionResults.transcription || text;
        }
      } catch (aiErr) {
        console.warn("[IVR SYSTEM] AI Transcription failed on backend:", aiErr.message);
      }
      
      console.log(`[IVR SYSTEM] Resolved Text: ${text.substring(0, 100)}...`);

      // 3. AI Analysis
      let analysis = null;
      try {
        if (transcriptionResults) {
          analysis = await aiService.summarizeComplaint(text);
        }
      } catch (aiErr) {
        console.warn("[IVR SYSTEM] AI Summarization failed on backend:", aiErr.message);
      }

      // 4. Save to Firestore using serverDbService (bypassing rules)
      const result = await serverDbService.submitComplaint({
        userId: 'ivr-system',
        phoneNumber: from,
        text: text,
        summary: analysis?.summary || text.substring(0, 50),
        identityPreference: 'anonymous',
        category: analysis?.category || 'General',
        urgency: (transcriptionResults?.urgency_marker || analysis?.urgency === 'High') ? 'High' : (analysis?.urgency || 'Medium'),
        location: { district: 'Mysuru', village: 'Nanjangud' }, 
        source: 'IVR',
        audioUrl: url,
        rawTranscription: transcriptionResults?.transcription || ""
      });

      console.log(`[IVR SYSTEM] Complaint registered successfully. ID: ${result?.id}, Token: ${result?.token}`);

      // 5. Send SMS with token (if Twilio is fully configured)
      if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
        const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
        try {
          await client.messages.create({
            body: `GramSetu: Your report has been registered. Tracking Token: ${result?.token}. Visit our portal to track progress.`,
            from: process.env.TWILIO_PHONE_NUMBER,
            to: from
          });
          console.log(`[IVR SYSTEM] SMS Sent to ${from}`);
        } catch (smsErr) {
          console.warn("[IVR SYSTEM] Failed to send SMS:", smsErr);
        }
      }

    } catch (error) {
      console.error("[IVR SYSTEM] Failed to process recording:", error);
    }
  }

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
