import { validateSignup } from "./validation";

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerClub, setCurrentUser } from "../../utils/storage";
import "./ClubSignup.css";

const categories = [
  "Technical",
  "Cultural",
  "Sports",
  "Social Service",
  "Arts and Literature",
  "Other",
];

export default function ClubSignup() {
  const navigate = useNavigate();

  const [values, setValues] = useState({
    clubName: "",
    email: "",
    category: "",
    description: "",
    password: "",
    confirmPassword: "",
  });

  const [accepted, setAccepted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});

  function handleChange(e) {
    const { name, value } = e.target;

    setValues((previous) => ({
      ...previous,
      [name]: value,
    }));

    // Clear the error for the field being edited.
    setErrors((previous) => ({
      ...previous,
      [name]: "",
      general: "",
    }));
  }

  function handleSubmit(e) {
    e.preventDefault();

    const { email, password, confirmPassword } = values;
    const newErrors = validateSignup(email, password, confirmPassword, 6);
    if (!values.clubName.trim()) newErrors.clubName = "Enter your club name.";
    if (!values.category) newErrors.category = "Select a club category.";
    if (!values.description.trim()) newErrors.description = "Enter your club description.";
    if (!accepted) newErrors.terms = "Please accept the Terms and Conditions.";
    if (Object.keys(newErrors).length) {
      setErrors(newErrors);
      return;
    }

    const result = registerClub(values);
    if (!result.success) {
      setErrors({
        general: result.message || "Unable to create the club account.",
      });
      return;
    }

    // Sign in the newly registered club.
    try {
      setCurrentUser(result.user);
    } catch {
      setErrors({ general: "Your club account was created. Open Sign In to try again." });
      return;
    }

    // Open the dashboard.
    navigate("/dashboard", { replace: true });
  }

  return (
    <div className="club-signup-page">
      <section className="club-signup-brand">
        <div className="club-signup-brand-inner">
          <h1 className="club-signup-brand-name">
            Campus Radar
          </h1>

          <h2 className="club-signup-headline">
            Your Club.
            <br />
            Your Impact.
          </h2>

          <p className="club-signup-tagline">
            Give your club a voice, grow your community,
            and inspire students to get involved.
          </p>
        </div>
      </section>

      <section className="club-signup-form-panel">
        <div className="club-signup-card">
          <h2 className="club-signup-title">
            Create Your Club Account
          </h2>

          <p className="club-signup-subtitle">
            Bring your campus community together with Campus Radar.
          </p>

          <form
            className="club-signup-form"
            onSubmit={handleSubmit}
            noValidate
          >
            {errors.general && (
              <p className="club-signup-error" role="alert">
                {errors.general}
              </p>
            )}

            <div className="club-signup-field">
              <label htmlFor="club-signup-name">
                Club Name
              </label>

              <input
                id="club-signup-name"
                aria-invalid={Boolean(errors.clubName)}
                aria-describedby={errors.clubName ? "club-signup-name-error" : undefined}
                name="clubName"
                type="text"
                value={values.clubName}
                onChange={handleChange}
                placeholder="e.g. Robotics Club"
                autoComplete="organization"
                required
              />

              {errors.clubName && (
                <p id="club-signup-name-error" className="club-signup-error" role="alert">
                  {errors.clubName}
                </p>
              )}
            </div>

            <div className="club-signup-field">
              <label htmlFor="club-signup-email">
                Club Email
              </label>

              <input
                id="club-signup-email"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "club-signup-email-error" : undefined}
                name="email"
                type="email"
                value={values.email}
                onChange={handleChange}
                placeholder="club@college.edu"
                autoComplete="email"
                required
              />

              {errors.email && (
                <p id="club-signup-email-error" className="club-signup-error" role="alert">
                  {errors.email}
                </p>
              )}
            </div>

            <div className="club-signup-field">
              <label htmlFor="club-signup-category">
                Club Category
              </label>

              <select
                id="club-signup-category"
                aria-invalid={Boolean(errors.category)}
                aria-describedby={errors.category ? "club-signup-category-error" : undefined}
                name="category"
                value={values.category}
                onChange={handleChange}
                required
              >
                <option value="">Select a category</option>

                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>

              {errors.category && (
                <p id="club-signup-category-error" className="club-signup-error" role="alert">
                  {errors.category}
                </p>
              )}
            </div>

            <div className="club-signup-field">
              <label htmlFor="club-signup-description">
                Club Description
              </label>

              <textarea
                id="club-signup-description"
                aria-invalid={Boolean(errors.description)}
                aria-describedby={errors.description ? "club-signup-description-error" : undefined}
                name="description"
                rows={3}
                value={values.description}
                onChange={handleChange}
                placeholder="Tell students about your club..."
                required
              />

              {errors.description && (
                <p id="club-signup-description-error" className="club-signup-error" role="alert">
                  {errors.description}
                </p>
              )}
            </div>

            <div className="club-signup-row">
              <div className="club-signup-field">
                <label htmlFor="club-signup-password">
                  Password
                </label>

                <input
                  id="club-signup-password"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? "club-signup-password-error" : undefined}
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={values.password}
                  onChange={handleChange}
                  placeholder="At least 6 characters"
                  autoComplete="new-password"
                  required
                />

                {errors.password && (
                  <p id="club-signup-password-error" className="club-signup-error" role="alert">
                    {errors.password}
                  </p>
                )}
              </div>

              <div className="club-signup-field">
                <label htmlFor="club-signup-confirm">
                  Confirm Password
                </label>

                <input
                  id="club-signup-confirm"
                  aria-invalid={Boolean(errors.confirmPassword)}
                  aria-describedby={errors.confirmPassword ? "club-signup-confirm-error" : undefined}
                  name="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  value={values.confirmPassword}
                  onChange={handleChange}
                  placeholder="Re-enter password"
                  autoComplete="new-password"
                  required
                />

                {errors.confirmPassword && (
                  <p id="club-signup-confirm-error" className="club-signup-error" role="alert">
                    {errors.confirmPassword}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              className="club-signup-toggle"
              onClick={() => setShowPassword((previous) => !previous)}
              aria-label={showPassword ? "Hide passwords" : "Show passwords"}
            >
              {showPassword ? "Hide passwords" : "Show passwords"}
            </button>

            <div className="club-signup-terms">
              <label>
                <input
                  type="checkbox"
                  checked={accepted}
                  onChange={(e) => {
                    setAccepted(e.target.checked);
                    setErrors((previous) => ({
                      ...previous,
                      terms: "",
                    }));
                  }}
                />

                <span>I agree to the Terms and Conditions</span>
              </label>

              {errors.terms && (
                <p className="club-signup-error" role="alert">
                  {errors.terms}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="club-signup-submit"
            >
              Create Club Account
            </button>
          </form>

          <p className="club-signup-switch">
            Already have a club account?{" "}
            <Link to="/login/club">Sign In</Link>
          </p>

          <p className="club-signup-back">
            <Link to="/login-selection">
              Back to Login Selection
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
