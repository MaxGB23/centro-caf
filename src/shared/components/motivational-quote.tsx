"use client";

import { Quote } from "lucide-react";
import { useMemo } from "react";

const MOTIVATIONAL_QUOTES = [
  "Cada sesión es un paso hacia el bienestar",
  "Tu dedicación transforma vidas",
  "El éxito es la suma de pequeños esfuerzos diarios",
  "Céntrate en el progreso, no en la perfección",
  "Inspirando salud y equilibrio cada día",
  "La paciencia y la perseverancia son la clave del éxito",
  "Tu bienestar es tu mayor riqueza",
];

function useMotivationalQuote(quotes = MOTIVATIONAL_QUOTES, seed?: number) {
  return useMemo(() => {
    //  hydration fix: use seed if provided (server time), otherwise client time
    const day = seed ?? new Date().getDate();
    return quotes[day % quotes.length];
  }, [quotes, seed]);
}

interface QuoteProps {
  className?: string;
  seed?: number;
}

export function MotivationalQuoteCompact({ className, seed }: QuoteProps) {
  const todayQuote = useMotivationalQuote(MOTIVATIONAL_QUOTES, seed);

  return (
    <div className={`flex items-center gap-2 font-medium ${className}`}>
      <Quote className="size-3.5 text-blue-600 dark:text-blue-300 font-bold" />
      {/* espacio entre letras */}

      <span className="font-sans text-sm italic tracking-wider truncate max-w-[400px] xl:max-w-[600px] block">
        "{todayQuote}"ㅤ
      </span>
    </div>
  );
}

export function MotivationalQuoteCard({ className, seed }: QuoteProps) {
  const todayQuote = useMotivationalQuote(MOTIVATIONAL_QUOTES, seed);

  return (
    <div className={`px-4 lg:px-6 ${className}`}>
      <div className="relative overflow-hidden rounded-2xl bg-linear-to-r from-blue-300/5 via-indigo-600/5 to-blue-300/10 p-4 border border-blue-100/20 dark:border-blue-500/10 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 dark:bg-blue-400/10 dark:text-blue-400">
            <Quote className="size-5" />
          </div>
          <div className="space-y-0.5">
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
  );
}
