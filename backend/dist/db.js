"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.databaseEnabled = void 0;
exports.getDb = getDb;
const mssql_1 = __importDefault(require("mssql"));
exports.databaseEnabled = Boolean(process.env.DB_SERVER && process.env.DB_DATABASE);
let poolPromise = null;
async function getDb() {
    if (!exports.databaseEnabled)
        return null;
    if (!poolPromise) {
        poolPromise = new mssql_1.default.ConnectionPool({
            server: process.env.DB_SERVER,
            database: process.env.DB_DATABASE,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            port: process.env.DB_PORT ? Number(process.env.DB_PORT) : undefined,
            options: {
                encrypt: process.env.DB_ENCRYPT !== "false",
                trustServerCertificate: process.env.DB_TRUST_CERT === "true",
            },
        }).connect();
    }
    return poolPromise;
}
