// javascript
const mysql = require('mysql2/promise');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcrypt');
require('dotenv').config({ path: process.env.DOTENV_PATH || '.env' });

async function initDatabase() {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
        });

        console.log('✅ Connecté au serveur MySQL.');

        await connection.query(`DROP DATABASE IF EXISTS \`${process.env.DB_NAME}\``);
        await connection.query(`CREATE DATABASE \`${process.env.DB_NAME}\``);
        console.log(`📦 Base "${process.env.DB_NAME}" créée.`);

        await connection.query(`USE \`${process.env.DB_NAME}\`;`);

        await connection.query(`
            CREATE TABLE IF NOT EXISTS users (
                                                 uuid VARCHAR(36) PRIMARY KEY,
                username VARCHAR(50) NOT NULL,
                email VARCHAR(100) NOT NULL UNIQUE,
                password VARCHAR(255) NOT NULL,
                role VARCHAR(50) DEFAULT 'user' NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
        `);
        console.log("🧱 Table 'users' prête.");

        await connection.query(`
            CREATE TABLE IF NOT EXISTS card (
                                                uuid VARCHAR(36) PRIMARY KEY,
                numberCard VARCHAR(255) NOT NULL,
                firstNumbers INT NOT NULL,
                lastNumbers INT NOT NULL,
                expirationDate VARCHAR(5) NOT NULL,
                userId VARCHAR(36),
                FOREIGN KEY (userId) REFERENCES users(uuid) ON DELETE CASCADE
                )
        `);
        console.log("🧱 Table 'card' prête.");

        await connection.query(`
            CREATE TABLE IF NOT EXISTS transaction (
                                                       uuid VARCHAR(36) PRIMARY KEY,
                amount DECIMAL(10, 2) NOT NULL,
                transactionDate TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                isRefunded BOOLEAN DEFAULT FALSE,
                refundAmount DECIMAL(10, 2) DEFAULT 0,
                message LONGTEXT,
                userId VARCHAR(36),
                FOREIGN KEY (userId) REFERENCES users(uuid) ON DELETE CASCADE,
                cardId VARCHAR(36),
                FOREIGN KEY (cardId) REFERENCES card(uuid) ON DELETE CASCADE
                )
        `);
        console.log("🧱 Table 'transaction' prête.");

        const [rows] = await connection.query('SELECT COUNT(*) AS count FROM users;');
        if (rows[0].count === 0) {
            const rawUsers = [
                { uuid: uuidv4(), username: 'Alice', email: 'alice@example.com', password: 'AlicePass1!' },
                { uuid: uuidv4(), username: 'Bob', email: 'bob@example.com', password: 'BobPass1!', role: 'admin' },
                { uuid: uuidv4(), username: 'Charlie', email: 'charlie@example.com', password: 'CharliePass1!' },
            ];

            const saltRounds = Number(process.env.PASSWORD_SALT_ROUNDS || 10);
            await Promise.all(
                rawUsers.map(async (user) => {
                    user.password = await bcrypt.hash(user.password, saltRounds);
                })
            );

            // inclure la colonne role dans les valeurs insérées
            const usersValues = rawUsers.map((u) => [u.uuid, u.username, u.email, u.password, u.role || 'user']);
            const placeholders = usersValues.map(() => '(?, ?, ?, ?, ?)').join(', ');
            const values = usersValues.flat();

            await connection.query(
                `INSERT INTO users (uuid, username, email, password, role) VALUES ${placeholders};`,
                values
            );
            console.log('🌱 Données de test insérées avec mots de passe hachés !');

            const rawCards = [
                {
                    uuid: uuidv4(),
                    numberCard: 4242424242424242,
                    firstNumbers: 4242,
                    lastNumbers: 4242,
                    expirationDate: '12/26',
                    userId: rawUsers[0].uuid,
                },
                {
                    uuid: uuidv4(),
                    numberCard: 4012888840128888,
                    firstNumbers: 4012,
                    lastNumbers: 8888,
                    expirationDate: '11/25',
                    userId: rawUsers[1].uuid,
                },
                {
                    uuid: uuidv4(),
                    numberCard: 5555555555555555,
                    firstNumbers: 5555,
                    lastNumbers: 5555,
                    expirationDate: '06/27',
                    userId: rawUsers[2].uuid,
                },
            ];

            const cardsValues = rawCards.map((card) => [
                card.uuid,
                card.numberCard,
                card.firstNumbers,
                card.lastNumbers,
                card.expirationDate,
                card.userId,
            ]);
            const cardPlaceholders = cardsValues.map(() => '(?, ?, ?, ?, ?, ?)').join(', ');

            await connection.query(
                `INSERT INTO card (uuid, numberCard, firstNumbers, lastNumbers, expirationDate, userId) VALUES ${cardPlaceholders};`,
                cardsValues.flat()
            );
            console.log('🌱 Données de carte insérées !');

            const rawTransactions = [
                {
                    uuid: uuidv4(),
                    amount: 49.99,
                    transactionDate: '2025-01-15 10:00:00',
                    isRefunded: 0,
                    refundAmount: 0,
                    message: 'Achat A',
                    userId: rawUsers[0].uuid,
                    cardId: rawCards[0].uuid,
                },
                {
                    uuid: uuidv4(),
                    amount: 19.95,
                    transactionDate: '2025-02-20 14:30:00',
                    isRefunded: 1,
                    refundAmount: 9.95,
                    message: 'Remboursé',
                    userId: rawUsers[1].uuid,
                    cardId: rawCards[1].uuid,
                },
                {
                    uuid: uuidv4(),
                    amount: 120.0,
                    transactionDate: '2025-03-05 08:15:00',
                    isRefunded: 0,
                    refundAmount: 0,
                    message: 'Abonnement',
                    userId: rawUsers[2].uuid,
                    cardId: rawCards[2].uuid,
                },
            ];

            // inclure refundAmount dans les valeurs et placeholders
            const txValues = rawTransactions.map((tx) => [
                tx.uuid,
                tx.amount,
                tx.transactionDate,
                tx.isRefunded,
                tx.refundAmount,
                tx.message,
                tx.userId,
                tx.cardId,
            ]);
            const txPlaceholders = txValues.map(() => '(?, ?, ?, ?, ?, ?, ?, ?)').join(', ');

            await connection.query(
                `INSERT INTO transaction (uuid, amount, transactionDate, isRefunded, refundAmount, message, userId, cardId) VALUES ${txPlaceholders};`,
                txValues.flat()
            );
            console.log('🌱 Transactions insérées !');
        } else {
            console.log('ℹ️ La table contient déjà des données, rien à insérer.');
        }

        await connection.end();
        console.log('✅ Initialisation terminée !');
    } catch (err) {
        console.error('❌ Erreur lors de l\'initialisation :', err);
        process.exitCode = 1;
    }
}

initDatabase();
