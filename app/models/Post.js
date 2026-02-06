const path = require('path')
const Model = require(path.resolve() + '/core/model')

class Post extends Model {
    get table() {
        return 'posts'
    }

    // ─── Relationships ───────────────────────────────────────────────

    user() {
        const User = require(path.resolve() + '/app/models/User')
        return this.belongsTo(User)
    }

    comments() {
        const Comment = require(path.resolve() + '/app/models/Comment')
        return this.hasMany(Comment)
    }

    tags() {
        const Tag = require(path.resolve() + '/app/models/Tag')
        return this.belongsToMany(Tag, 'post_tags')
    }
}

module.exports = Post
