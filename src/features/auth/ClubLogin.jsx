import { validateCredentials } from "./validation";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loginClub } from "../../utils/storage";
import "./ClubLogin.css";

export default function ClubLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});

  function handleSubmit(event) {
    event.preventDefault();
    const errors = validateCredentials(email, password);
    if (Object.keys(errors).length) {
      setErrors(errors);
      return;
    }

    const result = loginClub(email, password);
    if (!result.success) {
      setErrors({ [result.field]: result.message });
      return;
    }
    navigate("/dashboard", { replace: true });
  }

  return (
    <div className="club-login-page">
      <section className="club-login-brand">
        <div className="club-login-brand-inner">
          <h1 className="club-login-brand-name">
            Campus Radar
          </h1>

          <h2 className="club-login-headline">
            Your Club.
            <br />
            Your Impact.
          </h2>

          <p className="club-login-tagline">
            Give your club a voice, grow your community,
            and inspire students to get involved.
          </p>
        </div>
      </section>

      <section className="club-login-form-panel">
        <div className="club-login-card">
          <h2 className="club-login-title">
            Welcome Back, Club!
          </h2>

          <p className="club-login-subtitle">
            Use the club account you registered in this browser.
          </p>

          <form
            className="club-login-form"
            onSubmit={handleSubmit}
            noValidate
          >
            {errors.general && (
              <p className="club-login-error" role="alert">
                {errors.general}
              </p>
            )}

            <div className="club-login-field">
              <label htmlFor="club-login-email">
                Club Email
              </label>

              <input
                id="club-login-email"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "club-login-email-error" : undefined}
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setErrors((previous) => ({
                    ...previous,
                    email: "",
                    general: "",
                  }));
                }}
                placeholder="club@college.edu"
                autoComplete="email"
                required
              />

              {errors.email && (
                <p id="club-login-email-error" className="club-login-error" role="alert">
                  {errors.email}
                </p>
              )}
            </div>

            <div className="club-login-field">
              <label htmlFor="club-login-password">
                Password
              </label>

              <div className="club-login-password-wrap">
                <input
                  id="club-login-password"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? "club-login-password-error" : undefined}
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrors((previous) => ({
                      ...previous,
                      password: "",
                      general: "",
                    }));
                  }}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="club-login-toggle"
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>

              {errors.password && (
                <p id="club-login-password-error" className="club-login-error" role="alert">
                  {errors.password}
                </p>
              )}
            </div>

            <div className="club-login-options">
              <span className="club-login-note">
                Forgot password? Contact your club account administrator.
              </span>
            </div>

            <button
              type="submit"
              className="club-login-submit"
            >
              Sign In
            </button>
          </form>

          <p className="club-login-switch">
            New to Campus Radar?{" "}
            <Link to="/signup/club">Register to Club</Link>
          </p>

          <p className="club-login-back">
            <Link to="/login-selection">
              Back to Login Selection
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
