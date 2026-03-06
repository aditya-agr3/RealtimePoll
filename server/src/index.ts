import cors from "cors";
import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { connectDb } from "./config/db";
import { env } from "./config/env";
import { PollController } from "./controllers/pollController";
import { createPollRouter } from "./routes/pollRoutes";
import { PollService } from "./services/pollService";
import { PollSocketHandler } from "./sockets/pollSocketHandler";

const bootstrap = async (): Promise<void> => {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: { origin: "*", methods: ["GET", "POST"] }
  });

  app.use(cors());
  app.use(express.json());

  try {
    await connectDb();
    // eslint-disable-next-line no-console
    console.log("Database connected.");
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("Database connection failed. Server will stay up and retry on demand.", error);
  }

  const pollService = new PollService();
  const pollController = new PollController(pollService);
  const pollSocketHandler = new PollSocketHandler();

  app.get("/health", (_req, res) => res.json({ ok: true }));
  app.use("/api/polls", createPollRouter(pollController));
  pollSocketHandler.register(io);

  httpServer.listen(env.port, () => {
    // eslint-disable-next-line no-console
    console.log(`Server running on http://localhost:${env.port}`);
  });
};

bootstrap().catch((error) => {
  // eslint-disable-next-line no-console
  console.error("Fatal startup error", error);
  process.exit(1);
});
