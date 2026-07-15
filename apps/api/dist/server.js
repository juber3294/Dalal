import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { prisma } from "./config/prisma.js";
import { app } from "./app.js";
const server = app.listen(env.PORT, () => {
    logger.info(`Digital APMC API listening on http://localhost:${env.PORT}`);
});
async function shutdown() {
    server.close(async () => {
        await prisma.$disconnect();
        process.exit(0);
    });
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
// An uncaught exception or unhandled rejection leaves the process in an undefined state —
// log it clearly and exit so the container/process manager restarts cleanly, rather than
// silently limping along.
process.on("uncaughtException", (err) => {
    logger.fatal({ err }, "Uncaught exception");
    shutdown();
});
process.on("unhandledRejection", (reason) => {
    logger.fatal({ err: reason }, "Unhandled rejection");
    shutdown();
});
