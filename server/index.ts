import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { seedTips } from "./seedTips";
import { startTelegramBot, stopTelegramBot } from "./telegram-bot";
import { storage } from "./storage";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        try {
          logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
        } catch {
          logLine += ` :: [non-serializable response]`;
        }
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  console.log(`🚀 Starting server in ${process.env.NODE_ENV} mode...`);
  console.log(`📊 DATABASE_URL length: ${process.env.DATABASE_URL?.length || 0}`);
  console.log(`🔐 SESSION_SECRET set: ${!!process.env.SESSION_SECRET}`);
  const server = await registerRoutes(app);
  console.log(`✅ Routes registered successfully`);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    log(`API Error: ${err.message || err}`);
    // НЕ throw err - это убивает сервер!
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || '5000', 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, async () => {
    log(`serving on port ${port}`);
    
    // Initialize tips database AFTER server starts (skip in production for now)
    if (process.env.NODE_ENV !== "production") {
      try {
        await seedTips();
        log("Tips database initialized successfully");
      } catch (error) {
        log(`Warning: Failed to initialize tips database: ${error}`);
      }
      
      try {
        await storage.initializeDefaultSettings();
        log("Platform settings initialized successfully");
      } catch (error) {
        log(`Warning: Failed to initialize platform settings: ${error}`);
      }
    } else {
      log("Skipping seedTips in production (already seeded during deployment)");
    }
    
    // Start Telegram bot if token is provided
    if (process.env.TELEGRAM_BOT_TOKEN) {
      try {
        await startTelegramBot();
      } catch (error) {
        log(`Warning: Failed to start Telegram bot: ${error}`);
      }
    } else {
      log("Skipping Telegram bot (TELEGRAM_BOT_TOKEN not set)");
    }
  });
  
  // Graceful shutdown
  const gracefulShutdown = async () => {
    log("Shutting down gracefully...");
    
    // Stop Telegram bot
    if (process.env.TELEGRAM_BOT_TOKEN) {
      await stopTelegramBot();
    }
    
    // Close server
    server.close(() => {
      log("Server closed");
      process.exit(0);
    });
    
    // Force shutdown after 10s
    setTimeout(() => {
      log("Forcing shutdown...");
      process.exit(1);
    }, 10000);
  };
  
  process.on("SIGTERM", gracefulShutdown);
  process.on("SIGINT", gracefulShutdown);
})();
