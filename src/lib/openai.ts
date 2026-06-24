import OpenAI from 'openai'
import type { Question, QuizSettings } from '../types'

// MVP: 클라이언트에서 직접 호출 (사내망 VPN 전용 운영)
// Phase 2: Firebase Cloud Functions으로 이전 예정
const openai = new OpenAI({
  apiKey: import.meta.env.VITE_OPENAI_API_KEY,
  dangerouslyAllowBrowser: true,
})

export async function generateQuestions(
  content: string,
  settings: QuizSettings
): Promise<Omit<Question, 'id'>[]> {
  const difficultyMap = { easy: '쉬움', medium: '보통', hard: '어려움' }
  const typeMap = { multiple: '객관식 4지선다', short: '단답형', mixed: '혼합' }

  const prompt = `당신은 기업 교육용 퀴즈 문제를 생성하는 전문가입니다.

[입력 내용]
${content}

[요구사항]
- 문제 수: ${settings.questionCount}개
- 난이도: ${difficultyMap[settings.difficulty]}
- 유형: ${typeMap[settings.questionType]}
- 언어: 한국어

[출력 형식] 반드시 아래 JSON 형태의 객체로만 응답하세요. 다른 텍스트 없이.
{
  "questions": [
    {
      "order": 1,
      "type": "multiple",
      "question": "문제 내용",
      "options": ["보기1", "보기2", "보기3", "보기4"],
      "answer": "정답",
      "explanation": "해설 (2-3문장)"
    }
  ]
}

[주의사항]
- 정답이 항상 특정 위치(예: 첫 번째)에 오지 않도록 무작위 배치
- 오답 보기는 그럴듯하게 작성 (명백히 틀린 보기 지양)
- 해설은 왜 정답인지, 왜 다른 보기가 틀렸는지 포함
- short 유형은 options 배열을 빈 배열([])로 설정`

  const response = await openai.chat.completions.create({
    model: 'gpt-5.5',
    messages: [{ role: 'user', content: prompt }],
    max_completion_tokens: 4000,
    response_format: { type: 'json_object' },
  })

  const text = response.choices[0].message.content || '{"questions":[]}'
  console.log('[OpenAI 응답]', text.slice(0, 200))

  let parsed: Omit<Question, 'id'>[]
  try {
    const raw = JSON.parse(text)
    parsed = Array.isArray(raw) ? raw : raw.questions || raw.data || []
  } catch {
    const match = text.match(/\[[\s\S]*\]/)
    parsed = match ? JSON.parse(match[0]) : []
  }

  if (!parsed || parsed.length === 0) {
    throw new Error('AI가 문제를 생성하지 못했습니다.')
  }

  return parsed
}
