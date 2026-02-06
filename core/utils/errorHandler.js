const logger = require('./logger')

class ErrorHandler {
    constructor(core) {
        this.core = core
        return this.init()
    }

    init() {
        // 404 handler - must come after all routes
        this.core.app.use((req, res, next) => {
            res.status(404)

            // Respond with JSON for API requests
            if (req.accepts('json') && !req.accepts('html')) {
                return res.json({
                    status: 0,
                    message: 'Not Found',
                    token: null,
                    data: null
                })
            }

            // Respond with HTML
            return res.render('errors/404')
        })

        // Global error handler
        this.core.app.use((err, req, res, next) => {
            const status = err.status || 500

            logger.error(`${status} - ${err.message}`, {
                url: req.originalUrl,
                method: req.method,
                ip: req.ip,
                stack: err.stack
            })

            res.status(status)

            // Respond with JSON for API requests
            if (req.accepts('json') && !req.accepts('html')) {
                return res.json({
                    status: 0,
                    message: this.core.env.APP_ENV === 'production'
                        ? 'Internal Server Error'
                        : err.message,
                    token: null,
                    data: null
                })
            }

            // Respond with HTML
            return res.render('errors/500', {
                message: this.core.env.APP_ENV === 'production'
                    ? 'Internal Server Error'
                    : err.message,
                stack: this.core.env.APP_ENV === 'production'
                    ? null
                    : err.stack
            })
        })

        // Handle uncaught exceptions
        process.on('uncaughtException', (err) => {
            logger.error('Uncaught Exception:', { message: err.message, stack: err.stack })
            process.exit(1)
        })

        // Handle unhandled promise rejections
        process.on('unhandledRejection', (reason) => {
            logger.error('Unhandled Rejection:', { reason: reason ? reason.toString() : 'unknown' })
        })

        return this.core
    }
}

module.exports = ErrorHandler
