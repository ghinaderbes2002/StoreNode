import jwt from "jsonwebtoken";

// استخراج التوكن من Authorization
function extractBearer(req) {
  const h = req.headers["authorization"] || req.headers["Authorization"];
  if (!h) return null;
  const [scheme, token] = String(h).split(" ");
  if (scheme?.toLowerCase() !== "bearer") return null;
  return token || null;
}

// BigInt-safe id
function parseUid(raw) {
  if (!raw) return null;
  try {
    return String(raw);
  } catch {
    return null;
  }
}

export function verifyAccessToken(req, res, next) {
  try {
    const token = extractBearer(req);
    if (!token)
      return res.status(401).json({ message: "Missing access token" });

    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    const uid = parseUid(decoded?.id);
    if (!uid) return res.status(401).json({ message: "Invalid token payload" });

    req.user = { id: uid, role: decoded?.role };
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

export function checkRole(...allowed) {
  return (req, res, next) => {
    const role = req.user?.role;
    if (!role || !allowed.includes(role))
      return res.status(403).json({ message: "Forbidden" });
    next();
  };
}
