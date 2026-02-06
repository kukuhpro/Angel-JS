class Model {
    constructor(db) {
        this.db = db
    }

    get table() {
        throw new Error('Model must define a table name')
    }

    findAll() {
        return this.db.select(`SELECT * FROM ${this.table}`)
    }

    findById(id) {
        return this.db.selectOne(`SELECT * FROM ${this.table} WHERE id = ?`, [id])
    }

    findBy(column, value) {
        return this.db.selectOne(`SELECT * FROM ${this.table} WHERE ${column} = ?`, [value])
    }

    findAllBy(column, value) {
        return this.db.select(`SELECT * FROM ${this.table} WHERE ${column} = ?`, [value])
    }

    create(data) {
        const keys = Object.keys(data)
        const placeholders = keys.map(() => '?').join(', ')
        const columns = keys.join(', ')
        const values = Object.values(data)

        const query = `INSERT INTO ${this.table} (${columns}) VALUES (${placeholders})`
        return this.db.insert(query, values)
    }

    update(id, data) {
        const keys = Object.keys(data)
        const setClause = keys.map(k => `${k} = ?`).join(', ')
        const values = [...Object.values(data), id]

        const query = `UPDATE ${this.table} SET ${setClause} WHERE id = ?`
        return this.db.update(query, values)
    }

    deleteById(id) {
        return this.db.delete(`DELETE FROM ${this.table} WHERE id = ?`, [id])
    }
}

module.exports = Model
