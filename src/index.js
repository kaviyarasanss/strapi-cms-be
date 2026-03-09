'use strict';

/**
 * Application bootstrap & register hooks.
 *
 * bootstrap() runs once on every server start.
 * Here we auto-configure Public and Authenticated role permissions
 * so you don't have to click through the admin panel manually.
 */

module.exports = {
  register(/*{ strapi }*/) {
    // Use this to extend Strapi's core features (content-types, plugins, etc.)
  },

  async bootstrap({ strapi }) {
    await seedPermissions(strapi);
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Permission seeding
// Maps which API actions each role can perform.
// ─────────────────────────────────────────────────────────────────────────────

const PUBLIC_PERMISSIONS = [
  // Articles — read only
  { action: 'api::article.article.find' },
  { action: 'api::article.article.findOne' },
  // Categories — read only
  { action: 'api::category.category.find' },
  { action: 'api::category.category.findOne' },
  // Comments — read only via custom route
  { action: 'api::comment.comment.findByArticle' },
];

const AUTHENTICATED_PERMISSIONS = [
  // Articles — full CRUD + custom action
  { action: 'api::article.article.find' },
  { action: 'api::article.article.findOne' },
  { action: 'api::article.article.create' },
  { action: 'api::article.article.update' },
  { action: 'api::article.article.delete' },
  { action: 'api::article.article.myArticles' },
  // Categories — read only (admins manage via admin panel)
  { action: 'api::category.category.find' },
  { action: 'api::category.category.findOne' },
  { action: 'api::category.category.create' },
  { action: 'api::category.category.update' },
  // Comments — full CRUD + custom action
  { action: 'api::comment.comment.find' },
  { action: 'api::comment.comment.findOne' },
  { action: 'api::comment.comment.create' },
  { action: 'api::comment.comment.update' },
  { action: 'api::comment.comment.delete' },
  { action: 'api::comment.comment.findByArticle' },
];

async function seedPermissions(strapi) {
  try {
    const publicRole = await strapi
      .query('plugin::users-permissions.role')
      .findOne({ where: { type: 'public' } });

    const authRole = await strapi
      .query('plugin::users-permissions.role')
      .findOne({ where: { type: 'authenticated' } });

    if (publicRole) {
      await applyPermissions(strapi, publicRole.id, PUBLIC_PERMISSIONS);
    }

    if (authRole) {
      await applyPermissions(strapi, authRole.id, AUTHENTICATED_PERMISSIONS);
    }

    strapi.log.info('[Bootstrap] Role permissions configured successfully.');
  } catch (err) {
    strapi.log.error('[Bootstrap] Failed to configure permissions:', err.message);
  }
}

async function applyPermissions(strapi, roleId, permissions) {
  for (const perm of permissions) {
    const existing = await strapi
      .query('plugin::users-permissions.permission')
      .findOne({ where: { action: perm.action, role: roleId } });

    if (!existing) {
      await strapi.query('plugin::users-permissions.permission').create({
        data: { action: perm.action, role: roleId, enabled: true },
      });
    } else if (!existing.enabled) {
      await strapi.query('plugin::users-permissions.permission').update({
        where: { id: existing.id },
        data: { enabled: true },
      });
    }
  }
}
