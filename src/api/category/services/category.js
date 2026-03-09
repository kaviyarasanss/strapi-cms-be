'use strict';

const { createCoreService } = require('@strapi/strapi').factories;

/**
 * Category service — uses Strapi default service methods.
 * Add custom business logic here if needed.
 */
module.exports = createCoreService('api::category.category');
