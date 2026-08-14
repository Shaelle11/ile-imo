import { useState, useEffect } from "react"

export function useTypewriter(text, speed = 30, startDelay = 0) {
  const [displayed, setDisplayed] = useState("")

  useEffect(() => {
    let i = 0
    let interval

    const timeout = setTimeout(() => {
      setDisplayed("")

      interval = setInterval(() => {
        i++
        setDisplayed(text.slice(0, i))
        if (i >= text.length) clearInterval(interval)
      }, speed)
    }, startDelay)

    return () => {
      clearTimeout(timeout)
      clearInterval(interval)
    }
  }, [text, speed, startDelay])

  return displayed
}
