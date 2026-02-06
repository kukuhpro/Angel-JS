const path = require('path')
const ApiResponse = require(path.resolve() + '/core/utils/request/apiresponse')

describe('ApiResponse', () => {
    let response

    beforeEach(() => {
        response = new ApiResponse()
    })

    test('should initialize with default values', () => {
        const result = response.getAll()
        expect(result.status).toBe(1)
        expect(result.message).toBe('Success')
        expect(result.token).toBeNull()
        expect(result.data).toBeNull()
    })

    test('should set data with key', () => {
        response.setData({ id: 1 }, 'user')
        const result = response.getAll()
        expect(result.data.user).toEqual({ id: 1 })
    })

    test('should set data without key', () => {
        response.setData({ id: 1, name: 'test' })
        const result = response.getAll()
        expect(result.data).toEqual({ id: 1, name: 'test' })
    })

    test('should set status', () => {
        response.setStatus(3)
        const result = response.getAll()
        expect(result.status).toBe(3)
        expect(result.message).toBe('Forbidden')
    })

    test('should set invalid parameters status', () => {
        response.setStatus(4)
        const result = response.getAll()
        expect(result.status).toBe(4)
        expect(result.message).toBe('Invalid Parameters')
    })

    test('should set token', () => {
        response.setToken('abc123')
        const result = response.getAll()
        expect(result.token).toBe('abc123')
    })
})
