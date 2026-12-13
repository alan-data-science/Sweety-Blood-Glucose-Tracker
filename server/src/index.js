import dotenv from "dotenv";
import { createApp } from "./app.js";

dotenv.config();
dotenv.config({ path: "../.env" });
const app = createApp();
const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`Sweety server running on http://localhost:${port}`));
