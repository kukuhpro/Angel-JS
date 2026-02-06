const path = require('path')
const Model = require(path.resolve() + '/core/model')

class Comment extends Model {
    get table() {
        return 'comments'
    }

    // ─── Relationships ───────────────────────────────────────────────

    post() {
        const Post = require(path.resolve() + '/app/models/Post')
        return this.belongsTo(Post)
    }

    user() {
        const User = require(path.resolve() + '/app/models/User')
        return this.belongsTo(User)
    }
}

module.exports = Comment
