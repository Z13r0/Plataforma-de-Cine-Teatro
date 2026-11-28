/**
 * config.js — Configuración global del frontend.
 * La URL base del gateway (SIN "/api" al final) se define en .env.development.local (VITE_API_URL).
 * El valor por defecto evita romper la app si la variable no está definida.
 */
export const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080";
