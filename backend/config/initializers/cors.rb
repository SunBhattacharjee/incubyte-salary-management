# The React app is served by Vite on its own origin in development.
# Allowed origins are configurable so the API can sit behind any frontend host.
Rails.application.config.middleware.insert_before 0, Rack::Cors do
  allow do
    origins(*ENV.fetch("CORS_ORIGINS", "http://localhost:5173").split(","))

    resource "/api/*",
      headers: :any,
      methods: %i[get post put patch delete options head]
  end
end
