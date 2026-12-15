const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent'

async function generate(prompt, fallback) {
  const key = import.meta.env.VITE_AI_API_KEY
  if (!key) return fallback
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 8000)
  try {
    const response = await fetch(`${endpoint}?key=${encodeURIComponent(key)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: 110, temperature: 0.7 } }),
    })
    if (!response.ok) throw new Error(`Gemini request failed (${response.status})`)
    const result = await response.json()
    const text = result.candidates?.[0]?.content?.parts?.map((part) => part.text).join('').trim()
    if (!text) throw new Error('Gemini returned no generated text')
    return text
  } catch (error) {
    console.warn('Using a local SkillSwap AI fallback.', error)
    return fallback
  } finally {
    clearTimeout(timeout)
  }
}

export function generateMatchInsight(me, other, matchInfo) {
  const teach = matchInfo.theyCanTeach.join(', ')
  const learn = matchInfo.youCanTeach.join(', ')
  const fallback = `${other.name} can help you learn ${teach}, while you can share ${learn}. You have a genuinely two-way skill exchange to build on.`
  return generate(
    `In one friendly, concise sentence, explain this reciprocal student skill exchange. ${me.name} wants ${teach}; ${other.name} wants ${learn}. Do not invent details.`,
    fallback,
  )
}

export function generateIcebreaker(me, other, skillA, skillB) {
  const fallback = `Hi ${other.name.split(' ')[0]}! I saw you're interested in ${skillA}. I can help you with ${skillB} in return—would you like to plan a quick first session?`
  return generate(
    `Write a warm, short first message from ${me.name} to ${other.name} proposing a student skill exchange. They can teach ${skillA}; I can teach ${skillB}. Avoid claims not provided.`,
    fallback,
  )
}
