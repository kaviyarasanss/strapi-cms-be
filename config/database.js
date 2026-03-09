'use strict';

/**
 * Database configuration
 * Reads all credentials from environment variables.
 * Never hardcode credentials here.
 */
module.exports = ({ env }) => ({
  connection: {
    client: 'postgres',
    connection: {
      host:     env('DATABASE_HOST',     '127.0.0.1'),
      port:     env.int('DATABASE_PORT', 5432),
      database: env('DATABASE_NAME',     'cms_blog_db'),
      user:     env('DATABASE_USERNAME', 'cms_user'),
      password: env('DATABASE_PASSWORD', ''),
      ssl: env.bool('DATABASE_SSL', false)
        ? { rejectUnauthorized: env.bool('DATABASE_SSL_SELF_SIGNED', true) }
        : false,
    },
    debug: env.bool('DATABASE_DEBUG', false),
    acquireConnectionTimeout: 60_000,
  },
});
