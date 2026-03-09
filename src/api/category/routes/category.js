'use strict';

const { createCoreRouter } = require('@strapi/strapi').factories;

/**
 * Category routes — standard CRUD only.
 */
module.exports = createCoreRouter('api::category.category');
