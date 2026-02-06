const path = require('path')
const fs = require('fs')
const database = require('../core/database')
const Model = require('../core/model')

const TEST_DB_PATH = path.join(__dirname, 'test_relationships.db')

// ─── Test Models ─────────────────────────────────────────────────────────────

class UserModel extends Model {
    get table() { return 'users' }

    posts() {
        return this.hasMany(PostModel)
    }

    profile() {
        return this.hasOne(ProfileModel)
    }

    comments() {
        return this.hasMany(CommentModel)
    }
}

class PostModel extends Model {
    get table() { return 'posts' }

    user() {
        return this.belongsTo(UserModel)
    }

    comments() {
        return this.hasMany(CommentModel)
    }

    tags() {
        return this.belongsToMany(TagModel, 'post_tags')
    }
}

class CommentModel extends Model {
    get table() { return 'comments' }

    post() {
        return this.belongsTo(PostModel)
    }

    user() {
        return this.belongsTo(UserModel)
    }
}

class ProfileModel extends Model {
    get table() { return 'profiles' }

    user() {
        return this.belongsTo(UserModel)
    }
}

class TagModel extends Model {
    get table() { return 'tags' }

    posts() {
        return this.belongsToMany(PostModel, 'post_tags')
    }
}

// ─── Setup / Teardown ────────────────────────────────────────────────────────

let db

beforeEach(() => {
    db = new database(TEST_DB_PATH)

    db.create(`
        CREATE TABLE users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT
        )
    `)
    db.create(`
        CREATE TABLE profiles (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            bio TEXT,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    `)
    db.create(`
        CREATE TABLE posts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            body TEXT,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    `)
    db.create(`
        CREATE TABLE comments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            post_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            body TEXT NOT NULL,
            FOREIGN KEY (post_id) REFERENCES posts(id),
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    `)
    db.create(`
        CREATE TABLE tags (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE
        )
    `)
    db.create(`
        CREATE TABLE post_tags (
            post_id INTEGER NOT NULL,
            tag_id INTEGER NOT NULL,
            PRIMARY KEY (post_id, tag_id),
            FOREIGN KEY (post_id) REFERENCES posts(id),
            FOREIGN KEY (tag_id) REFERENCES tags(id)
        )
    `)
})

afterEach(() => {
    db.close()
    if (fs.existsSync(TEST_DB_PATH)) fs.unlinkSync(TEST_DB_PATH)
    const walPath = TEST_DB_PATH + '-wal'
    const shmPath = TEST_DB_PATH + '-shm'
    if (fs.existsSync(walPath)) fs.unlinkSync(walPath)
    if (fs.existsSync(shmPath)) fs.unlinkSync(shmPath)
})

// ─── Helper ──────────────────────────────────────────────────────────────────

function seedData() {
    const user = new UserModel(db)
    const post = new PostModel(db)
    const comment = new CommentModel(db)
    const profile = new ProfileModel(db)
    const tag = new TagModel(db)

    // Users
    user.create({ name: 'Alice', email: 'alice@example.com' })   // id 1
    user.create({ name: 'Bob', email: 'bob@example.com' })       // id 2

    // Profiles (one per user)
    profile.create({ user_id: 1, bio: 'Alice bio' })
    profile.create({ user_id: 2, bio: 'Bob bio' })

    // Posts
    post.create({ user_id: 1, title: 'Post 1', body: 'Body 1' })  // id 1
    post.create({ user_id: 1, title: 'Post 2', body: 'Body 2' })  // id 2
    post.create({ user_id: 2, title: 'Post 3', body: 'Body 3' })  // id 3

    // Comments
    comment.create({ post_id: 1, user_id: 2, body: 'Nice post!' })
    comment.create({ post_id: 1, user_id: 1, body: 'Thanks!' })
    comment.create({ post_id: 2, user_id: 2, body: 'Great read' })

    // Tags
    tag.create({ name: 'javascript' })  // id 1
    tag.create({ name: 'nodejs' })      // id 2
    tag.create({ name: 'sqlite' })      // id 3

    // Post-Tag pivot
    db.insert('INSERT INTO post_tags (post_id, tag_id) VALUES (?, ?)', [1, 1])
    db.insert('INSERT INTO post_tags (post_id, tag_id) VALUES (?, ?)', [1, 2])
    db.insert('INSERT INTO post_tags (post_id, tag_id) VALUES (?, ?)', [2, 1])
    db.insert('INSERT INTO post_tags (post_id, tag_id) VALUES (?, ?)', [3, 3])
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('Relationships', () => {

    // ── hasMany ──────────────────────────────────────────────────────

    describe('hasMany', () => {
        test('should return related records for a parent', () => {
            seedData()
            const userModel = new UserModel(db)
            const alice = userModel.findById(1)
            const posts = userModel.posts().getFor(alice)

            expect(posts).toHaveLength(2)
            expect(posts[0].title).toBe('Post 1')
            expect(posts[1].title).toBe('Post 2')
        })

        test('should return empty array when no related records exist', () => {
            const userModel = new UserModel(db)
            userModel.create({ name: 'Lonely', email: 'lonely@test.com' })
            const user = userModel.findById(1)
            const posts = userModel.posts().getFor(user)

            expect(posts).toEqual([])
        })

        test('should use default foreign key convention', () => {
            seedData()
            const postModel = new PostModel(db)
            const post = postModel.findById(1)
            const comments = postModel.comments().getFor(post)

            expect(comments).toHaveLength(2)
        })
    })

    // ── hasOne ───────────────────────────────────────────────────────

    describe('hasOne', () => {
        test('should return a single related record', () => {
            seedData()
            const userModel = new UserModel(db)
            const alice = userModel.findById(1)
            const profile = userModel.profile().getFor(alice)

            expect(profile).toBeDefined()
            expect(profile.bio).toBe('Alice bio')
        })

        test('should return null when no related record exists', () => {
            const userModel = new UserModel(db)
            userModel.create({ name: 'NoProfile', email: 'np@test.com' })
            const user = userModel.findById(1)
            const profile = userModel.profile().getFor(user)

            expect(profile).toBeNull()
        })
    })

    // ── belongsTo ────────────────────────────────────────────────────

    describe('belongsTo', () => {
        test('should return the parent record', () => {
            seedData()
            const postModel = new PostModel(db)
            const post = postModel.findById(1)
            const user = postModel.user().getFor(post)

            expect(user).toBeDefined()
            expect(user.name).toBe('Alice')
        })

        test('should return null when foreign key is null', () => {
            const postModel = new PostModel(db)
            // Simulate a record with null FK
            const fakeRecord = { id: 1, user_id: null, title: 'test' }
            const user = postModel.user().getFor(fakeRecord)

            expect(user).toBeNull()
        })

        test('should work for nested belongsTo', () => {
            seedData()
            const commentModel = new CommentModel(db)
            const comment = commentModel.findById(1)

            const post = commentModel.post().getFor(comment)
            expect(post.title).toBe('Post 1')

            const user = commentModel.user().getFor(comment)
            expect(user.name).toBe('Bob')
        })
    })

    // ── belongsToMany ────────────────────────────────────────────────

    describe('belongsToMany', () => {
        test('should return related records through pivot table', () => {
            seedData()
            const postModel = new PostModel(db)
            const post = postModel.findById(1)
            const tags = postModel.tags().getFor(post)

            expect(tags).toHaveLength(2)
            const tagNames = tags.map(t => t.name).sort()
            expect(tagNames).toEqual(['javascript', 'nodejs'])
        })

        test('should return empty array when no pivot records exist', () => {
            seedData()
            const postModel = new PostModel(db)
            // Create a post with no tags
            postModel.create({ user_id: 1, title: 'No Tags', body: '' })
            const post = postModel.findById(4)
            const tags = postModel.tags().getFor(post)

            expect(tags).toEqual([])
        })

        test('should work from the inverse side', () => {
            seedData()
            const tagModel = new TagModel(db)
            const jsTag = tagModel.findBy('name', 'javascript')
            const posts = tagModel.posts().getFor(jsTag)

            expect(posts).toHaveLength(2)
            const titles = posts.map(p => p.title).sort()
            expect(titles).toEqual(['Post 1', 'Post 2'])
        })

        test('attach should add a pivot record', () => {
            seedData()
            const postModel = new PostModel(db)
            const post = postModel.findById(3)

            // Post 3 has only 'sqlite' tag
            let tags = postModel.tags().getFor(post)
            expect(tags).toHaveLength(1)

            // Attach 'javascript' tag (id 1)
            postModel.tags().attach(post, 1)

            tags = postModel.tags().getFor(post)
            expect(tags).toHaveLength(2)
        })

        test('detach should remove a specific pivot record', () => {
            seedData()
            const postModel = new PostModel(db)
            const post = postModel.findById(1)

            // Post 1 has 'javascript' (1) and 'nodejs' (2)
            postModel.tags().detach(post, 1)

            const tags = postModel.tags().getFor(post)
            expect(tags).toHaveLength(1)
            expect(tags[0].name).toBe('nodejs')
        })

        test('detach without relatedId should remove all pivot records', () => {
            seedData()
            const postModel = new PostModel(db)
            const post = postModel.findById(1)

            postModel.tags().detach(post)

            const tags = postModel.tags().getFor(post)
            expect(tags).toEqual([])
        })

        test('sync should replace all pivot records', () => {
            seedData()
            const postModel = new PostModel(db)
            const post = postModel.findById(1)

            // Currently has tags 1,2 — sync to 2,3
            postModel.tags().sync(post, [2, 3])

            const tags = postModel.tags().getFor(post)
            expect(tags).toHaveLength(2)
            const tagNames = tags.map(t => t.name).sort()
            expect(tagNames).toEqual(['nodejs', 'sqlite'])
        })
    })

    // ── load() ───────────────────────────────────────────────────────

    describe('load()', () => {
        test('should attach a hasMany relationship to a record', () => {
            seedData()
            const userModel = new UserModel(db)
            const alice = userModel.findById(1)
            userModel.load(alice, 'posts')

            expect(alice.posts).toBeDefined()
            expect(alice.posts).toHaveLength(2)
        })

        test('should attach a hasOne relationship to a record', () => {
            seedData()
            const userModel = new UserModel(db)
            const alice = userModel.findById(1)
            userModel.load(alice, 'profile')

            expect(alice.profile).toBeDefined()
            expect(alice.profile.bio).toBe('Alice bio')
        })

        test('should attach a belongsTo relationship to a record', () => {
            seedData()
            const postModel = new PostModel(db)
            const post = postModel.findById(1)
            postModel.load(post, 'user')

            expect(post.user).toBeDefined()
            expect(post.user.name).toBe('Alice')
        })

        test('should load multiple relationships at once', () => {
            seedData()
            const postModel = new PostModel(db)
            const post = postModel.findById(1)
            postModel.load(post, 'user', 'comments', 'tags')

            expect(post.user.name).toBe('Alice')
            expect(post.comments).toHaveLength(2)
            expect(post.tags).toHaveLength(2)
        })

        test('should return null/undefined records unchanged', () => {
            const userModel = new UserModel(db)
            const result = userModel.load(null, 'posts')
            expect(result).toBeNull()
        })

        test('should throw for undefined relationship', () => {
            seedData()
            const userModel = new UserModel(db)
            const alice = userModel.findById(1)

            expect(() => userModel.load(alice, 'nonexistent')).toThrow(
                "Relationship 'nonexistent' is not defined on model"
            )
        })
    })

    // ── loadAll() (eager loading) ────────────────────────────────────

    describe('loadAll()', () => {
        test('should eager-load hasMany for multiple records', () => {
            seedData()
            const userModel = new UserModel(db)
            const users = userModel.findAll()
            userModel.loadAll(users, 'posts')

            const alice = users.find(u => u.name === 'Alice')
            const bob = users.find(u => u.name === 'Bob')
            expect(alice.posts).toHaveLength(2)
            expect(bob.posts).toHaveLength(1)
        })

        test('should eager-load hasOne for multiple records', () => {
            seedData()
            const userModel = new UserModel(db)
            const users = userModel.findAll()
            userModel.loadAll(users, 'profile')

            expect(users[0].profile.bio).toBe('Alice bio')
            expect(users[1].profile.bio).toBe('Bob bio')
        })

        test('should eager-load belongsTo for multiple records', () => {
            seedData()
            const postModel = new PostModel(db)
            const posts = postModel.findAll()
            postModel.loadAll(posts, 'user')

            expect(posts[0].user.name).toBe('Alice')
            expect(posts[1].user.name).toBe('Alice')
            expect(posts[2].user.name).toBe('Bob')
        })

        test('should eager-load belongsToMany for multiple records', () => {
            seedData()
            const postModel = new PostModel(db)
            const posts = postModel.findAll()
            postModel.loadAll(posts, 'tags')

            expect(posts[0].tags).toHaveLength(2)  // Post 1: javascript, nodejs
            expect(posts[1].tags).toHaveLength(1)  // Post 2: javascript
            expect(posts[2].tags).toHaveLength(1)  // Post 3: sqlite
        })

        test('should eager-load multiple relationships', () => {
            seedData()
            const postModel = new PostModel(db)
            const posts = postModel.findAll()
            postModel.loadAll(posts, 'user', 'comments', 'tags')

            for (const post of posts) {
                expect(post.user).toBeDefined()
                expect(Array.isArray(post.comments)).toBe(true)
                expect(Array.isArray(post.tags)).toBe(true)
            }
        })

        test('should handle empty arrays gracefully', () => {
            const userModel = new UserModel(db)
            const result = userModel.loadAll([], 'posts')
            expect(result).toEqual([])
        })

        test('should set default values for records without related data', () => {
            seedData()
            const userModel = new UserModel(db)
            userModel.create({ name: 'Lonely', email: 'lonely@test.com' })
            const users = userModel.findAll()
            userModel.loadAll(users, 'posts')

            const lonely = users.find(u => u.name === 'Lonely')
            expect(lonely.posts).toEqual([])
        })
    })

    // ── with() chaining ──────────────────────────────────────────────

    describe('with()', () => {
        test('should eager-load with findById', () => {
            seedData()
            const userModel = new UserModel(db)
            const alice = userModel.with('posts', 'profile').findById(1)

            expect(alice.posts).toHaveLength(2)
            expect(alice.profile.bio).toBe('Alice bio')
        })

        test('should eager-load with findAll', () => {
            seedData()
            const postModel = new PostModel(db)
            const posts = postModel.with('user', 'tags').findAll()

            expect(posts).toHaveLength(3)
            for (const post of posts) {
                expect(post.user).toBeDefined()
                expect(Array.isArray(post.tags)).toBe(true)
            }
        })

        test('should eager-load with findBy', () => {
            seedData()
            const postModel = new PostModel(db)
            const post = postModel.with('user', 'comments').findBy('title', 'Post 1')

            expect(post.user.name).toBe('Alice')
            expect(post.comments).toHaveLength(2)
        })

        test('should eager-load with findAllBy', () => {
            seedData()
            const postModel = new PostModel(db)
            const posts = postModel.with('tags').findAllBy('user_id', 1)

            expect(posts).toHaveLength(2)
            expect(posts[0].tags).toHaveLength(2)
            expect(posts[1].tags).toHaveLength(1)
        })

        test('should clear pending relations after query', () => {
            seedData()
            const userModel = new UserModel(db)

            // First call with relations
            userModel.with('posts').findById(1)

            // Second call without with() should NOT have posts loaded
            const bob = userModel.findById(2)
            expect(bob.posts).toBeUndefined()
        })
    })

    // ── _singularTable() ─────────────────────────────────────────────

    describe('_singularTable()', () => {
        test('should singularize common plural forms', () => {
            class UsersModel extends Model { get table() { return 'users' } }
            class CategoriesModel extends Model { get table() { return 'categories' } }
            class AddressesModel extends Model { get table() { return 'addresses' } }
            class BoxesModel extends Model { get table() { return 'boxes' } }
            class PersonModel extends Model { get table() { return 'person' } }

            expect(new UsersModel(db)._singularTable()).toBe('user')
            expect(new CategoriesModel(db)._singularTable()).toBe('category')
            expect(new AddressesModel(db)._singularTable()).toBe('address')
            expect(new BoxesModel(db)._singularTable()).toBe('box')
            expect(new PersonModel(db)._singularTable()).toBe('person')
        })
    })

    // ── Custom foreign keys ──────────────────────────────────────────

    describe('custom foreign keys', () => {
        test('should use explicit foreign key when provided', () => {
            db.create(`
                CREATE TABLE authors (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL
                )
            `)
            db.create(`
                CREATE TABLE articles (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    author_id INTEGER NOT NULL,
                    title TEXT NOT NULL,
                    FOREIGN KEY (author_id) REFERENCES authors(id)
                )
            `)

            class AuthorModel extends Model {
                get table() { return 'authors' }
                articles() { return this.hasMany(ArticleModel, 'author_id') }
            }
            class ArticleModel extends Model {
                get table() { return 'articles' }
                author() { return this.belongsTo(AuthorModel, 'author_id') }
            }

            const author = new AuthorModel(db)
            const article = new ArticleModel(db)

            author.create({ name: 'Writer' })
            article.create({ author_id: 1, title: 'My Article' })

            const a = author.findById(1)
            const articles = author.articles().getFor(a)
            expect(articles).toHaveLength(1)
            expect(articles[0].title).toBe('My Article')

            const art = article.findById(1)
            const foundAuthor = article.author().getFor(art)
            expect(foundAuthor.name).toBe('Writer')
        })
    })
})
