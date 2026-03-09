'use strict';

/**
 * Plugin configuration
 * - users-permissions: handles register/login/JWT
 * - i18n: internationalization (disabled by default)
 */
module.exports = ({ env }) => ({
  'users-permissions': {
    config: {
      jwt: {
        expiresIn: '7d',
      },
      jwtSecret: env('JWT_SECRET', 'fallback-secret-change-in-production'),
      register: {
        allowedFields: ['username', 'email', 'password'],
      },
    },
  },
});
