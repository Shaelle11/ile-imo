export default function SpineStrip({
  count,
  className = "",
  borderColor = "border-ink/60",
  hoverColor = "",
  gap = "gap-[3px]",
}) {
  return (
    <div className={`flex items-end ${gap} ${className}`}>
      {Array.from({ length: count }).map((_, i) => {
        const leaning = i % 6 === 2
        return (
          <div
            key={i}
            className={`flex-1 border rounded-[2px] ${borderColor} ${hoverColor} transition-colors duration-200`}
            style={{
              height: `${60 + ((i * 37) % 41)}%`,
              transform: leaning ? "rotate(7deg)" : "none",
              transformOrigin: "bottom right",
            }}
          />
        )
      })}
    </div>
  )
}