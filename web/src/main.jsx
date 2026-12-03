import React, { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import "@fontsource-variable/inter/opsz.css";
import "@fontsource-variable/inter-tight/wght.css";
import "./index.css";
import Landing from "./pages/Landing.jsx";
import { ProveedorExperimento } from "./state/experimento.jsx";

const Panel = lazy(() => import("./pages/Panel.jsx"));

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ProveedorExperimento>
      <BrowserRouter>
        <Suspense fallback={<p className="p-e2 t-cuerpo" role="status">Cargando…</p>}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/panel" element={<Panel />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ProveedorExperimento>
  </React.StrictMode>,
);
