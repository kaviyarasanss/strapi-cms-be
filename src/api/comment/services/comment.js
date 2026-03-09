'use strict';

const { createCoreService } = require('@strapi/strapi').factories;

/**
 * Comment service
 */
module.exports = createCoreService('api::comment.comment', ({ strapi }) => ({

  /**
   * Find all approved comments for a given article.
   */
  async findApprovedByArticle(articleId) {
    return strapi.entityService.findMany('api::comment.comment', {
      filters: {
        article:    { id: articleId },
        isApproved: true,
      },
      populate: { author: { fields: ['id', 'username'] } },
      sort: { createdAt: 'asc' },
    });
  },

}));
