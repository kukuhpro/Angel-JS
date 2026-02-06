/**
 * Eloquent-style relationship classes for the Angel-JS ORM.
 *
 * Supported relationships:
 *  - HasOne: one-to-one (parent side)
 *  - HasMany: one-to-many (parent side)
 *  - BelongsTo: inverse one-to-one / one-to-many (child side)
 *  - BelongsToMany: many-to-many through a pivot table
 */

class HasOne {
    constructor(db, relatedTable, foreignKey, localKey) {
        this.db = db
        this.relatedTable = relatedTable
        this.foreignKey = foreignKey
        this.localKey = localKey
    }

    getFor(record) {
        const value = record[this.localKey]
        if (value == null) return null
        return this.db.selectOne(
            `SELECT * FROM ${this.relatedTable} WHERE ${this.foreignKey} = ?`,
            [value]
        ) || null
    }

    getForMany(records) {
        const values = records.map(r => r[this.localKey]).filter(v => v != null)
        if (values.length === 0) return {}
        const unique = [...new Set(values)]
        const placeholders = unique.map(() => '?').join(', ')
        const rows = this.db.select(
            `SELECT * FROM ${this.relatedTable} WHERE ${this.foreignKey} IN (${placeholders})`,
            unique
        )
        const map = {}
        for (const row of rows) {
            map[row[this.foreignKey]] = row
        }
        return map
    }

    lookupKey(record) {
        return record[this.localKey]
    }

    defaultValue() {
        return null
    }
}

class HasMany {
    constructor(db, relatedTable, foreignKey, localKey) {
        this.db = db
        this.relatedTable = relatedTable
        this.foreignKey = foreignKey
        this.localKey = localKey
    }

    getFor(record) {
        const value = record[this.localKey]
        if (value == null) return []
        return this.db.select(
            `SELECT * FROM ${this.relatedTable} WHERE ${this.foreignKey} = ?`,
            [value]
        )
    }

    getForMany(records) {
        const values = records.map(r => r[this.localKey]).filter(v => v != null)
        if (values.length === 0) return {}
        const unique = [...new Set(values)]
        const placeholders = unique.map(() => '?').join(', ')
        const rows = this.db.select(
            `SELECT * FROM ${this.relatedTable} WHERE ${this.foreignKey} IN (${placeholders})`,
            unique
        )
        const grouped = {}
        for (const row of rows) {
            const key = row[this.foreignKey]
            if (!grouped[key]) grouped[key] = []
            grouped[key].push(row)
        }
        return grouped
    }

    lookupKey(record) {
        return record[this.localKey]
    }

    defaultValue() {
        return []
    }
}

class BelongsTo {
    constructor(db, relatedTable, foreignKey, ownerKey) {
        this.db = db
        this.relatedTable = relatedTable
        this.foreignKey = foreignKey
        this.ownerKey = ownerKey
    }

    getFor(record) {
        const value = record[this.foreignKey]
        if (value == null) return null
        return this.db.selectOne(
            `SELECT * FROM ${this.relatedTable} WHERE ${this.ownerKey} = ?`,
            [value]
        ) || null
    }

    getForMany(records) {
        const values = records.map(r => r[this.foreignKey]).filter(v => v != null)
        if (values.length === 0) return {}
        const unique = [...new Set(values)]
        const placeholders = unique.map(() => '?').join(', ')
        const rows = this.db.select(
            `SELECT * FROM ${this.relatedTable} WHERE ${this.ownerKey} IN (${placeholders})`,
            unique
        )
        const map = {}
        for (const row of rows) {
            map[row[this.ownerKey]] = row
        }
        return map
    }

    lookupKey(record) {
        return record[this.foreignKey]
    }

    defaultValue() {
        return null
    }
}

class BelongsToMany {
    constructor(db, relatedTable, pivotTable, foreignPivotKey, relatedPivotKey, localKey, relatedKey) {
        this.db = db
        this.relatedTable = relatedTable
        this.pivotTable = pivotTable
        this.foreignPivotKey = foreignPivotKey
        this.relatedPivotKey = relatedPivotKey
        this.localKey = localKey
        this.relatedKey = relatedKey
    }

    getFor(record) {
        const value = record[this.localKey]
        if (value == null) return []
        return this.db.select(
            `SELECT r.* FROM ${this.relatedTable} r ` +
            `INNER JOIN ${this.pivotTable} p ON p.${this.relatedPivotKey} = r.${this.relatedKey} ` +
            `WHERE p.${this.foreignPivotKey} = ?`,
            [value]
        )
    }

    getForMany(records) {
        const values = records.map(r => r[this.localKey]).filter(v => v != null)
        if (values.length === 0) return {}
        const unique = [...new Set(values)]
        const placeholders = unique.map(() => '?').join(', ')
        const rows = this.db.select(
            `SELECT r.*, p.${this.foreignPivotKey} as __pivot_key FROM ${this.relatedTable} r ` +
            `INNER JOIN ${this.pivotTable} p ON p.${this.relatedPivotKey} = r.${this.relatedKey} ` +
            `WHERE p.${this.foreignPivotKey} IN (${placeholders})`,
            unique
        )
        const grouped = {}
        for (const row of rows) {
            const key = row.__pivot_key
            delete row.__pivot_key
            if (!grouped[key]) grouped[key] = []
            grouped[key].push(row)
        }
        return grouped
    }

    lookupKey(record) {
        return record[this.localKey]
    }

    defaultValue() {
        return []
    }

    attach(record, relatedId) {
        const localValue = record[this.localKey]
        return this.db.insert(
            `INSERT INTO ${this.pivotTable} (${this.foreignPivotKey}, ${this.relatedPivotKey}) VALUES (?, ?)`,
            [localValue, relatedId]
        )
    }

    detach(record, relatedId) {
        const localValue = record[this.localKey]
        if (relatedId !== undefined) {
            return this.db.delete(
                `DELETE FROM ${this.pivotTable} WHERE ${this.foreignPivotKey} = ? AND ${this.relatedPivotKey} = ?`,
                [localValue, relatedId]
            )
        }
        return this.db.delete(
            `DELETE FROM ${this.pivotTable} WHERE ${this.foreignPivotKey} = ?`,
            [localValue]
        )
    }

    sync(record, relatedIds) {
        const localValue = record[this.localKey]
        this.db.delete(
            `DELETE FROM ${this.pivotTable} WHERE ${this.foreignPivotKey} = ?`,
            [localValue]
        )
        for (const relatedId of relatedIds) {
            this.db.insert(
                `INSERT INTO ${this.pivotTable} (${this.foreignPivotKey}, ${this.relatedPivotKey}) VALUES (?, ?)`,
                [localValue, relatedId]
            )
        }
    }
}

module.exports = { HasOne, HasMany, BelongsTo, BelongsToMany }
