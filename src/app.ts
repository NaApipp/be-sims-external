
import express, { Request, Response } from "express";
// import cors from "cors";
import authRoutes from "./routes/authRoutes";
import messageRoutes from "./routes/messageRoutes";
import adminRoutes from "./routes/adminRoutes";
import swaggerRoutes from "./docs/swagger";
// import { originCheck } from "./middleware/originMiddleware";
// import { allowedOrigins } from "./utils/origin";

const app = express();

// app.set("trust proxy", 1);
// app.use(
  // cors({
    // origin: (origin, callback) => {
      // if (!origin || allowedOrigins.includes(origin) || /^https?:\/\/(localhost|127\.0\.0\.1)(?::\d+)?$/.test(origin)) {
        // callback(null, true);
        // return;
      // }
// 
      // callback(new Error("Not allowed by CORS"));
    // },
    // credentials: true,
  // })
// );
app.use(express.json());
// app.use(originCheck);

app.get("/", (req: Request, res: Response) => {
  res.json({ message: "API V2 SIMS Active" });
});

app.use("/api/vendor_auth", authRoutes);
app.use("/api/message", messageRoutes);
app.use("/api", adminRoutes);
app.use(swaggerRoutes);

export default app;