require('dotenv').config()
const database = require('./core/database')
const Migration = require('./core/migration')
const User = require('./app/models/User')

async function seed() {
    const db = new database()

    // Run migrations first
    const migration = new Migration(db)
    const executed = migration.runAll()
    if (executed.length > 0) {
        console.log('Migrations executed:', executed.join(', '))
    }

    const userModel = new User(db)

    // Check if admin already exists
    const existing = userModel.findByUsername('admin')
    if (existing) {
        console.log('Admin user already exists, skipping seed.')
        db.close()
        return
    }

    await userModel.createUser({
        username: 'admin',
        password: 'admin123',
        name: 'Administrator',
        email: 'admin@example.com',
        role: 'admin'
    })

    console.log('Seed completed. Default admin user created:')
    console.log('  Username: admin')
    console.log('  Password: admin123')

    db.close()
}

seed().catch((err) => {
    console.error('Seed failed:', err)
    process.exit(1)
})
