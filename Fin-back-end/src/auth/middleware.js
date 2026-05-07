const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Express middleware to authenticate JWT and attach user info to req.user
async function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).send({ error: 'No token provided' });
  try {
    const user = jwt.verify(token, process.env.JWT_SECRET);
    req.user = user;
    next();
  } catch (err) {
    return res.status(403).send({ error: 'Invalid or expired token' });
  }
}

// Express middleware to check if user has one of the allowed roles
function authorizeRoles(...allowedRoles) {
  return function (req, res, next) {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).send({ error: 'Forbidden: insufficient role' });
    }
    next();
  };
}

// Express middleware to check if user has all required permissions (from role)
function authorizePermissions(...requiredPermissions) {
  return async function (req, res, next) {
    try {
      if (!req.user || !req.user.userId) {
        return res.status(403).send({ error: 'Forbidden: no user' });
      }
      if (!req.user.rolePermissions) {
        const user = await prisma.user.findUnique({
          where: { id: req.user.userId },
          include: {
            role: {
              include: {
                permissions: { include: { permission: true } },
              },
            },
          },
        });
        if (!user || !user.role) {
          return res.status(403).send({ error: 'Forbidden: no role' });
        }
        req.user.rolePermissions = user.role.permissions.map(rp => rp.permission.name);
      }
      const hasAll = requiredPermissions.every(p => req.user.rolePermissions.includes(p));
      if (!hasAll) {
        return res.status(403).send({ error: 'Forbidden: insufficient permissions' });
      }
      next();
    } catch (err) {
      res.status(500).send({ error: 'Permission check failed', details: err.message });
    }
  };
}

module.exports = {
  authenticateToken,
  authorizeRoles,
  authorizePermissions,
}; 