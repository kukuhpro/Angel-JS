const root = require('path').resolve()
const Middleware = require(root + '/core/utils/middleware')
const jwt = require('jsonwebtoken')

class JwtAuthentication extends Middleware {
    handle() {
        const authHeader = this.req.get('Authorization')

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            this.response.setStatus(3)
            return this.res.status(401).json(this.response.getAll())
        }

        const token = authHeader.split(' ')[1]

        try {
            const decoded = jwt.verify(token, this.env.JWT_SECRET || 'angel-js-secret')
            this.req.user = decoded
            return this.next()
        } catch (err) {
            this.response.setStatus(3)
            return this.res.status(401).json(this.response.getAll())
        }
    }
}

module.exports = JwtAuthentication
