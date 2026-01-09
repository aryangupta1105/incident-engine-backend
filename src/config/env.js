require('dotenv').config();

const required = ['PORT', 'MONGO_URI', 'JWT_SECRET'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length > 0) {
	throw new Error('Missing required env vars: ' + missing.join(', '));
}

const config = {
	port: process.env.PORT,
	mongoUri: process.env.MONGO_URI,
	jwtSecret: process.env.JWT_SECRET,
};

module.exports = config;
