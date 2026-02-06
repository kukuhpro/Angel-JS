const Abstract = require('./controller')
const uuid = require('uuid')
const Rx = require('rxjs')
const jwt = require('jsonwebtoken')
const User = require('../models/User')

class Auth extends Abstract {
    constructor() {
        super()
    }

    form() {
        this
            .res
            .render('site/form')

        return
    }

    async login() {
        const username = this.req.body.username
        const password = this.req.body.password

        const userModel = new User(this.db)
        const user = userModel.findByUsername(username)

        if (!user) {
            this.req.app.locals.errors = ['Invalid username or password']
            return this.res.redirect(this.req.session.previousurl || '/backoffice')
        }

        const isValid = await userModel.verifyPassword(password, user.password)
        if (!isValid) {
            this.req.app.locals.errors = ['Invalid username or password']
            return this.res.redirect(this.req.session.previousurl || '/backoffice')
        }

        // Set session
        this.req.session.user = User.sanitize(user)

        return this.res.redirect('/dashboard')
    }

    logout() {
        this.req.session.destroy((err) => {
            return this.res.redirect('/backoffice')
        })
    }

    apiLogin() {
        const username = this.req.body.username
        const password = this.req.body.password

        const userModel = new User(this.db)
        const user = userModel.findByUsername(username)

        if (!user) {
            this.response.setStatus(4)
            this.response.setData(['Invalid username or password'], 'errors')
            return this.res.status(401).json(this.response.getAll())
        }

        return userModel.verifyPassword(password, user.password).then((isValid) => {
            if (!isValid) {
                this.response.setStatus(4)
                this.response.setData(['Invalid username or password'], 'errors')
                return this.res.status(401).json(this.response.getAll())
            }

            const token = jwt.sign(
                { id: user.id, username: user.username, role: user.role },
                this.env.JWT_SECRET || 'angel-js-secret',
                { expiresIn: this.env.JWT_EXPIRY || '24h' }
            )

            this.response.setToken(token)
            this.response.setData(User.sanitize(user), 'user')
            return this.res.status(200).json(this.response.getAll())
        })
    }

    requestPayment() {
        const valueCache = uuid.v1()
        const dataCache = {
            order_id: this.req.body.order_id,
            amount: this.req.body.amount
        }

        let setcacheObservable = Rx
            .Observable
            .bindNodeCallback(this.cache.set)

        setcacheObservable(valueCache, JSON.stringify(dataCache), {ttl: 60}).map(() => {
            dataCache['token'] = valueCache
            dataCache['url'] = "http://localhost:3434/payment/charge?token=" + valueCache

            return dataCache
        }).subscribe({
            next: (data) => {
                this
                    .response
                    .setData(data, 'payment')

                this
                    .res
                    .status(200)
                    .json(this.response.getAll())
            },
            error: (err) => {
                this
                    .response
                    .setStatus(4)

                this
                    .res
                    .status(400)
                    .json(this.response.getAll())
            }
        })

        return
    }
}

module.exports = Auth
