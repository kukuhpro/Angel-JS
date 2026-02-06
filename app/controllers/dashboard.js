const Controller = require('./controller')

class DashboardController extends Controller {
    home() {
        return this
            .res
            .render('site/home', { user: this.req.session.user })
    }
}

module.exports = DashboardController