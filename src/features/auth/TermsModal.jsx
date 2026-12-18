import { useEffect, useRef } from "react";
import "./termsModal.css";

function TermsModal({ onClose, onAccept }) {
  const dialog = useRef(null);

  useEffect(() => {
    const element = dialog.current;
    const trigger = document.activeElement;
    element.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      element.close();
      document.body.style.overflow = previousOverflow;
      trigger?.focus();
    };
  }, []);

  function handleBackdropClick(event) {
    if (event.target === event.currentTarget) {
      onClose();
    }
  }

  return (
    <dialog ref={dialog} onCancel={onClose} aria-labelledby="terms-modal-title"
      className="terms-modal-backdrop"
      onMouseDown={handleBackdropClick}
    >
      <section
        className="terms-modal"
      >
        {/* Popup header */}
        <header className="terms-modal-header">
          <div>
            <span className="terms-modal-eyebrow">
              CAMPUS RADAR
            </span>

            <h2 id="terms-modal-title">
              Legal Center
            </h2>

            <p>
              Guidelines for a safe, fair, and useful campus community.
            </p>
          </div>

          <button
            type="button"
            className="terms-modal-close"
            onClick={onClose}
            aria-label="Close Terms and Conditions"
          >
            ×
          </button>
        </header>

        {/* Scrollable legal content */}
        <div className="terms-modal-content">
          <div className="terms-welcome">
            <h3>Welcome to Campus Radar!</h3>

            <p>Discover clubs and events, find teammates through Crew Calls and discuss ideas in Gather.</p>
          </div>

          <section className="terms-section">
            <h3>I. Platform identity and access</h3>
            <article className="terms-card">
              <h4>Independent student initiative</h4>
              <p>
                Students at Chitkara University, CUIET created Campus Radar primarily for fellow students.
                Unless expressly stated, the university does not operate, endorse or officially affiliate with it.
              </p>
              <p>
                Access may require account or university email verification. Campus Radar may restrict access,
                change features or policies, or suspend services as the platform develops.
              </p>
            </article>
          </section>

          <section className="terms-section">
            <h3>II. Events and payments</h3>
            <article className="terms-card">
              <h4>Financial responsibility</h4>
              <p>
                Campus Radar charges no service commission to users or clubs unless stated and never
                requests payment through Crew Calls. You are responsible for private payment arrangements.
                Organizers handle event payments, cancellations and refunds. Campus Radar accepts no
                responsibility for financial disputes between students and organizers.
              </p>
            </article>
            <article className="terms-card">
              <h4>Organizer responsibilities</h4>
              <p>
                Clubs and organizers manage event information, schedules, delivery, participant arrangements
                and certificates. Certificates and badges may require attendance verification and organizer
                approval. Campus Radar cannot guarantee their issue without confirmation.
              </p>
              <p>
                Campus Radar accepts no responsibility for inaccurate details, event quality, cancellations,
                organizer actions, injuries, damage or losses related to events.
              </p>
            </article>
          </section>

          <section className="terms-section">
            <h3>III. Data and privacy</h3>
            <article className="terms-card">
              <h4>How we use information</h4>
              <p>
                We collect your name, email, college details, profile and submissions to manage accounts,
                provide event and community features, send notifications and improve Campus Radar.
                We may share information with organizers when needed for registration or participation.
                We never sell or commercially distribute personal information.
              </p>
              <p>
                We take reasonable precautions but cannot guarantee security. Keep your credentials private.
                This prototype stores accounts and passwords in your browser. Use a password you do not use elsewhere.
              </p>
            </article>
          </section>

          <section className="terms-section">
            <h3>IV. Community and content</h3>
            <article className="terms-card">
              <h4>Responsible use</h4>
              <p>
                Communicate respectfully in Gather, Crew Calls and across Campus Radar. Never misuse or
                attempt to exploit or damage the platform, post harmful or illegal material, impersonate,
                harass or spam others, or share anyone’s private information without permission.
              </p>
            </article>
            <article className="terms-card">
              <h4>Intellectual property</h4>
              <p>
                Campus Radar owns its original code, designs, branding, graphics and content where applicable.
                Club logos, posters and other third-party materials belong to their respective owners.
                You must have permission to upload or share content.
              </p>
            </article>
          </section>

          <section className="terms-section">
            <h3>V. Acceptance and liability</h3>
            <article className="terms-card">
              <h4>Your agreement</h4>
              <p>
                Use Campus Radar at your discretion. It accepts no responsibility for outages, data loss
                beyond reasonable control, third-party service failures or user and organizer actions.
                By accessing or using the platform, you agree to these terms and take responsibility for
                your activity. If you disagree, discontinue use.
              </p>
            </article>
          </section>

          <section className="terms-contact">
            <h3>Contact Us</h3>

            <p>
              Have a question or concern about Campus Radar?
            </p>

            <p>
              For privacy, event, account, content, or platform-related
              concerns, contact the Campus Radar team.
            </p>

            <p className="terms-warning">
              Violation of any rule or misuse of the platform will
              lead to suspension of the account.
            </p>
          </section>

          <footer className="terms-footer">
            <h3>💜 Campus Radar</h3>
            <p>Discover. Connect. Be part of it.</p>
          </footer>
        </div>

        {/* Popup footer */}
        <footer className="terms-modal-footer">
          <p>
            Please read the terms before accepting them.
          </p>

          <div className="terms-modal-actions">
            <button
              type="button"
              className="terms-close-button"
              onClick={onClose}
            >
              Close
            </button>

            <button
              type="button"
              className="terms-accept-button"
              onClick={onAccept}
            >
              Accept Terms ✓
            </button>
          </div>
        </footer>
      </section>
    </dialog>
  );
}

export default TermsModal;