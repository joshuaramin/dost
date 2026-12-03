import app from "../src/server";
import "dotenv/config";

const PORT = Number(process.env.PORT) || 4000;
const HOST = process.env.HOST || "0.0.0.0";

const server = app.listen(PORT, HOST, () => {
  console.log("");
  console.log("======================================");
  console.log("          DOST API SERVER             ");
  console.log("======================================");
  console.log(`Environment : ${process.env.NODE_ENV}`);
  console.log(`Server      : http://localhost:${PORT}`);
  console.log(`Health      : http://localhost:${PORT}/`);
  console.log(`API Version : 2026-02-26`);
  console.log("======================================");
  console.log("");
});

const shutdown = (signal: string) => {
  console.log(`\n${signal} received. Shutting down...`);

  server.close(() => {
    console.log("HTTP server closed.");
    process.exit(0);
  });

  setTimeout(() => {
    console.error("Forced shutdown.");
    process.exit(1);
  }, 10000).unref();
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
