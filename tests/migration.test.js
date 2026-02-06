const path = require('path')
const fs = require('fs')
const database = require('../core/database')
const Migration = require('../core/migration')

const TEST_DB_PATH = path.join(__dirname, 'test_migration.db')

let db

beforeEach(() => {
    db = new database(TEST_DB_PATH)
})

afterEach(() => {
    db.close()
    if (fs.existsSync(TEST_DB_PATH)) fs.unlinkSync(TEST_DB_PATH)
    const walPath = TEST_DB_PATH + '-wal'
    const shmPath = TEST_DB_PATH + '-shm'
    if (fs.existsSync(walPath)) fs.unlinkSync(walPath)
    if (fs.existsSync(shmPath)) fs.unlinkSync(shmPath)
})

describe('Migration', () => {
    test('should create migrations table', () => {
        new Migration(db)
        const tables = db.select("SELECT name FROM sqlite_master WHERE type='table' AND name='migrations'")
        expect(tables).toHaveLength(1)
    })

    test('should detect pending migrations', () => {
        const migration = new Migration(db)
        const pending = migration.getPending()
        expect(pending.length).toBeGreaterThan(0)
        expect(pending[0]).toBe('001_create_users_table.js')
    })

    test('should run all pending migrations', () => {
        const migration = new Migration(db)
        const executed = migration.runAll()

        expect(executed.length).toBeGreaterThan(0)
        expect(executed).toContain('001_create_users_table.js')

        // Users table should now exist
        const tables = db.select("SELECT name FROM sqlite_master WHERE type='table' AND name='users'")
        expect(tables).toHaveLength(1)
    })

    test('should not re-run already executed migrations', () => {
        const migration = new Migration(db)
        const first = migration.runAll()
        const second = migration.runAll()

        expect(first.length).toBeGreaterThan(0)
        expect(second).toHaveLength(0)
    })

    test('should track executed migrations', () => {
        const migration = new Migration(db)
        migration.runAll()

        const executed = migration.getExecuted()
        expect(executed).toContain('001_create_users_table.js')
    })
})
