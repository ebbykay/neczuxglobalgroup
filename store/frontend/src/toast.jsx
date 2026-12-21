import React, { useState, createContext, useContext, useCallback, useMemo } from "react";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((message, type = "info") => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  }, []);
  const value = useMemo(() => ({ push }), [push]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div style={{ position: "fixed", bottom: "1.25rem", right: "1.25rem", zIndex: 99999, display: "flex", flexDirection: "column", gap: ".5rem" }}>
        {toasts.map((t) => (
          <div key={t.id} className={`ngg-toast ngg-toast-${t.type}`} data-testid={`toast-${t.type}`}>
            <i className={`fas fa-${t.type === "success" ? "check-circle" : t.type === "error" ? "exclamation-circle" : "info-circle"}`} />
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
