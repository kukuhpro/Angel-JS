const helper = require('../core/utils/helper')

describe('Helper', () => {
    test('should convert Joi error to array of messages', () => {
        const joiError = {
            details: [
                { message: '"username" is required' },
                { message: '"password" must be a string' }
            ]
        }

        const errors = helper.convertError(joiError)
        expect(errors).toHaveLength(2)
        expect(Array.isArray(errors)).toBe(true)
    })

    test('should handle empty error details', () => {
        const joiError = { details: [] }
        const errors = helper.convertError(joiError)
        expect(errors).toHaveLength(0)
    })
})
