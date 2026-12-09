import { ContentSaveRejectedError, definePlugin } from "emdash";
import { parseProductApplication } from "../lib/application";

/** The fastener application table is typed as JSON, so it is checked on every save. */
export function createPlugin() {
  return definePlugin({
    id: "validate-application",
    version: "1.0.0",
    capabilities: ["content:write"],
    hooks: {
      "content:beforeSave": async ({ collection, content }) => {
        if (collection !== "products" || content.application == null) return;
        if (!parseProductApplication(content.application))
          throw new ContentSaveRejectedError("Application table is not valid: give a source address, a bundled fastener image with its size, 1 to 3 columns, and rows with one cell per column.");
      },
    },
  });
}
