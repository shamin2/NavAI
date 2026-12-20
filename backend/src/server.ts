import "dotenv/config";
import app from "./app.ts";
import pool from "./config/database.ts";

const PORT = Number(process.env.PORT || 5000);

async function startServer() {
  try {
    await pool.query("SELECT 1");

    console.log("PostgreSQL connected successfully");

    app.listen(PORT, () => {
      console.log(`NavAI server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start NavAI server:", error);
    process.exit(1);
  }
}

startServer();