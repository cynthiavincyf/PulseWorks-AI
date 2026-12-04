import helmet from "helmet";

// Security headers for the API
const helmetConfig = helmet({
  // This API only returns JSON, so no scripts, styles or images are ever allowed
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'none'"],
      frameAncestors: ["'none'"],
    },
  },
  frameguard: { action: "deny" },        // X-Frame-Options: DENY
  referrerPolicy: { policy: "no-referrer" },
  hidePoweredBy: true,                   // removes the X-Powered-By header
});

export default helmetConfig;