const path = require('path')
const fs = require('fs')
const database = require('../core/database')
const User = require('../app/models/User')

const TEST_DB_PATH = path.join(__dirname, 'test_user.db')

let db
let userModel

beforeEach(() => {
    db = new database(TEST_DB_PATH)
    db.create(`
        CREATE TABLE users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            password TEXT NOT NULL,
            name TEXT,
            email TEXT,
            role TEXT DEFAULT 'user',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `)
    userModel = new User(db)
})

afterEach(() => {
    db.close()
    if (fs.existsSync(TEST_DB_PATH)) fs.unlinkSync(TEST_DB_PATH)
    const walPath = TEST_DB_PATH + '-wal'
    const shmPath = TEST_DB_PATH + '-shm'
    if (fs.existsSync(walPath)) fs.unlinkSync(walPath)
    if (fs.existsSync(shmPath)) fs.unlinkSync(shmPath)
})

describe('User Model', () => {
    test('should create a user with hashed password', async () => {
        await userModel.createUser({
            username: 'testuser',
            password: 'password123',
            name: 'Test User',
            email: 'test@example.com'
        })

        const user = userModel.findByUsername('testuser')
        expect(user).toBeDefined()
        expect(user.username).toBe('testuser')
        expect(user.name).toBe('Test User')
        expect(user.email).toBe('test@example.com')
        expect(user.role).toBe('user')
        // Password should be hashed, not plain text
        expect(user.password).not.toBe('password123')
        expect(user.password).toMatch(/^\$2[aby]?\$/)
    })

    test('should verify correct password', async () => {
        await userModel.createUser({
            username: 'testuser',
            password: 'mypassword'
        })

        const user = userModel.findByUsername('testuser')
        const isValid = await userModel.verifyPassword('mypassword', user.password)
        expect(isValid).toBe(true)
    })

    test('should reject incorrect password', async () => {
        await userModel.createUser({
            username: 'testuser',
            password: 'mypassword'
        })

        const user = userModel.findByUsername('testuser')
        const isValid = await userModel.verifyPassword('wrongpassword', user.password)
        expect(isValid).toBe(false)
    })

    test('should find user by username', async () => {
        await userModel.createUser({ username: 'alice', password: 'pass1' })
        await userModel.createUser({ username: 'bob', password: 'pass2' })

        const alice = userModel.findByUsername('alice')
        expect(alice).toBeDefined()
        expect(alice.username).toBe('alice')

        const nobody = userModel.findByUsername('charlie')
        expect(nobody).toBeUndefined()
    })

    test('should sanitize user (remove password)', async () => {
        await userModel.createUser({
            username: 'testuser',
            password: 'secret',
            name: 'Test'
        })

        const user = userModel.findByUsername('testuser')
        const safe = User.sanitize(user)

        expect(safe.username).toBe('testuser')
        expect(safe.name).toBe('Test')
        expect(safe.password).toBeUndefined()
    })

    test('should sanitize null user', () => {
        const safe = User.sanitize(null)
        expect(safe).toBeNull()
    })

    test('should create user with admin role', async () => {
        await userModel.createUser({
            username: 'admin',
            password: 'adminpass',
            role: 'admin'
        })

        const admin = userModel.findByUsername('admin')
        expect(admin.role).toBe('admin')
    })
})
