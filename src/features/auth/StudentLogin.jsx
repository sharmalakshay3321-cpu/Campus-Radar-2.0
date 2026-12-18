import { validateCredentials } from "./validation";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import logo from "../../assets/logo.webp";
import { loginStudent } from "../../utils/storage";
import "./auth.css";

function StudentLogin() {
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

    const result = loginStudent(email, password);
    if (!result.success) {
      setErrors({ [result.field]: result.message });
      return;
    }
    navigate("/dashboard", { replace: true });
  }

  return (
    <div className="auth-page">
      {/* Left brand panel */}
      <div className="auth-brand">
        <h2>Your Campus. Your Community.</h2>

        <p>
          Discover events, connect with students, and explore everything
          happening around your campus.
        </p>
      </div>

      {/* Right login panel */}
      <div className="auth-column">
        <div className="auth-card">
          <div className="auth-header">
            <img
              src={logo}
              alt="Campus Radar Logo"
              className="auth-logo"
            />

            <p className="auth-eyebrow">Welcome back</p>

            <h1 className="auth-title">
              Log in to your account
            </h1>

            <p className="auth-subtitle">
              Use the student account you registered in this browser.
            </p>
          </div>

          <form
            className="auth-form"
            onSubmit={handleSubmit}
            noValidate
          >
            {/* Email */}
            <div className="auth-field">
              <label htmlFor="student-email">Email</label>

              <input
                id="student-email"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "student-email-error" : undefined}
                type="email"
                className={`auth-input ${
                  errors.email ? "has-error" : ""
                }`}
                placeholder="Enter your email id"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setErrors({});
                }}
              />

              {errors.email && (
                <p id="student-email-error" className="auth-error" role="alert">
                  {errors.email}
                </p>
              )}
            </div>

            {/* Password */}
            <div className="auth-field">
              <div className="auth-label-row">
                <label htmlFor="student-password">
                  Password
                </label>
              </div>

              <div className="auth-input-wrap">
                <input
                  id="student-password"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? "student-password-error" : undefined}
                  type={showPassword ? "text" : "password"}
                  className={`auth-input has-toggle ${
                    errors.password ? "has-error" : ""
                  }`}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrors({});
                  }}
                />

                <button
                  type="button"
                  className="auth-toggle"
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>

              {errors.password && (
                <p id="student-password-error" className="auth-error" role="alert">
                  {errors.password}
                </p>
              )}
            </div>

            {errors.general && (
              <p className="auth-error" role="alert">
                {errors.general}
              </p>
            )}

            <button type="submit" className="auth-button">
              Log In
            </button>
          </form>

          {/* Signup navigation */}
         <p className="auth-switch">
  Don't have an account?{" "}
  <Link to="/signup/student" className="auth-link">
    Sign up
  </Link>
</p>

          <p className="auth-tagline">
            Discover. Connect. Belong.
          </p>
        </div>
      </div>
    </div>
  );
}

export default StudentLogin;