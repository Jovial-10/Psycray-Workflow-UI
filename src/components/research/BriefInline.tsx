import type { ReactNode } from "react"

const TOKEN = /(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\)|https?:\/\/[^\s)]+)/g

/** Brief text with **bold**, [text](url) and bare URLs rendered; everything else plain. */
export function BriefInline({ text }: { text: string }) {
  const parts: ReactNode[] = text.split(TOKEN).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      )
    }
    const md = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/)
    const url = md?.[2] ?? (/^https?:\/\//.test(part) ? part.replace(/[.,;]+$/, "") : null)
    if (url) {
      return (
        <a
          key={i}
          href={url}
          target="_blank"
          rel="noreferrer"
          className="break-words text-foreground underline decoration-foreground/30 underline-offset-[3px] hover:decoration-foreground"
        >
          {md ? md[1] : url.replace(/^https?:\/\/(www\.)?/, "")}
        </a>
      )
    }
    return part
  })
  return <>{parts}</>
}
