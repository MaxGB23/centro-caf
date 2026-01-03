"use client"

import { useMemo } from "react"
import { Quote } from "lucide-react"

const MOTIVATIONAL_QUOTES = [
  "Cada sesión es un paso hacia el bienestar",
  "Tu dedicación transforma vidas",
  "El éxito es la suma de pequeños esfuerzos diarios",
  "Céntrate en el progreso, no en la perfección",
  "Inspirando salud y equilibrio cada día",
  "La paciencia y la perseverancia son la clave del éxito",
  "Tu bienestar es tu mayor riqueza",
]

export function MotivationalQuote() {
  const todayQuote = useMemo(() => {
    const day = new Date().getDate()
    return MOTIVATIONAL_QUOTES[day % MOTIVATIONAL_QUOTES.length]
  }, [])

  return (
    <div className="px-4 lg:px-6">
      <div className="relative overflow-hidden rounded-2xl bg-linear-to-r from-blue-300/5 via-indigo-600/5 to-blue-300/10 p-4 border border-blue-100/20 dark:border-blue-500/10 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 dark:bg-blue-400/10 dark:text-blue-400">
            <Quote className="size-5" />
          </div>
          <div className="space-y-0.5">
            {/* <h2 className="text-sm font-medium text-blue-600/80 dark:text-blue-400/80 uppercase tracking-wider">
              Mensaje del día
            </h2> */}
            <p className="text-lg font-semibold tracking-tight text-foreground/90 md:text-xl italic">
              "{todayQuote}"
            </p>
          </div>
        </div>

        {/* Subtle decorative elements */}
        <div className="absolute -right-4 -top-4 size-24 rounded-full bg-blue-500/5 blur-2xl" />
        <div className="absolute -bottom-8 left-1/4 size-32 rounded-full bg-indigo-500/5 blur-3xl" />
      </div>
    </div>
  )
}
