// Grey placeholder shown while a homepage section loads. It takes the same
// space as the loaded section (sizes in SectionSkeleton.css, measured from the
// live page) so nothing below it jumps when the real content arrives.
import "../../styles/SectionSkeleton.css";

export default function SectionSkeleton({
  size,
  variant = "row",
  heading = false,
  cards = 4,
  lines = 0,
  label = "Loading",
}) {
  return (
    <div className={`sk sk--${variant} sk-size--${size}`} role="status" aria-label={label}>
      {heading && <span className="sk-heading sk-shimmer" />}
      {variant === "banner" ? (
        <span className="sk-media sk-shimmer" />
      ) : (
        <div className="sk-row">
          {Array.from({ length: cards }, (_, i) => (
            <div className="sk-card" key={i}>
              <span className="sk-media sk-shimmer" />
              {Array.from({ length: lines }, (_, j) => (
                <span className="sk-line sk-shimmer" key={j} />
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
