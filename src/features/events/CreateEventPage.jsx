import BackLink from "../../components/BackLink";
import { useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import {
  FileText,
  Info,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { createId, getCurrentUser, ownsRecord } from "../../utils/storage";
import { EVENT_CATEGORIES, eventCategories, eventDateTime, eventPath, eventStatus, eventTimeInput, externalEventLink, isEventOwner, saveEvent, readEvents, validEventDate } from "./eventStorage";
import "./EventsPage.css";
import "./CreateEventPage.css";

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

const INITIAL_FORM = {
  title: "",
  categories: [],
  date: "",
  time: "",
  endTime: "",
  location: "",
  capacity: "",
  tags: "",
  registrationLink: "",
  contactInfo: "",
  remarks: "",
  description: "",
};

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Unable to read the selected file."));
    reader.readAsDataURL(file);
  });
}

function CreateEventPage() {
  const { eventId } = useParams();
  const account = useOutletContext();
  const event = eventId ? readEvents().find((item) => String(item.id) === eventId) : null;

  if (eventId && (!event || eventStatus(event) === "Deleted" || !isEventOwner(account, event))) {
    return <main className="create-event-page"><div className="create-event-container"><h1>Event editing unavailable</h1><p>Only the organizing club can edit an existing event.</p><BackLink to="/events">Back to Events</BackLink></div></main>;
  }

  return <EventForm key={eventId || "new"} account={account} original={event} />;
}

function EventForm({ account, original }) {
  const navigate = useNavigate();
  const [form, setForm] = useState(() => original ? {
    ...Object.fromEntries(Object.keys(INITIAL_FORM).map((key) => [key, String(original[key] ?? INITIAL_FORM[key])])),
    categories: eventCategories(original),
    date: original.date || original.eventDate || "",
    time: eventTimeInput(original.time || original.startTime),
    endTime: eventTimeInput(original.endTime),
    location: original.location || original.venue || "",
    tags: Array.isArray(original.tags) ? original.tags.join(", ") : original.tags || "",
  } : INITIAL_FORM);
  const [removeStored, setRemoveStored] = useState(false);
  const storedAttachment = removeStored ? null : original?.attachment;
  const [attachment, setAttachment] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previousForm) => ({
      ...previousForm,
      [name]: value,
    }));

    setError("");
  }

  function handleFileChange(event) {
    setError("");
    const file = event.target.files?.[0];

    if (!file) {
      setAttachment(null);
      setPreviewUrl("");
      return;
    }

    const image = file.type.startsWith("image/");
    const documentFile = /\.(pdf|docx?|pptx?|txt)$/i.test(file.name);
    if ((!image && !documentFile) || file.size > MAX_FILE_SIZE) {
      setError("Choose an image, PDF, Word, PowerPoint or text file of 2 MB or less.");
      event.target.value = "";
      setAttachment(null);
      setPreviewUrl("");
      return;
    }

    setAttachment(file);
    if (image) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl("");
    }
  }

  function clearAttachment() {
    setAttachment(null);
    setPreviewUrl("");
    setRemoveStored(true);
    const input = document.getElementById("event-attachment");
    if (input) input.value = "";
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const user = getCurrentUser();

    if (!ownsRecord(user, account, "club")) {
      setError(
        "Only signed-in club accounts with a valid account ID can create events."
      );
      return;
    }

    const title = form.title.trim();
    const location = form.location.trim();
    const description = form.description.trim();
    const registrationLink = form.registrationLink.trim();
    const capacityValue = form.capacity.trim();

    if (!title || !form.date || !form.time || !location || !description) {
      setError("Please complete all required fields before publishing.");
      return;
    }

    if (!form.categories.length) {
      setError("Select at least one category.");
      return;
    }

    if (!validEventDate(form.date) || !eventTimeInput(form.time) ||
        (form.endTime && !eventTimeInput(form.endTime))) {
      setError("Enter a valid event date and time.");
      return;
    }

    if (form.endTime && form.endTime <= form.time) {
      setError("End time must be later than the start time on the same day.");
      return;
    }

    const scheduleChanged = !original || form.date !== (original.date || original.eventDate) ||
      form.time !== eventTimeInput(original.time || original.startTime) ||
      form.endTime !== eventTimeInput(original.endTime);
    if (scheduleChanged && eventDateTime(form) <= Date.now()) {
      setError("Choose a start date and time in the future.");
      return;
    }

    if (!registrationLink && (!original || original.registrationLink)) {
      setError("Paste the event registration link before saving.");
      return;
    }

    if (registrationLink && !externalEventLink(registrationLink)) {
      setError("Enter a registration link starting with https:// or http://.");
      return;
    }

    if (capacityValue && (!Number.isInteger(Number(capacityValue)) || Number(capacityValue) < 1)) {
      setError("Capacity must be a positive whole number.");
      return;
    }

    setIsSaving(true);

    try {
      let savedAttachment = storedAttachment ?? null;

      if (attachment) {
        const dataUrl = await readFileAsDataURL(attachment);
        savedAttachment = {
          name: attachment.name,
          type: attachment.type || "application/octet-stream",
          size: attachment.size,
          dataUrl,
        };
      }

      if (!ownsRecord(getCurrentUser(), user)) {
        setError("Your account changed while the event was being prepared.");
        return;
      }
      const existingEvents = readEvents();
      const latest = original && existingEvents.find((item) => String(item.id) === String(original.id));
      if (original && (!latest || !isEventOwner(user, latest) || eventStatus(latest) === "Deleted" ||
          latest.updatedAt !== original.updatedAt || latest.status !== original.status)) {
        setError("This event changed while you were editing. Reopen it and try again.");
        return;
      }

      const tagsList = form.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);

      const newEvent = {
        ...(latest || {
          id: createId("event"),
          organizer: user.name,
          clubId: user.id,
          createdById: user.id,
          createdByType: "club",
          createdAt: new Date().toISOString(),
        }),
        title,
        category: form.categories[0],
        categories: form.categories,
        date: form.date,
        time: form.time,
        endTime: form.endTime || "",
        location,
        capacity: capacityValue ? Number(capacityValue) : null,
        tags: tagsList,
        registrationLink,
        contactInfo: form.contactInfo.trim(),
        remarks: form.remarks.trim(),
        attachment: savedAttachment,
        description,
        ...(latest ? { updatedAt: new Date().toISOString() } : {}),
      };

      saveEvent(user, newEvent, latest);
      navigate(eventPath(newEvent.id));
    } catch {
      setError(
        "The event could not be saved. Try a smaller file or check your browser's local storage."
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className="create-event-page">
      <div className="create-event-container">
        <BackLink to="/events">Back to Events</BackLink>

        <header className="create-event-header">
          <span className="create-event-eyebrow">
            CAMPUS RADAR / CLUB STUDIO
          </span>
          <h1>{original ? "Edit your event" : "Bring your event to life."}</h1>
          <p>
            Share your idea with campus. Add the schedule, registration link,
            poster, and key details so students know when and how to join.
          </p>
        </header>

        <form className="create-event-form" onSubmit={handleSubmit} noValidate>
          <div className="create-event-form__heading">
            <div>
              <span className="create-event-form__step">EVENT STUDIO</span>
              <h2>{original ? "Event details" : "Create an event"}</h2>
            </div>
            <span className="create-event-form__badge">
              <Sparkles size={14} aria-hidden="true" /> Club post
            </span>
          </div>

          {error && (
            <div className="create-event-error" role="alert">
              {error}
            </div>
          )}

          <section className="create-event-section">
            <h3 className="create-event-section__title">About the event</h3>

            <div className="create-event-field">
              <label htmlFor="event-title">Event name *</label>
              <input
                id="event-title"
                name="title"
                type="text"
                placeholder="e.g. Campus Code Clash"
                value={form.title}
                onChange={handleChange}
                maxLength={100}
                required
              />
            </div>

            <fieldset className="event-category-picker">
              <legend>Categories *</legend>
              <div className="event-category-options">
                {[...new Set([...EVENT_CATEGORIES, ...form.categories])].map((name) => (
                  <button className="event-category-chip" type="button" key={name}
                    aria-pressed={form.categories.includes(name)}
                    onClick={() => {
                      setForm((current) => ({
                        ...current,
                        categories: current.categories.includes(name)
                          ? current.categories.filter((category) => category !== name)
                          : [...current.categories, name],
                      }));
                      setError("");
                    }}>
                    {name}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="create-event-form__row">
              <div className="create-event-field">
                <label htmlFor="event-tags">Topics / tags (optional)</label>
                <input
                  id="event-tags"
                  name="tags"
                  type="text"
                  placeholder="e.g. AI, Beginners Welcome, Prizes"
                  value={form.tags}
                  onChange={handleChange}
                  maxLength={140}
                />
                <small className="create-event-hint">Separate tags with commas.</small>
              </div>
            </div>

            <div className="create-event-field">
              <label htmlFor="event-description">About this event *</label>
              <textarea
                id="event-description"
                name="description"
                placeholder="What is happening? Who can participate? What should students expect?"
                value={form.description}
                onChange={handleChange}
                rows={5}
                maxLength={2000}
                required
              />
              <span className="create-event-character-count">
                {form.description.length}/2000 characters
              </span>
            </div>
          </section>

          <section className="create-event-section">
            <h3 className="create-event-section__title">Event poster or attachment (optional)</h3>
            <p className="create-event-section__desc">
              Use the same promotional poster your club shares elsewhere. Portrait, landscape, and square images are supported up to 2 MB. A document is also accepted.
            </p>

            <div className="create-event-field">
              <label htmlFor="event-attachment" className="create-event-upload-box">
                <Upload size={20} aria-hidden="true" />
                <span>
                  {attachment
                    ? `Selected: ${attachment.name}`
                    : "Choose an image or document (.png, .jpg, .pdf, .docx)"}
                </span>
                <input
                  id="event-attachment"
                  type="file"
                  accept="image/*,.pdf,.doc,.docx,.ppt,.pptx,.txt"
                  onChange={handleFileChange}
                />
              </label>
            </div>

            {(attachment || storedAttachment) && (
              <div className="create-event-attachment-preview">
                {(previewUrl || (!attachment && String(storedAttachment?.type).startsWith("image/") && storedAttachment.dataUrl)) ? (
                  <img
                    src={previewUrl || storedAttachment.dataUrl}
                    alt="Event poster preview"
                    className="create-event-attachment-preview__img"
                  />
                ) : (
                  <div className="create-event-attachment-preview__file">
                    <FileText size={20} aria-hidden="true" />
                    <div>
                      <strong>{(attachment || storedAttachment).name || "Saved attachment"}</strong>
                      {(attachment || storedAttachment).size > 0 && <small>{Math.max(1, Math.round((attachment || storedAttachment).size / 1024))} KB</small>}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  className="create-event-attachment-remove"
                  onClick={clearAttachment}
                >
                  <X size={15} aria-hidden="true" /> Remove
                </button>
              </div>
            )}
          </section>

          <section className="create-event-section">
            <h3 className="create-event-section__title">Schedule, venue &amp; capacity</h3>

            <div className="create-event-form__row create-event-form__row--three">
              <div className="create-event-field">
                <label htmlFor="event-date">Event date *</label>
                <input
                  id="event-date"
                  name="date"
                  type="date"
                  min={new Date().toLocaleDateString("en-CA")}
                  value={form.date}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="create-event-field">
                <label htmlFor="event-time">Start time *</label>
                <input
                  id="event-time"
                  name="time"
                  type="time"
                  value={form.time}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="create-event-field">
                <label htmlFor="event-end-time">End time (optional)</label>
                <input
                  id="event-end-time"
                  name="endTime"
                  type="time"
                  value={form.endTime}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="create-event-form__row">
              <div className="create-event-field">
                <label htmlFor="event-location">Venue / location *</label>
                <input
                  id="event-location"
                  name="location"
                  type="text"
                  placeholder="e.g. Babbage Block, Main Auditorium"
                  value={form.location}
                  onChange={handleChange}
                  maxLength={150}
                  required
                />
              </div>

              <div className="create-event-field">
                <label htmlFor="event-capacity">Max attendees (optional)</label>
                <input
                  id="event-capacity"
                  name="capacity"
                  type="number"
                  min="1"
                  step="1"
                  placeholder="e.g. 120"
                  value={form.capacity}
                  onChange={handleChange}
                />
              </div>
            </div>
          </section>

          <section className="create-event-section">
            <h3 className="create-event-section__title">Registration &amp; additional details</h3>

            <div className="create-event-form__row">
              <div className="create-event-field">
                <label htmlFor="event-registration-link">Registration link {original && !original.registrationLink ? "(optional for this event)" : "*"}</label>
                <input
                  id="event-registration-link"
                  name="registrationLink"
                  type="url"
                  placeholder="https://forms.gle/..."
                  value={form.registrationLink}
                  onChange={handleChange}
                />
                <small className="create-event-hint">
                  Paste the Google Forms link your club shares, or another public registration form. The Register button opens that link.
                </small>
              </div>

              <div className="create-event-field">
                <label htmlFor="event-contact-info">Contact information (optional)</label>
                <input
                  id="event-contact-info"
                  name="contactInfo"
                  type="text"
                  placeholder="e.g. club@campus.edu or @clubhandle"
                  value={form.contactInfo}
                  onChange={handleChange}
                  maxLength={150}
                />
              </div>
            </div>

            <div className="create-event-field">
              <label htmlFor="event-remarks">What to bring / extra notes (optional)</label>
              <textarea
                id="event-remarks"
                name="remarks"
                placeholder="e.g. Bring your laptop, student ID card, or register in teams of 2-4."
                value={form.remarks}
                onChange={handleChange}
                rows={3}
                maxLength={600}
              />
            </div>
          </section>

          <div className="create-event-note">
            <Info size={18} aria-hidden="true" />
            <p>
              Your event will be stored in this browser's local storage for
              the Campus Radar prototype.
            </p>
          </div>

          <div className="create-event-form__actions">
            <Link to={original ? eventPath(original.id) : "/events"} className="create-event-cancel">
              Cancel
            </Link>

            <button
              type="submit"
              className="create-event-publish"
              disabled={isSaving}
            >
              {isSaving ? "Saving..." : original ? "Save changes" : "Publish event"}
              
            </button>
          </div>
        </form>

        <p className="create-event-footer">
          CAMPUS RADAR <span>·</span> MAKE SOMETHING HAPPEN
        </p>
      </div>
    </main>
  );
}

export default CreateEventPage;
