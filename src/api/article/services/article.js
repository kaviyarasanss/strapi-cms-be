'use strict';

const { createCoreService } = require('@strapi/strapi').factories;

/**
 * Article service
 * Business logic lives here. Controllers call services.
 */
module.exports = createCoreService('api::article.article', ({ strapi }) => ({

  /**
   * Find published articles with full population.
   * Reusable across controllers and custom routes.
   */
  async findPublished(params = {}) {
    return strapi.entityService.findMany('api::article.article', {
      ...params,
      filters: {
        ...(params.filters || {}),
        publishedAt: { $notNull: true },
      },
      populate: {
        author:   { fields: ['id', 'username', 'email'] },
        category: { fields: ['id', 'name', 'slug'] },
      },
    });
  },

  /**
   * Recalculate and persist the reading time for an article.
   */
  async recalculateReadingTime(articleId, content) {
    const wordCount   = content.trim().split(/\s+/).length;
    const readingTime = Math.max(1, Math.ceil(wordCount / 200));

    return strapi.entityService.update('api::article.article', articleId, {
      data: { readingTime },
    });
  },

}));
