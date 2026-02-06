const database = require('../database')
const Migration = require('../migration')
const logger = require('./logger')

class DatabaseSetup {
    constructor(core) {
        this.core = core
        return this.init()
    }

    init() {
        const db = new database()
        this.core.make('db', db)

        // Run pending migrations
        const migration = new Migration(db)
        const executed = migration.runAll()

        if (executed.length > 0) {
            logger.info(`Migrations executed: ${executed.join(', ')}`)
        }

        return this.core
    }
}

module.exports = DatabaseSetup
