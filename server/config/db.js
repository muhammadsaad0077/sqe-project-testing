const mongoose = require('mongoose');
const config = require('./index');

async function connectDB() {
  if (!config.mongoUri) {
    throw new Error(`Missing Mongo connection string for NODE_ENV=${config.env}. Check your .env file.`);
  }
  await mongoose.connect(config.mongoUri);
  return mongoose.connection;
}

module.exports = connectDB;
