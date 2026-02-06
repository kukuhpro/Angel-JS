const path = require('path')
const Model = require(path.resolve() + '/core/model')

class Tag extends Model {
    get table() {
        return 'tags'
    }

    // ─── Relationships ───────────────────────────────────────────────

    posts() {
        const Post = require(path.resolve() + '/app/models/Post')
        return this.belongsToMany(Post, 'post_tags')
    }
}

module.exports = Tag
