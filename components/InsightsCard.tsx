// Module-level cache — persists across requests in the same Node.js process
const cache = new Map<string, { tips: string[]; expiresAt: number }>()
const CACHE_TTL_MS = 5 * 60 * 1000 // 5 minutes

function getCached(userId: string): string[] | null {
  const entry = cache.get(userId)
  if (entry && entry.expiresAt > Date.now()) return entry.tips
  cache.delete(userId)
  return null
}

function setCached(userId: string, tips: string[]) {
  cache.set(userId, { tips, expiresAt: Date.now() + CACHE_TTL_MS })
}

function fmt(amount: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount)
}

function parseInsights(text: string): string[] {
  let cleaned = text.trim()
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim()
  const parsed = JSON.parse(cleaned)
  return Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === 'string') : []
}

function InsightsShell({ children }: { children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
        AI Insights
      </h2>
      <div className="bg-white rounded-xl border border-gray-100 p-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-2 h-2 rounded-full bg-violet-500" />
          <span className="text-xs font-semibold text-violet-500 uppercase tracking-wider">
            Powered by Gemini
          </span>
        </div>
        {children}
      </div>
    </section>
  )
}

type Props = {
  userId: string
  totalIncome: number
  totalExpenses: number
  budgetLimit: number | null
  upcomingExpenses: { title: string; amount: number; dueDate: Date | string }[]
  month: string
}

export async function InsightsCard({ userId, totalIncome, totalExpenses, budgetLimit, upcomingExpenses, month }: Props) {
  const apiKey = process.env.GEMINI_API_KEY

  if (!apiKey) {
    return (
      <InsightsShell>
        <p className="text-sm text-gray-400">Insights unavailable right now, check back later.</p>
      </InsightsShell>
    )
  }

  // Serve from cache if still fresh
  const cached = getCached(userId)
  if (cached) {
    return (
      <InsightsShell>
        <TipsList tips={cached} />
      </InsightsShell>
    )
  }

  const spendingPct = budgetLimit ? Math.round((totalExpenses / budgetLimit) * 100) : null
  const upcomingStr =
    upcomingExpenses.length > 0
      ? upcomingExpenses
          .map(
            (e) =>
              `- ${e.title}: ${fmt(e.amount)} due ${new Date(e.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
          )
          .join('\n')
      : 'None'

  const prompt = `You are a personal finance assistant. Analyze this data and provide exactly 2 to 3 short, actionable financial tips.

Financial Summary for ${month}:
- Monthly Income: ${fmt(totalIncome)}
- Monthly Expenses: ${fmt(totalExpenses)}
- Budget Limit: ${budgetLimit ? fmt(budgetLimit) : 'Not set'}${spendingPct !== null ? `\n- Budget Used: ${spendingPct}%` : ''}

Upcoming expenses (next 5 days):
${upcomingStr}

Rules:
- Each tip must be 1-2 sentences max
- Be specific and mention actual amounts when relevant
- Focus on upcoming payments, budget management, and savings opportunities
- Do NOT use markdown formatting in the tips

Respond ONLY with a valid JSON array of 2-3 strings. No other text.
Example: ["Tip one here.", "Tip two here.", "Tip three here."]`

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 400 },
        }),
        cache: 'no-store',
      }
    )

    if (!res.ok) {
      const status = res.status
      const message =
        status === 429
          ? 'Insights unavailable right now, check back later.'
          : 'Insights unavailable right now, check back later.'
      return (
        <InsightsShell>
          <p className="text-sm text-gray-400">{message}</p>
        </InsightsShell>
      )
    }

    const json = await res.json()
    const text: string = json.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
    const tips = parseInsights(text)

    if (tips.length === 0) {
      return (
        <InsightsShell>
          <p className="text-sm text-gray-400">Insights unavailable right now, check back later.</p>
        </InsightsShell>
      )
    }

    setCached(userId, tips)

    return (
      <InsightsShell>
        <TipsList tips={tips} />
      </InsightsShell>
    )
  } catch {
    return (
      <InsightsShell>
        <p className="text-sm text-gray-400">Insights unavailable right now, check back later.</p>
      </InsightsShell>
    )
  }
}

function TipsList({ tips }: { tips: string[] }) {
  return (
    <ul className="space-y-3">
      {tips.map((tip, i) => (
        <li key={i} className="flex gap-3 text-sm text-gray-700 leading-relaxed">
          <span className="text-gray-300 flex-shrink-0 font-medium">{i + 1}.</span>
          <span>{tip}</span>
        </li>
      ))}
    </ul>
  )
}

export function InsightsCardSkeleton() {
  return (
    <section>
      <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
        AI Insights
      </h2>
      <div className="bg-white rounded-xl border border-gray-100 p-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-2 h-2 rounded-full bg-violet-200 animate-pulse" />
          <span className="text-xs font-semibold text-violet-300 uppercase tracking-wider">
            Analyzing your finances…
          </span>
        </div>
        <div className="space-y-2.5">
          <div className="h-3.5 bg-gray-100 rounded-full animate-pulse w-full" />
          <div className="h-3.5 bg-gray-100 rounded-full animate-pulse w-4/5" />
          <div className="h-3.5 bg-gray-100 rounded-full animate-pulse w-full" />
          <div className="h-3.5 bg-gray-100 rounded-full animate-pulse w-3/4" />
        </div>
      </div>
    </section>
  )
}
