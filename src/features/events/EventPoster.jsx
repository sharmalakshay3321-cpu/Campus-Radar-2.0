import { useId, useRef, useState } from "react";
import { CalendarDays, Maximize2, X } from "lucide-react";
import { eventPoster } from "./eventStorage";

export default function EventPoster({ event, fallback = false, enlarge = false }) {
  const source = eventPoster(event);
  const [failed, setFailed] = useState("");
  const dialog = useRef(null);
  const dialogTitle = useId();
  const description = `Poster for ${event.title || "the event"}`;

  if (!source || source === failed) {
    return fallback ? <div className="event-poster-placeholder" aria-hidden="true"><CalendarDays size={21} /></div> : null;
  }

  return (
    <div className="event-poster">
      <img src={source} alt={description} onError={() => setFailed(source)} />
      {enlarge && (
        <>
          <button className="event-button event-poster-expand" type="button" onClick={() => dialog.current.showModal()}>
            <Maximize2 size={16} aria-hidden="true" /> Enlarge poster
          </button>
          <dialog ref={dialog} className="event-poster-dialog" aria-labelledby={dialogTitle}>
            <header>
              <p id={dialogTitle}>{event.title || "Event poster"}</p>
              <form method="dialog">
                <button className="event-button" aria-label="Close enlarged poster"><X size={20} aria-hidden="true" /></button>
              </form>
            </header>
            <img src={source} alt={description} />
          </dialog>
        </>
      )}
    </div>
  );
}
