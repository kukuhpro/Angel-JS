const morgan = require('morgan')
const logger = require('./logger')

class LoggerSetup {
    constructor(core) {
        this.core = core
        return this.init()
    }

    init() {
        // Morgan stream that writes to Winston
        const stream = {
            write: (message) => {
                logger.info(message.trim())
            }
        }

        // Use 'dev' format for development, 'combined' for production
        const format = this.core.env.APP_ENV === 'production' ? 'combined' : 'dev'

        this.core.app.use(morgan(format, { stream }))

        // Make logger available via DI container
        this.core.make('logger', logger)

        return this.core
    }
}

module.exports = LoggerSetup
