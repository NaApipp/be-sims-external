import { Router, Request, Response } from "express";
import swaggerUi, { SwaggerUiOptions } from "swagger-ui-express";
import { openApiSpec } from "./openapi";

const swaggerRouter = Router();

const SWAGGER_UI_CDN_BASE =
  "https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.36.0";

const swaggerUiOptions: SwaggerUiOptions = {
  explorer: false,
  customSiteTitle: "API SIMS - Swagger Documentation",
  swaggerOptions: {
    persistAuthorization: true,
    displayRequestDuration: true,
  },
  ...(process.env.VERCEL
    ? {
        customCssUrl: `${SWAGGER_UI_CDN_BASE}/swagger-ui.css`,
        customJs: [
          `${SWAGGER_UI_CDN_BASE}/swagger-ui-bundle.js`,
          `${SWAGGER_UI_CDN_BASE}/swagger-ui-standalone-preset.js`,
        ],
      }
    : {}),
};

swaggerRouter.get("/api-docs.json", (_req: Request, res: Response) => {
  res.setHeader("Content-Type", "application/json");
  res.status(200).json(openApiSpec);
});

swaggerRouter.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(openApiSpec, swaggerUiOptions),
);

export default swaggerRouter;
