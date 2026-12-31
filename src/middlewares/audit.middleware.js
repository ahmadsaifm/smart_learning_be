const prisma = require("../prisma/client");

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function defaultAction(method) {
  if (method === "POST") return "create";
  if (method === "DELETE") return "delete";
  return "update";
}

module.exports = function auditMiddleware(req, res, next) {
  if (!MUTATING.has(req.method)) return next();

  res.on("finish", () => {
    if (!req.user || res.statusCode >= 400) return;

    const path = req.originalUrl.split("?")[0];

    if (path.startsWith("/auth")) return;

    if (
      path.startsWith("/notifications/") &&
      (path.endsWith("/read") || path.endsWith("/read-all"))
    ) {
      return;
    }

    const override = res.locals.audit || {};
    const segments = path.replace(/^\/+/, "").split("/");
    const entity = override.entity || segments[0] || "unknown";
    const entityId = override.entityId ?? req.params?.id ?? null;
    const action = override.action || defaultAction(req.method);
    const meta = override.meta || {
      method: req.method,
      path,
      status: res.statusCode,
    };

    prisma.auditLog
      .create({
        data: {
          userId: req.user.id,
          action,
          entity,
          entityId,
          meta,
        },
      })
      .catch(() => {});
  });

  next();
};
