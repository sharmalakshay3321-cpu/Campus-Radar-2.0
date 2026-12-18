import { useState } from "react";
import { initials } from "../clubs/clubUtils";

export default function IdentityImage({ name, source, className, fallback }) {
  const [failed, setFailed] = useState("");
  return (
    <span className={className} aria-hidden="true">
      {typeof source === "string" && source && source !== failed
        ? <img src={source} alt="" onError={() => setFailed(source)} />
        : fallback || initials(name)}
    </span>
  );
}
