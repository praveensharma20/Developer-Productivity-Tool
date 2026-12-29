
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { AuthProvider } from "./context/AuthContext";
import { GoogleOAuthProvider } from "@react-oauth/google";
import "./styles/global.css";
import "./styles/theme.css";

const initialTheme = localStorage.getItem("developer-productivity-theme");
document.documentElement.dataset.theme = initialTheme === "light" ? "light" : "dark";

console.log(
  "Google Client ID loaded:",
  Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID)
);

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </GoogleOAuthProvider>
  </React.StrictMode>
);
