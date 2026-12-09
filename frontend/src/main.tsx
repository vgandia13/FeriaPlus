import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { ThemeProvider } from "./components/theme-provider.tsx";
import { AppContextProvider } from "./contexts/AppContext.tsx";
import { GoogleOAuthProvider } from "@react-oauth/google";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* Carga una sola vez el script de Google y comparte el Client ID con el botón */}
    <GoogleOAuthProvider
      clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}
      locale="es"
    >
      <ThemeProvider defaultTheme="system" storageKey="feriaplus-theme">
        <AppContextProvider>
          <App />
        </AppContextProvider>
      </ThemeProvider>
    </GoogleOAuthProvider>
  </StrictMode>,
);
