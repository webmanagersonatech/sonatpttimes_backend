require('dotenv').config();
require('ts-node/register');
const app = require('./src/app').default;

const PORT = process.env.PORT || 4000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`TPT Times API running on port ${PORT}`);
});
