// Vercel serverless entry point. Every request under /api/* is routed here
// (see ../vercel.json) and handled by the same Express app used locally.
import app from "../src/app.js";

export default app;
