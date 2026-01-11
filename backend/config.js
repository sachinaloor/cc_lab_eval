require("dotenv").config();

const config = {
    PORT: process.env.PORT || 3000,
    JWT_SECRET: process.env.JWT_SECRET || "supersecretkey123456",
    NODE_ENV: process.env.NODE_ENV || "development",
    DB: {
        user: process.env.DB_USER || "postgres",
        host: process.env.DB_HOST || "postgres",
        database: process.env.DB_NAME || "Examseat",
        password: process.env.DB_PASSWORD || "postgres",
        port: process.env.DB_PORT || 5432,
    }
};

if (config.NODE_ENV === "production" && config.JWT_SECRET === "supersecretkey123456") {
    console.warn("WARNING: Using default JWT_SECRET in production! Please set JWT_SECRET environment variable.");
    // In a strict environment, we might want to throw an error here:
    // throw new Error("JWT_SECRET is required in production");
}

module.exports = config;
