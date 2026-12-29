import { useLayoutEffect, useRef } from "react"

// The smallest size the order sheets' panels are designed for.
const MIN_WIDTH = 1610
const MIN_HEIGHT = 770

// Scales the board until its minimum size fits, then widens or heightens it to the
// screen's own shape, so it covers the whole screen without stretching any text.
export function fitBoard(screen: HTMLElement, board: HTMLElement) {
  const { clientWidth, clientHeight } = screen
  if (!clientWidth || !clientHeight) return
  const scale = Math.min(clientWidth / MIN_WIDTH, clientHeight / MIN_HEIGHT)
  board.style.width = `${clientWidth / scale}px`
  board.style.height = `${clientHeight / scale}px`
  board.style.transform = `scale(${scale})`
}

// Put `screenRef` on the full-screen wrapper and `boardRef` on the board inside it.
// Watching the wrapper also catches browser zoom, sidebars and rotation.
export function useFitBoard() {
  const screenRef = useRef<HTMLDivElement>(null)
  const boardRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const screen = screenRef.current
    const board = boardRef.current
    if (!screen || !board) return
    fitBoard(screen, board)
    const observer = new ResizeObserver(() => fitBoard(screen, board))
    observer.observe(screen)
    return () => observer.disconnect()
  }, [])

  return { screenRef, boardRef }
}
