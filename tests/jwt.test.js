const jwt = require('jsonwebtoken')

const SECRET = 'test-secret'

describe('JWT Authentication', () => {
    test('should create a valid JWT token', () => {
        const payload = { id: 1, username: 'admin', role: 'admin' }
        const token = jwt.sign(payload, SECRET, { expiresIn: '1h' })

        expect(token).toBeDefined()
        expect(typeof token).toBe('string')
    })

    test('should verify a valid token', () => {
        const payload = { id: 1, username: 'admin', role: 'admin' }
        const token = jwt.sign(payload, SECRET, { expiresIn: '1h' })

        const decoded = jwt.verify(token, SECRET)
        expect(decoded.id).toBe(1)
        expect(decoded.username).toBe('admin')
        expect(decoded.role).toBe('admin')
    })

    test('should reject an invalid token', () => {
        expect(() => {
            jwt.verify('invalid-token', SECRET)
        }).toThrow()
    })

    test('should reject a token with wrong secret', () => {
        const payload = { id: 1, username: 'admin' }
        const token = jwt.sign(payload, SECRET)

        expect(() => {
            jwt.verify(token, 'wrong-secret')
        }).toThrow()
    })

    test('should reject an expired token', () => {
        const payload = { id: 1, username: 'admin' }
        const token = jwt.sign(payload, SECRET, { expiresIn: '0s' })

        // Wait a moment for expiry
        return new Promise(resolve => setTimeout(resolve, 100)).then(() => {
            expect(() => {
                jwt.verify(token, SECRET)
            }).toThrow()
        })
    })

    test('should include expiry in token', () => {
        const payload = { id: 1, username: 'admin' }
        const token = jwt.sign(payload, SECRET, { expiresIn: '24h' })

        const decoded = jwt.verify(token, SECRET)
        expect(decoded.exp).toBeDefined()
        expect(decoded.iat).toBeDefined()
    })
})
