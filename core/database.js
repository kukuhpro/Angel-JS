const path = require('path')
const Database = require('better-sqlite3')

class database {
    constructor(dbPath) {
        const resolvedPath = dbPath || path.join(path.resolve(), 'data', 'app.db')

        // Ensure data directory exists
        const fs = require('fs')
        const dir = path.dirname(resolvedPath)
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true })
        }

        this.db = new Database(resolvedPath)
        this.db.pragma('journal_mode = WAL')
        this.db.pragma('foreign_keys = ON')
    }

    create(query) {
        return this.db.exec(query)
    }

    select(query, params) {
        const stmt = this.db.prepare(query)
        return params ? stmt.all(...params) : stmt.all()
    }

    selectOne(query, params) {
        const stmt = this.db.prepare(query)
        return params ? stmt.get(...params) : stmt.get()
    }

    insert(query, params) {
        const stmt = this.db.prepare(query)
        return params ? stmt.run(...params) : stmt.run()
    }

    update(query, params) {
        const stmt = this.db.prepare(query)
        return params ? stmt.run(...params) : stmt.run()
    }

    delete(query, params) {
        const stmt = this.db.prepare(query)
        return params ? stmt.run(...params) : stmt.run()
    }

    transaction(fn) {
        return this.db.transaction(fn)()
    }

    close() {
        this.db.close()
    }
}

module.exports = database
