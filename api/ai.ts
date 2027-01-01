import { createOpenAI } from '@ai-sdk/openai';
import { generateText } from 'ai';

const gateway = createOpenAI({
  baseURL: 'https://ai-gateway.vercel.sh/v1',
  apiKey: process.env.AI_GATEWAY_API_KEY,
});

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { prompt } = req.body ?? {};

    if (typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ error: 'Prompt required' });
    }

    const { text } = await generateText({
      model: gateway('google/gemini-2.5-flash'),
      prompt: prompt.slice(0, 4000),
    });

    return res.status(200).json({ text });
  } catch (error) {
    console.error('AI request failed:', error);
    return res.status(500).json({ error: 'AI request failed' });
  }
}
