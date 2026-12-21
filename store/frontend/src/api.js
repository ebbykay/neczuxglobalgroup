import axios from "axios";

export const API = axios.create({
  baseURL: `${process.env.REACT_APP_BACKEND_URL}/api`,
  headers: { "Content-Type": "application/json" },
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem("ngg_admin_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const fmtGHS = (n) =>
  new Intl.NumberFormat("en-GH", { style: "currency", currency: "GHS", maximumFractionDigits: 2 }).format(n || 0);

export const CATEGORY_ICONS = {
  computing: "fa-laptop",
  "smart-devices": "fa-mobile-screen",
  connectivity: "fa-wifi",
  "office-equipment": "fa-print",
  software: "fa-code",
  peripherals: "fa-keyboard",
};

export const COMPANY = {
  email: "info@neczuxglobal.com",
  phone: "+233247298881",
  phoneDisplay: "+233 247 298 881",
  whatsappBase: "https://wa.me/233247298881",
};
