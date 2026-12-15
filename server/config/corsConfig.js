const DEFAULT_PRODUCTION_ORIGINS = [
  "https://automallbd.com",
  "https://www.automallbd.com",
  "https://revxbd.com",
  "https://www.revxbd.com",
];

const DEFAULT_DEV_ORIGINS = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:3000",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:5174",
  "http://127.0.0.1:3000",
];

function normalizeOrigin(origin) {
  return String(origin || "").trim().replace(/\/+$/, "");
}

function getAllowedOrigins() {
  const envOrigins = process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(",")
        .map(normalizeOrigin)
        .filter(Boolean)
    : DEFAULT_PRODUCTION_ORIGINS;

  const combined = new Set(envOrigins);

  if (process.env.NODE_ENV !== "production") {
    for (const devOrigin of DEFAULT_DEV_ORIGINS) {
      combined.add(devOrigin);
    }
  }

  return Array.from(combined);
}

const corsOptions = {
  origin(origin, callback) {
    // Allow non-browser / same-origin requests with no Origin header (curl, Postman, server-to-server)
    if (!origin) {
      return callback(null, true);
    }

    const normalized = normalizeOrigin(origin);
    const allowedOrigins = getAllowedOrigins();

    if (allowedOrigins.includes(normalized)) {
      return callback(null, true);
    }

    const err = new Error(`CORS policy: Origin '${origin}' is not allowed`);
    err.name = "CorsError";
    err.status = 403;
    return callback(err, false);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Requested-With",
    "Accept",
    "Origin",
  ],
  exposedHeaders: ["Content-Length"],
  optionsSuccessStatus: 204,
};

module.exports = {
  corsOptions,
  getAllowedOrigins,
  normalizeOrigin,
};
