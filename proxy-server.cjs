// Proxy server to avoid CORS issues with Groq API
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');

const app = express();
app.use(cors());
app.use(express.json());

// Get Groq API key from environment variable
const GROQ_API_KEY = process.env.GROQ_API_KEY;

app.post('/api/analyze', async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!GROQ_API_KEY) {
      return res.status(400).json({ 
        error: 'GROQ_API_KEY not configured in .env file. Get free key from: https://console.groq.com'
      });
    }

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { 
            role: 'system', 
            content: 'You are an expert hiring manager. Analyze candidates objectively and respond ONLY with valid JSON in this exact format: {"overall_score": 75, "strengths": ["point1", "point2"], "concerns": ["point1"], "explanation": "text"}' 
          },
          { role: 'user', content: prompt }
        ],
        temperature: 0.5,
        max_tokens: 1024,
      }),
    });

    const data = await response.json();
    
    if (!response.ok) {
      return res.status(response.status).json({ 
        error: data.error?.message || 'Groq API error'
      });
    }

    let content = data.choices[0].message.content.trim();
    
    // Extract JSON if wrapped in markdown code blocks
    if (content.includes('```json')) {
      content = content.split('```json')[1].split('```')[0].trim();
    } else if (content.includes('```')) {
      content = content.split('```')[1].split('```')[0].trim();
    }
    
    const result = JSON.parse(content);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`Proxy server running on http://localhost:${PORT}`);
  if (!GROQ_API_KEY) {
    console.log('⚠️  GROQ_API_KEY not found in .env file');
    console.log('Get free key: https://console.groq.com');
  } else {
    console.log('✅ Groq AI configured');
  }
});
