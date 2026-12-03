const API_KEY = 'AIzaSyB-68cC_1Fa1WEl6wbufdhFJjXwGykbrQY';

const url = `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash-002:generateContent?key=${API_KEY}`;

async function callGemini() {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [{ text: 'Halo, ini adalah tes Gemini API.' }],
        },
      ],
    }),
  });

  const data = await response.json();
  console.log('Respon dari Gemini:', JSON.stringify(data, null, 2));
}

callGemini();