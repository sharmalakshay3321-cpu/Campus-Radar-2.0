import "./FeatureBanner.css";

export default function FeatureBanner({ title, tagline, image, tone }) {
  return (
    <header className={`feature-banner feature-banner--${tone}`}>
      <img className="feature-banner__art" src={image} alt="" />
      <div className="feature-banner__copy">
        <h1>{title}</h1>
        <p>{tagline}</p>
      </div>
    </header>
  );
}
