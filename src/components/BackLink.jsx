import { Link } from "react-router-dom";
import "./BackLink.css";

export default function BackLink({ to, children }) {
  return <Link className="app-back-link" to={to}>
    
    {children}
  </Link>;
}
