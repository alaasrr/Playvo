const LIST = [["#4AAEE0", 3, 62, 19, 0], ["#FFC906", 92, 54, 24, -9], ["#F58220", 88, 42, 17, -4], ["#7DC41B", 8, 46, 22, -14], ["#4AAEE0", 96, 38, 27, -20]] as const;

/** Balloons drifting up behind the page, near the edges so they never cover anything you read. */
export const Balloons = () => (
  <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden motion-reduce:hidden">
    {LIST.map(([color, x, w, time, delay]) => (
      <svg key={x} viewBox="0 0 60 130" className="balloon absolute top-full" style={{ left: `${x}%`, width: `min(${w}px, ${(w / 7.5).toFixed(1)}vw)`, animationDuration: `${time}s, 5s`, animationDelay: `${delay}s, ${delay}s`, color }}>
        <path d="M30 72q6 18 0 32t2 26" fill="none" stroke="#48608a" strokeWidth="1.2" />
        <ellipse cx="30" cy="35" rx="28" ry="34" fill="currentColor" /><path d="M25 74l5-7 5 7z" fill="currentColor" />
        <path d="M52 20c8 22-6 48-26 48 22-6 28-26 26-48z" fill="#14305c" opacity=".13" /><ellipse cx="19" cy="21" rx="6" ry="10" fill="#fff" opacity=".6" transform="rotate(25 19 21)" />
      </svg>
    ))}
  </div>
);
