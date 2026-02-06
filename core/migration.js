const fs = require('fs')
const path = require('path')

class Migration {
    constructor(db) {
        this.db = db
        this.migrationsPath = path.join(path.resolve(), 'app', 'migrations')

        // Create migrations tracking table
        this.db.create(`
            CREATE TABLE IF NOT EXISTS migrations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL UNIQUE,
                executed_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `)
    }

    getExecuted() {
        return this.db.select('SELECT name FROM migrations ORDER BY id')
            .map(row => row.name)
    }

    getPending() {
        const executed = this.getExecuted()
        const files = fs.readdirSync(this.migrationsPath)
            .filter(f => f.endsWith('.js'))
            .sort()

        return files.filter(f => !executed.includes(f))
    }

    runAll() {
        const pending = this.getPending()
        const results = []

        for (const file of pending) {
            const migration = require(path.join(this.migrationsPath, file))
            migration.up(this.db)
            this.db.insert(
                'INSERT INTO migrations (name) VALUES (?)',
                [file]
            )
            results.push(file)
        }

        return results
    }
}

module.exports = Migration
