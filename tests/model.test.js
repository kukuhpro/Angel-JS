const path = require('path')
const fs = require('fs')
const database = require('../core/database')
const Model = require('../core/model')

const TEST_DB_PATH = path.join(__dirname, 'test_model.db')

let db

class TestModel extends Model {
    get table() {
        return 'items'
    }
}

beforeEach(() => {
    db = new database(TEST_DB_PATH)
    db.create('CREATE TABLE items (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, value INTEGER)')
})

afterEach(() => {
    db.close()
    if (fs.existsSync(TEST_DB_PATH)) fs.unlinkSync(TEST_DB_PATH)
    const walPath = TEST_DB_PATH + '-wal'
    const shmPath = TEST_DB_PATH + '-shm'
    if (fs.existsSync(walPath)) fs.unlinkSync(walPath)
    if (fs.existsSync(shmPath)) fs.unlinkSync(shmPath)
})

describe('Model', () => {
    test('should throw if table is not defined', () => {
        const model = new Model(db)
        expect(() => model.table).toThrow('Model must define a table name')
    })

    test('should create a record', () => {
        const model = new TestModel(db)
        const result = model.create({ name: 'test', value: 42 })
        expect(result.changes).toBe(1)
    })

    test('should find all records', () => {
        const model = new TestModel(db)
        model.create({ name: 'a', value: 1 })
        model.create({ name: 'b', value: 2 })

        const all = model.findAll()
        expect(all).toHaveLength(2)
    })

    test('should find by id', () => {
        const model = new TestModel(db)
        model.create({ name: 'find-me', value: 99 })

        const item = model.findById(1)
        expect(item).toBeDefined()
        expect(item.name).toBe('find-me')
        expect(item.value).toBe(99)
    })

    test('should find by column', () => {
        const model = new TestModel(db)
        model.create({ name: 'unique-name', value: 7 })

        const item = model.findBy('name', 'unique-name')
        expect(item).toBeDefined()
        expect(item.value).toBe(7)
    })

    test('should find all by column', () => {
        const model = new TestModel(db)
        model.create({ name: 'same', value: 1 })
        model.create({ name: 'same', value: 2 })
        model.create({ name: 'different', value: 3 })

        const items = model.findAllBy('name', 'same')
        expect(items).toHaveLength(2)
    })

    test('should update a record', () => {
        const model = new TestModel(db)
        model.create({ name: 'original', value: 1 })

        model.update(1, { name: 'updated', value: 100 })

        const item = model.findById(1)
        expect(item.name).toBe('updated')
        expect(item.value).toBe(100)
    })

    test('should delete a record', () => {
        const model = new TestModel(db)
        model.create({ name: 'delete-me', value: 0 })

        model.deleteById(1)

        const item = model.findById(1)
        expect(item).toBeUndefined()
    })
})
