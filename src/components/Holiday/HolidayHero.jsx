// Decoration behind the home page hero. Positions are fixed, so it looks the same on every load.

const spread = (i, step, offset = 0) => (offset + i * step) % 100;

const BULBS = ["#BC2032", "#D9A441", "#368841", "#255099"];
const PAPER = ["#D9A441", "#255099", "#BC2032", "#8FB0EC"];

const WIRE = 160;
const Lights = () => (
  <svg
    className="absolute top-0 left-1/2 -translate-x-1/2 w-[2560px] h-12"
    viewBox="0 0 2560 48"
  >
    {Array.from({ length: 2560 / WIRE }, (_, i) => (
      <g key={i} transform={`translate(${i * WIRE} 0)`}>
        <path d={`M0 1Q${WIRE / 2} 48 ${WIRE} 1`} fill="none" stroke="#3B3B44" strokeWidth="1.5" />
        {[0.25, 0.5, 0.75].map((t, j) => (
          <g key={t} transform={`translate(${t * WIRE} ${94 * t * (1 - t) + 1})`}>
            <rect x="-2.5" y="-1" width="5" height="5" fill="#3B3B44" />
            <ellipse
              cy="11"
              rx="5.5"
              ry="7.5"
              fill={BULBS[(i * 3 + j) % BULBS.length]}
              className="holiday-glow"
              style={{ animationDelay: `${((i + j) % 4) * -0.9}s` }}
            />
          </g>
        ))}
      </g>
    ))}
  </svg>
);

const Snow = () =>
  Array.from({ length: 60 }, (_, i) => {
    const size = 3 + (i % 5) * 1.5;
    return (
      <span
        key={i}
        className={`holiday-snow absolute rounded-full bg-white ${i % 2 ? "hidden md:block" : ""}`}
        style={{
          left: `${spread(i, 37.7, 3)}%`,
          top: `${8 + spread(i, 23.3, 5) * 0.8}%`,
          width: size,
          height: size,
          animationDuration: `${7 + (i % 6)}s`,
          animationDelay: `${-(i % 11)}s`,
        }}
      />
    );
  });

const Confetti = () =>
  Array.from({ length: 34 }, (_, i) => (
    <span
      key={i}
      // On phones the text sits lower, so only the top band shows
      className={`holiday-confetti absolute rounded-[1px] ${i % 2 || i % 3 === 0 ? "hidden md:block" : ""}`}
      style={{
        left: `${spread(i, 41.3, 2)}%`,
        // Top and bottom bands only, clear of the headline
        top: `${i % 3 ? spread(i, 5.3, 1) * 0.18 : 84 + (i % 5) * 3}%`,
        width: 5 + (i % 3),
        height: 9 + (i % 4),
        background: PAPER[i % PAPER.length],
        rotate: `${i * 47}deg`,
        animationDuration: `${6 + (i % 5)}s`,
        animationDelay: `${-(i % 9)}s`,
      }}
    />
  ));

const Firework = ({ color, className }) => (
  <svg className={`absolute ${className}`} viewBox="-50 -50 100 100">
    <g stroke={color} strokeWidth="3" strokeLinecap="round" className="holiday-glow">
      {Array.from({ length: 14 }, (_, i) => (
        <line key={i} y1="-17" y2="-47" transform={`rotate(${(i * 360) / 14})`} />
      ))}
    </g>
  </svg>
);

const HolidayHero = ({ season }) => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
    {season.key === "christmas" ? (
      <>
        <Snow />
        {/* Hangs just below the 64px fixed header */}
        <div className="absolute top-16 inset-x-0 h-12">
          <Lights />
        </div>
        <svg
          className="absolute bottom-0 inset-x-0 w-full h-10 md:h-14"
          viewBox="0 0 1280 56"
          preserveAspectRatio="none"
        >
          <path d="M0 30Q260 -6 580 28T1280 14V56H0Z" fill="#fff" />
        </svg>
      </>
    ) : (
      <>
        <Confetti />
        <Firework color="#D9A441" className="hidden lg:block w-24 h-24 top-24 left-[24%]" />
        <Firework color="#255099" className="hidden md:block w-20 h-20 bottom-6 left-[4%]" />
      </>
    )}
  </div>
);

export default HolidayHero;
