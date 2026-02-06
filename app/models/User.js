const path = require('path')
const Model = require(path.resolve() + '/core/model')
const bcrypt = require('bcryptjs')

const SALT_ROUNDS = 10

class User extends Model {
    get table() {
        return 'users'
    }

    // ─── Relationships ───────────────────────────────────────────────

    posts() {
        const Post = require(path.resolve() + '/app/models/Post')
        return this.hasMany(Post)
    }

    comments() {
        const Comment = require(path.resolve() + '/app/models/Comment')
        return this.hasMany(Comment)
    }

    // ─── Custom Queries ──────────────────────────────────────────────

    findByUsername(username) {
        return this.findBy('username', username)
    }

    async createUser(data) {
        const hashedPassword = await bcrypt.hash(data.password, SALT_ROUNDS)
        return this.create({
            username: data.username,
            password: hashedPassword,
            name: data.name || null,
            email: data.email || null,
            role: data.role || 'user'
        })
    }

    async verifyPassword(plainPassword, hashedPassword) {
        return bcrypt.compare(plainPassword, hashedPassword)
    }

    static sanitize(user) {
        if (!user) return null
        const { password, ...safe } = user
        return safe
    }
}

module.exports = User
