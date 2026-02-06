const path = require('path')
const fs = require('fs')
const database = require('../core/database')

const TEST_DB_PATH = path.join(__dirname, 'test.db')

let db

beforeEach(() => {
    db = new database(TEST_DB_PATH)
})

afterEach(() => {
    db.close()
    if (fs.existsSync(TEST_DB_PATH)) {
        fs.unlinkSync(TEST_DB_PATH)
    }
    // Clean up WAL files
    const walPath = TEST_DB_PATH + '-wal'
    const shmPath = TEST_DB_PATH + '-shm'
    if (fs.existsSync(walPath)) fs.unlinkSync(walPath)
    if (fs.existsSync(shmPath)) fs.unlinkSync(shmPath)
})

describe('Database', () => {
    test('should create a table', () => {
        db.create('CREATE TABLE test (id INTEGER PRIMARY KEY, name TEXT)')
        const result = db.select("SELECT name FROM sqlite_master WHERE type='table' AND name='test'")
        expect(result).toHaveLength(1)
        expect(result[0].name).toBe('test')
    })

    test('should insert and select data', () => {
        db.create('CREATE TABLE test (id INTEGER PRIMARY KEY, name TEXT)')
        db.insert('INSERT INTO test (name) VALUES (?)', ['hello'])

        const rows = db.select('SELECT * FROM test')
        expect(rows).toHaveLength(1)
        expect(rows[0].name).toBe('hello')
    })

    test('should select one row', () => {
        db.create('CREATE TABLE test (id INTEGER PRIMARY KEY, name TEXT)')
        db.insert('INSERT INTO test (name) VALUES (?)', ['one'])
        db.insert('INSERT INTO test (name) VALUES (?)', ['two'])

        const row = db.selectOne('SELECT * FROM test WHERE name = ?', ['one'])
        expect(row).toBeDefined()
        expect(row.name).toBe('one')
    })

    test('should return undefined for non-existent row', () => {
        db.create('CREATE TABLE test (id INTEGER PRIMARY KEY, name TEXT)')
        const row = db.selectOne('SELECT * FROM test WHERE name = ?', ['nonexistent'])
        expect(row).toBeUndefined()
    })

    test('should update data', () => {
        db.create('CREATE TABLE test (id INTEGER PRIMARY KEY, name TEXT)')
        db.insert('INSERT INTO test (name) VALUES (?)', ['old'])

        db.update('UPDATE test SET name = ? WHERE id = ?', ['new', 1])

        const row = db.selectOne('SELECT * FROM test WHERE id = ?', [1])
        expect(row.name).toBe('new')
    })

    test('should delete data', () => {
        db.create('CREATE TABLE test (id INTEGER PRIMARY KEY, name TEXT)')
        db.insert('INSERT INTO test (name) VALUES (?)', ['delete me'])

        db.delete('DELETE FROM test WHERE id = ?', [1])

        const rows = db.select('SELECT * FROM test')
        expect(rows).toHaveLength(0)
    })

    test('should run transactions', () => {
        db.create('CREATE TABLE test (id INTEGER PRIMARY KEY, name TEXT)')

        db.transaction((db_instance) => {
            // Transaction uses the raw db, not our wrapper
        })

        // Verify the database still works after transaction
        db.insert('INSERT INTO test (name) VALUES (?)', ['after-tx'])
        const rows = db.select('SELECT * FROM test')
        expect(rows).toHaveLength(1)
    })
})
