import swaggerJsdoc from 'swagger-jsdoc';

export default swaggerJsdoc({
  definition: {
    openapi: '3.0.0',
    info: { title: 'Foodies API', version: '1.0.0', description: 'Foodies backend API' },
    servers: [{ url: '/api' }],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
    },
  },
  // .ts для розробки, .js для зібраного проєкту (dist)
  apis: ['./src/routes/*.ts', './dist/routes/*.js'],
});
