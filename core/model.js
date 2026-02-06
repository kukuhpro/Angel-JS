const { HasOne, HasMany, BelongsTo, BelongsToMany } = require('./relationships')

class Model {
    constructor(db) {
        this.db = db
        this._withRelations = null
    }

    get table() {
        throw new Error('Model must define a table name')
    }

    /**
     * Derive a singular form from the table name for default foreign key naming.
     * e.g. 'users' -> 'user', 'categories' -> 'category', 'addresses' -> 'address'
     */
    _singularTable() {
        const t = this.table
        if (t.endsWith('ies')) return t.slice(0, -3) + 'y'
        if (t.endsWith('sses')) return t.slice(0, -2)
        if (t.endsWith('shes')) return t.slice(0, -2)
        if (t.endsWith('ches')) return t.slice(0, -2)
        if (t.endsWith('xes')) return t.slice(0, -2)
        if (t.endsWith('zes')) return t.slice(0, -2)
        if (t.endsWith('s')) return t.slice(0, -1)
        return t
    }

    // ─── Relationship Definitions ────────────────────────────────────

    /**
     * Define a one-to-one relationship.
     * The related table has a foreign key pointing back to this model.
     *
     * @param {Function} RelatedModel - The related model class
     * @param {string} [foreignKey] - Foreign key on the related table (default: thisTable_singular_id)
     * @param {string} [localKey='id'] - Local key on this table
     * @returns {HasOne}
     */
    hasOne(RelatedModel, foreignKey, localKey) {
        const related = new RelatedModel(this.db)
        const fk = foreignKey || `${this._singularTable()}_id`
        const lk = localKey || 'id'
        return new HasOne(this.db, related.table, fk, lk)
    }

    /**
     * Define a one-to-many relationship.
     * The related table has a foreign key pointing back to this model.
     *
     * @param {Function} RelatedModel - The related model class
     * @param {string} [foreignKey] - Foreign key on the related table (default: thisTable_singular_id)
     * @param {string} [localKey='id'] - Local key on this table
     * @returns {HasMany}
     */
    hasMany(RelatedModel, foreignKey, localKey) {
        const related = new RelatedModel(this.db)
        const fk = foreignKey || `${this._singularTable()}_id`
        const lk = localKey || 'id'
        return new HasMany(this.db, related.table, fk, lk)
    }

    /**
     * Define an inverse one-to-one / one-to-many relationship.
     * This model has a foreign key pointing to the related (parent) model.
     *
     * @param {Function} RelatedModel - The related (parent) model class
     * @param {string} [foreignKey] - Foreign key on this table (default: relatedTable_singular_id)
     * @param {string} [ownerKey='id'] - Primary key on the related table
     * @returns {BelongsTo}
     */
    belongsTo(RelatedModel, foreignKey, ownerKey) {
        const related = new RelatedModel(this.db)
        const fk = foreignKey || `${related._singularTable()}_id`
        const ok = ownerKey || 'id'
        return new BelongsTo(this.db, related.table, fk, ok)
    }

    /**
     * Define a many-to-many relationship through a pivot table.
     *
     * @param {Function} RelatedModel - The related model class
     * @param {string} pivotTable - The pivot/junction table name
     * @param {string} [foreignPivotKey] - This model's key in the pivot table (default: thisTable_singular_id)
     * @param {string} [relatedPivotKey] - Related model's key in the pivot table (default: relatedTable_singular_id)
     * @param {string} [localKey='id'] - Local key on this table
     * @param {string} [relatedKey='id'] - Primary key on the related table
     * @returns {BelongsToMany}
     */
    belongsToMany(RelatedModel, pivotTable, foreignPivotKey, relatedPivotKey, localKey, relatedKey) {
        const related = new RelatedModel(this.db)
        const fpk = foreignPivotKey || `${this._singularTable()}_id`
        const rpk = relatedPivotKey || `${related._singularTable()}_id`
        const lk = localKey || 'id'
        const rk = relatedKey || 'id'
        return new BelongsToMany(this.db, related.table, pivotTable, fpk, rpk, lk, rk)
    }

    // ─── Relationship Loading ────────────────────────────────────────

    /**
     * Load relationships onto a single record.
     *
     * Usage:
     *   const user = userModel.findById(1)
     *   userModel.load(user, 'posts', 'profile')
     *
     * @param {Object} record - The record to load relationships onto
     * @param {...string} relationNames - Names of relationship methods to load
     * @returns {Object} The record with relationships attached
     */
    load(record, ...relationNames) {
        if (!record) return record
        for (const name of relationNames) {
            if (typeof this[name] !== 'function') {
                throw new Error(`Relationship '${name}' is not defined on model`)
            }
            const relation = this[name]()
            record[name] = relation.getFor(record)
        }
        return record
    }

    /**
     * Eager-load relationships onto multiple records (efficient batch queries).
     *
     * Usage:
     *   const users = userModel.findAll()
     *   userModel.loadAll(users, 'posts', 'profile')
     *
     * @param {Array} records - Array of records to load relationships onto
     * @param {...string} relationNames - Names of relationship methods to load
     * @returns {Array} The records with relationships attached
     */
    loadAll(records, ...relationNames) {
        if (!records || records.length === 0) return records
        for (const name of relationNames) {
            if (typeof this[name] !== 'function') {
                throw new Error(`Relationship '${name}' is not defined on model`)
            }
            const relation = this[name]()
            const grouped = relation.getForMany(records)
            for (const record of records) {
                const key = relation.lookupKey(record)
                record[name] = grouped[key] !== undefined ? grouped[key] : relation.defaultValue()
            }
        }
        return records
    }

    /**
     * Specify relationships to eager-load with the next query.
     * Chainable with findAll, findById, findBy, findAllBy.
     *
     * Usage:
     *   const user = userModel.with('posts', 'profile').findById(1)
     *   const users = userModel.with('posts').findAll()
     *
     * @param {...string} relations - Names of relationship methods to load
     * @returns {Model} this (for chaining)
     */
    with(...relations) {
        this._withRelations = relations
        return this
    }

    /**
     * @private Apply pending with() relations to query results
     */
    _applyWith(result) {
        if (!this._withRelations || this._withRelations.length === 0) return result
        const relations = this._withRelations
        this._withRelations = null
        if (Array.isArray(result)) {
            this.loadAll(result, ...relations)
        } else if (result) {
            this.load(result, ...relations)
        }
        return result
    }

    // ─── CRUD Operations ─────────────────────────────────────────────

    findAll() {
        const result = this.db.select(`SELECT * FROM ${this.table}`)
        return this._applyWith(result)
    }

    findById(id) {
        const result = this.db.selectOne(`SELECT * FROM ${this.table} WHERE id = ?`, [id])
        return this._applyWith(result)
    }

    findBy(column, value) {
        const result = this.db.selectOne(`SELECT * FROM ${this.table} WHERE ${column} = ?`, [value])
        return this._applyWith(result)
    }

    findAllBy(column, value) {
        const result = this.db.select(`SELECT * FROM ${this.table} WHERE ${column} = ?`, [value])
        return this._applyWith(result)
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
