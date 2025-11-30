// Load environment variables from .env file
require('dotenv').config(); 

// --- Configuration ---
// Read secrets and configuration from environment variables
const GEMINI_API_KEY = process.env.GEMINI_API_KEY; 
const SERVER_PORT = process.env.SERVER_PORT || 3001;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:3000'; // Default for local React dev

// --- Dependencies ---
const express = require('express');
const cors = require('cors');
const { GoogleGenAI } = require('@google/genai');

// --- Initialization ---
const app = express();
const ITI_MODEL = "gemini-2.5-flash-image-preview";

// Check for missing API Key before proceeding
if (!GEMINI_API_KEY || GEMINI_API_KEY === "AIzaSyCwHrvv-nDrD_xEjtFMvqvjooZNm05XeYo") {
    console.error("FATAL ERROR: GEMINI_API_KEY not set or invalid in .env file.");
    process.exit(1);
}

const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

// --- Middleware ---
// Allow cross-origin requests from the frontend running on a different port/domain.
app.use(cors({ origin: FRONTEND_ORIGIN })); 
app.use(express.json({ limit: '5mb' })); // Allows parsing of large JSON bodies (for Base64 image)

// --- Helper Functions ---

// Exponential Backoff implementation for reliable API calls
const withBackoff = async (fn, maxRetries = 3, delay = 1000) => {
    for (let i = 0; i < maxRetries; i++) {
        try {
            return await fn();
        } catch (error) {
            // Do not log retry attempts as errors in the console
            await new Promise(resolve => setTimeout(resolve, delay * Math.pow(2, i)));
            if (i === maxRetries - 1) throw error;
        }
    }
};

// --- API Endpoint: /generate-image ---
app.post('/generate-image', async (req, res) => {
    // 1. Input Validation and Extraction
    const { basePrompt, selectedStyleDescription, base64Image, mimeType } = req.body;

    if (!basePrompt || !selectedStyleDescription || !base64Image || !mimeType) {
        return res.status(400).json({ error: "Missing required parameters: prompt, style description, image data, or mime type." });
    }

    const finalPrompt = `Based on the attached image, perform the following transformation: "${basePrompt}". Render using style directive: "${selectedStyleDescription}"`;
    
    // 2. Construct API Payload
    const imagePart = {
        inlineData: {
            mimeType: mimeType,
            data: base64Image
        }
    };

    const contents = [
        { role: "user", parts: [{ text: finalPrompt }, imagePart] }
    ];

    const payload = {
        model: ITI_MODEL,
        contents: contents,
        config: {
            responseModalities: ["TEXT", "IMAGE"]
        }
    };
    
    console.log(`Processing request for prompt: ${basePrompt.substring(0, 30)}...`);

    try {
        // 3. Securely call the Gemini API with retry logic
        const response = await withBackoff(async () => {
            return ai.models.generateContent(payload);
        });

        // 4. Extract the generated image data
        const returnedBase64Data = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData)?.inlineData?.data;

        if (returnedBase64Data) {
            // 5. Send only the image data back to the client
            res.status(200).json({ image_data: returnedBase64Data });
        } else {
            // Handle case where API response is valid but contains no image
            console.error("API returned successfully, but no image data was found in the response.");
            res.status(500).json({ error: "Image generation failed on the model side (no visual output)." });
        }

    } catch (error) {
        console.error("Gemini API Error:", error.message);
        res.status(500).json({ error: "Failed to process image generation request due to a server or API error." });
    }
});


// --- Server Start ---
app.listen(SERVER_PORT, () => {
    console.log(`\nBackend API Proxy running securely at http://localhost:${SERVER_PORT}`);
    console.log(`Frontend Origin allowed: ${FRONTEND_ORIGIN}`);
    console.log("-----------------------------------------------------------------");
});