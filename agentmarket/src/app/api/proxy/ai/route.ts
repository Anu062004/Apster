/**
 * AI Inference API Proxy
 * Price: 0.005 USDC per call
 */

import { NextRequest, NextResponse } from 'next/server'
import { withX402Payment } from '@/lib/x402/middleware'

const API_NAME = 'AI Inference'
const API_ID = 'ai'
const PRICE_USDC = 0.005

// OpenAI API
const OPENAI_API_KEY = process.env.OPENAI_API_KEY
const OPENAI_BASE_URL = 'https://api.openai.com/v1'

async function aiHandler(request: NextRequest): Promise<NextResponse> {
  const { searchParams } = new URL(request.url)
  const prompt = searchParams.get('prompt')
  const model = searchParams.get('model') || 'gpt-3.5-turbo'

  if (!prompt) {
    return NextResponse.json(
      { error: 'Missing required parameter: prompt' },
      { status: 400 }
    )
  }

  // If no API key, return mock data
  if (!OPENAI_API_KEY) {
    return NextResponse.json(getMockAIResponse(prompt, model))
  }

  try {
    const response = await fetch(`${OPENAI_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 500,
      }),
    })

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status}`)
    }

    const data = await response.json()
    const choice = data.choices[0]

    return NextResponse.json({
      response: choice.message.content,
      model: data.model,
      tokensUsed: data.usage.total_tokens,
      finishReason: choice.finish_reason,
    })
  } catch (error) {
    console.error('AI API error:', error)
    return NextResponse.json(getMockAIResponse(prompt, model))
  }
}

function getMockAIResponse(prompt: string, model: string) {
  // Generate a mock response based on the prompt
  const responses: Record<string, string> = {
    default: `This is a simulated AI response to your prompt: "${prompt.slice(0, 50)}...". In a production environment, this would connect to OpenAI's API for real inference.`,
  }

  const promptLower = prompt.toLowerCase()
  let response = responses.default

  if (promptLower.includes('weather') || promptLower.includes('travel')) {
    response = `Based on the weather and air quality data, I recommend visiting cities with lower pollution levels and pleasant temperatures. Consider checking the AQI before planning outdoor activities.`
  } else if (promptLower.includes('recommend')) {
    response = `Based on my analysis, I recommend focusing on locations with better environmental conditions for your travel. Consider factors like air quality, weather, and local events.`
  } else if (promptLower.includes('explain') || promptLower.includes('what is')) {
    response = `Let me explain: ${prompt.replace(/explain|what is/gi, '').trim()} is a complex topic that involves multiple factors. For a comprehensive understanding, consider looking at recent research and expert opinions in the field.`
  }

  return {
    response,
    model: model,
    tokensUsed: Math.floor(response.length / 4),
    finishReason: 'stop',
  }
}

export const GET = withX402Payment(API_NAME, API_ID, PRICE_USDC, aiHandler)
export const POST = withX402Payment(API_NAME, API_ID, PRICE_USDC, aiHandler)
