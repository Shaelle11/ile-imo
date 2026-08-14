import { useState, useEffect, useRef } from "react"
import BookSpine from "./BookSpine"

export default function Bookshelf({ shelfRows = [] }) {
  const [openKey, setOpenKey] = useState(null)   // click-driven, always wins
  const [autoKey, setAutoKey] = useState(null)   // ambient, random
  const lastAutoKeyRef = useRef(null)
  const isUserActive = openKey !== null

  useEffect(() => {
    let timeoutId

    if (isUserActive) {
      return () => clearTimeout(timeoutId)
    }

    const openRandomBook = () => {
      const allKeys = shelfRows.flatMap((row, r) => row.map((_, c) => `${r}-${c}`))
      const candidates = allKeys.filter((k) => k !== lastAutoKeyRef.current)
      if (candidates.length === 0) return

      const nextKey = candidates[Math.floor(Math.random() * candidates.length)]
      lastAutoKeyRef.current = nextKey
      setAutoKey(nextKey)

      timeoutId = setTimeout(() => {
        setAutoKey(null)
        timeoutId = setTimeout(openRandomBook, 1800 + Math.random() * 2200)
      }, 2200)
    }

    timeoutId = setTimeout(openRandomBook, 2200)

    return () => clearTimeout(timeoutId)
  }, [isUserActive, shelfRows])

  return (
    <ul className="w-full max-w-[min(90vw,420px)] flex flex-col gap-6 list-none m-0 p-0">
      {shelfRows.map((row, rowIndex) => (
        <li key={rowIndex} className="flex gap-2 items-end w-full h-[130px]">
          {row.map((book, colIndex) => {
            const key = `${rowIndex}-${colIndex}`
            const isOpen = openKey === key || autoKey === key
            return (
              <BookSpine
                key={key}
                book={book}
                index={colIndex}
                isOpen={isOpen}
                onClick={() => setOpenKey(openKey === key ? null : key)}
              />
            )
          })}
        </li>
      ))}
    </ul>
  )
}